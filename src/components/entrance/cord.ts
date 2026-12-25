import { FrameLoop } from "@/lib/frame-loop";
import { Timers } from "@/lib/timers";

/** The cord is drawn at this length, then stretched to the one it needs. */
const DRAWN = 430;
const STEP = 1000 / 60;

interface CordParts {
  /** holds --hang and --pull, set per screen size in the stylesheet */
  root: HTMLElement;
  line: HTMLElement;
  bead: HTMLElement;
}

interface Drag {
  x: number;
  y: number;
  auto: boolean;
}

/**
 * The light cord: a spring for the pull and a pendulum for the swing, stepped at
 * a fixed 60 per second so it feels the same on any screen. O(1) a frame, and
 * no frames at all while it hangs still.
 */
export class Cord {
  /** true once a press has turned into a drag, so the click after it is ignored */
  moved = false;

  private hang = DRAWN;
  private pull = 60;
  private length = DRAWN;
  private stretch = 0;
  private stretchSpeed = 0;
  private angle = 0;
  private angleSpeed = 0;
  private targetStretch = 0;
  private targetAngle = 0;
  private drag: Drag | null = null;
  private switched = true;
  private last = 0;
  private owed = 0;

  private readonly loop = new FrameLoop((now) => this.frame(now));
  private readonly timers = new Timers();

  constructor(
    private readonly parts: CordParts,
    private readonly onSwitch: () => void,
  ) {
    this.measure();
    this.length = this.hang;
    this.draw();
  }

  /** The hanging length changed: a new screen size, or the visitor came in. */
  refresh() {
    this.measure();
    this.loop.wake();
  }

  /** Settles at once, for a page that loads past the welcome. */
  settle() {
    this.measure();
    this.rest();
  }

  /** One small swing: it is there to be pulled. */
  sway() {
    if (this.drag) return;
    this.angleSpeed = 0.006;
    this.loop.wake();
  }

  grab(x: number, y: number) {
    this.drag = { x, y, auto: false };
    this.targetStretch = this.stretch;
    this.targetAngle = this.angle;
    this.switched = false;
    this.moved = false;
    this.loop.wake();
  }

  move(x: number, y: number) {
    if (!this.drag || this.drag.auto) return;
    const dx = x - this.drag.x;
    const dy = y - this.drag.y;
    if (dx * dx + dy * dy > 16) this.moved = true;
    this.targetStretch = dy > 0 ? 150 * (1 - Math.exp(-dy / 150)) : dy * 0.15;
    this.targetAngle = Math.atan2(dx, this.length + Math.max(0, this.targetStretch)) * 0.9;
    this.loop.wake();
  }

  drop() {
    if (!this.drag || this.drag.auto) return;
    this.drag = null;
    this.loop.wake();
  }

  /** A click or a key press pulls it for the visitor. */
  pullOnce() {
    if (this.drag) return;
    this.drag = { x: 0, y: 0, auto: true };
    this.targetStretch = 86;
    this.targetAngle = 0;
    this.switched = false;
    this.loop.wake();
    // It lets go only once the switch has flipped, so slow frames cannot swallow the pull.
    const letGo = () => {
      if (!this.drag?.auto) return;
      if (!this.switched) {
        this.timers.after(50, letGo);
        return;
      }
      this.drag = null;
      this.loop.wake();
    };
    this.timers.after(200, letGo);
  }

  destroy() {
    this.timers.clear();
    this.loop.stop();
  }

  private measure() {
    const style = getComputedStyle(this.parts.root);
    this.hang = Number(style.getPropertyValue("--hang")) || DRAWN;
    this.pull = Number(style.getPropertyValue("--pull")) || 60;
  }

  private step() {
    this.length += (this.hang - this.length) * 0.14;
    const held = this.drag !== null;
    this.stretchSpeed =
      (this.stretchSpeed + ((held ? this.targetStretch : 0) - this.stretch) * 0.22) * 0.74;
    this.stretch += this.stretchSpeed;
    this.angleSpeed = held
      ? (this.angleSpeed + (this.targetAngle - this.angle) * 0.3) * 0.55
      : (this.angleSpeed - Math.sin(this.angle) * 0.012) * 0.972;
    this.angle += this.angleSpeed;
    if (!this.switched && this.stretch > this.pull) {
      this.switched = true;
      this.onSwitch();
    }
  }

  private frame(now: number): boolean {
    if (!this.last) this.last = now - STEP;
    this.owed = Math.min(this.owed + now - this.last, 70);
    this.last = now;
    while (this.owed >= STEP) {
      this.step();
      this.owed -= STEP;
    }
    this.draw();
    const reach = this.length + this.stretch;
    const busy =
      this.drag !== null ||
      Math.abs(this.stretchSpeed) + Math.abs(this.stretch) > 0.05 ||
      (Math.abs(this.angle) + Math.abs(this.angleSpeed) * 4) * reach > 0.5 ||
      Math.abs(this.hang - this.length) > 0.3;
    if (!busy) this.rest();
    return busy;
  }

  private rest() {
    this.stretch = 0;
    this.stretchSpeed = 0;
    this.angle = 0;
    this.angleSpeed = 0;
    this.length = this.hang;
    this.last = 0;
    this.owed = 0;
    this.draw();
  }

  private draw() {
    const reach = this.length + this.stretch;
    const turn = `rotate(${(-this.angle).toFixed(4)}rad)`;
    const x = (reach * Math.sin(this.angle)).toFixed(1);
    const y = (reach * Math.cos(this.angle)).toFixed(1);
    this.parts.line.style.transform = `${turn} scaleY(${(reach / DRAWN).toFixed(4)})`;
    this.parts.bead.style.transform = `translate(${x}px, ${y}px) ${turn}`;
  }
}
