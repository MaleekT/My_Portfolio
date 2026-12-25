import { FrameLoop } from "@/lib/frame-loop";
import { prefersStill } from "@/lib/motion";
import { onScrollFrame } from "@/lib/scroll-frame";
import { RIDGE } from "./landscape";

/** Where the climber stands for each step, along the ridge. */
const CAMPS = [44, 334, 642, 984] as const;
const START = -286;
const SUMMIT = CAMPS.length - 1;
const WHOLE_VIEW = "-1400 0 4000 552";

export interface ClimbParts {
  section: HTMLElement;
  sky: SVGSVGElement;
  sun: SVGElement;
  far: SVGElement;
  near: SVGElement;
  flag: SVGElement;
  hiker: SVGElement;
  body: SVGElement;
  steps: HTMLElement[];
}

const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));
/** Slow away, quick across, soft stop. */
const easeInOut = (value: number) => {
  const t = clamp(value);
  return t < 0.5 ? 8 * t ** 4 : 1 - (2 - 2 * t) ** 4 / 2;
};

/** How high the ridge is at x. */
function ridgeAt(x: number): number {
  let n = 1;
  while (n < RIDGE.length - 1 && RIDGE[n][0] < x) n++;
  const [x0, y0] = RIDGE[n - 1];
  const [x1, y1] = RIDGE[n];
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
}

/**
 * The climber. On a laptop or a wide tablet it walks to the step that was
 * picked. On a phone or an upright tablet the steps scroll by under the picture,
 * the climb follows the scroll, and the view follows the climber. O(1) a frame,
 * and no frames while it stands still.
 */
export class Climb {
  private x = START;
  private face = 1;
  /** 0 with the flag down behind the summit, 1 with it up */
  private top = 0;
  private following = false;
  private walk: ((passed: number) => boolean) | null = null;
  private last = 0;
  private goal = { x: START, top: 0 };
  private stopScroll: (() => void) | null = null;
  private view = { width: 0, height: 0 };

  private readonly loop = new FrameLoop((now) => {
    const passed = this.last ? now - this.last : 0;
    this.last = now;
    const more = this.walk?.(passed) ?? false;
    if (!more) this.last = 0;
    return more;
  });
  private readonly size: ResizeObserver;

  constructor(
    private readonly parts: ClimbParts,
    private readonly onStep: (step: number) => void,
  ) {
    this.stand();
    this.raiseFlag();
    this.size = new ResizeObserver(() => {
      this.measure();
      this.frameView();
    });
    this.size.observe(parts.sky);
  }

  /** Whether the climb follows the scroll. `step` is where it stands when it does not, or null before it has set off. */
  setFollowing(following: boolean, step: number | null) {
    this.stop();
    this.stopScroll?.();
    this.stopScroll = null;
    this.following = following;
    this.measure();
    this.frameView();
    if (following) {
      this.stopScroll = onScrollFrame(() => this.read());
      this.read();
    } else if (step !== null) {
      this.settle(step);
    }
  }

  /** Walks along the ridge to a step, about eight short hops a second. Only the top has a flag. */
  walkTo(step: number) {
    const to = CAMPS[step];
    const from = this.x;
    const distance = Math.abs(to - from);
    const flagFrom = this.top;
    const flagTo = step === SUMMIT ? 1 : 0;
    if (prefersStill()) {
      this.settle(step);
      return;
    }
    if (distance > 1) this.face = to > from ? 1 : -1;
    const duration = distance ? 420 + distance * 1.8 : 0;
    const hops = Math.max(2, Math.round(duration / 125));
    const flagDelay = flagTo ? duration * 0.86 : 0;
    let time = 0;

    this.start((passed) => {
      time += passed;
      const walking = time < duration;
      const p = walking ? time / duration : 1;
      const pace = Math.min(1, 2 * Math.sin(p * Math.PI));
      const beat = Math.sin(p * hops * Math.PI);
      this.x = walking ? from + ((to - from) * (1 - Math.cos(p * Math.PI))) / 2 : to;
      if (walking) {
        this.stand(Math.abs(beat) * 5 * pace, beat * 5 * pace);
      } else {
        this.face = 1;
        this.stand();
      }
      this.top = flagFrom + (flagTo - flagFrom) * easeInOut((time - flagDelay) / 420);
      this.raiseFlag();
      return walking || time - flagDelay < 420;
    });
  }

  /** Brings a tapped step to the reading line. The climb follows the scroll there. */
  scrollTo(step: number) {
    const { scrolled, stops } = this.position();
    window.scrollBy({
      top: stops[step] - scrolled + (step ? 2 : 0),
      behavior: prefersStill() ? "auto" : "smooth",
    });
  }

  destroy() {
    this.stop();
    this.stopScroll?.();
    this.size.disconnect();
  }

  private start(walk: (passed: number) => boolean) {
    this.walk = walk;
    this.last = 0;
    this.loop.wake();
  }

  private stop() {
    this.loop.stop();
    this.walk = null;
    this.last = 0;
  }

  private settle(step: number) {
    this.stop();
    this.x = CAMPS[step];
    this.top = step === SUMMIT ? 1 : 0;
    this.face = 1;
    this.stand();
    this.raiseFlag();
  }

  private measure() {
    const { clientWidth: width, clientHeight: height } = this.parts.sky;
    this.view = { width, height };
  }

  /** How far the section has been scrolled, and how far it must go for each step to reach the reading line. O(steps) */
  private position() {
    const { section, steps } = this.parts;
    const { top } = section.getBoundingClientRect();
    const tops = steps.map((step) => step.getBoundingClientRect().top - top);
    const { height } = this.view;
    const line = Math.min(tops[0], height + (window.innerHeight - height) * 0.42);
    const stops = tops.map((y) => y - line);
    // On a very tall screen the page can end before the last step gets there.
    const page = document.documentElement;
    const left = Math.max(0, page.scrollHeight - window.innerHeight - window.scrollY - top);
    const end = stops[SUMMIT];
    const reach = end > 0 && left < end ? left / end : 1;
    return { scrolled: -top, stops: stops.map((y) => y * reach) };
  }

  private read() {
    const box = this.parts.section.getBoundingClientRect();
    if (box.bottom < 0 || box.top > window.innerHeight) return;
    const { scrolled, stops } = this.position();
    let climbed = 0;
    if (scrolled < stops[0]) {
      climbed = Math.max(-1, (scrolled - stops[0]) / 240);
    } else {
      for (let i = 0; i < SUMMIT; i++) {
        climbed += clamp((scrolled - stops[i]) / Math.max(1, stops[i + 1] - stops[i]));
      }
    }
    const step = clamp(Math.round(climbed), 0, SUMMIT);
    if (climbed > -0.6) this.onStep(step);

    const camp = clamp(Math.floor(climbed), 0, SUMMIT - 1);
    let x: number;
    if (prefersStill()) x = CAMPS[step];
    else if (climbed < 0) x = CAMPS[0] + 330 * climbed;
    else x = CAMPS[camp] + (CAMPS[camp + 1] - CAMPS[camp]) * (climbed - camp);
    this.goal = { x, top: climbed > 2.7 ? 1 : 0 };
    this.follow();
  }

  private follow() {
    if (prefersStill()) {
      this.x = this.goal.x;
      this.top = this.goal.top;
      this.stand();
      this.raiseFlag();
      this.frameView();
      return;
    }
    if (this.walk) return;
    this.start((passed) => {
      const dt = passed ? Math.min(50, passed) : 16;
      const distance = this.goal.x - this.x;
      const move = distance * (1 - Math.exp(-dt / 150));
      const pace = Math.min(1, ((Math.abs(move) / 1.4) * 16) / dt);
      const beat = Math.sin(this.x / 13);
      this.x += move;
      if (Math.abs(move) > 0.15) this.face = move > 0 ? 1 : -1;
      this.top += (this.goal.top - this.top) * (1 - Math.exp(-dt / 130));
      const moving = Math.abs(distance) > 0.4 || Math.abs(this.goal.top - this.top) > 0.01;
      if (!moving) {
        this.x = this.goal.x;
        this.top = this.goal.top;
        this.face = 1;
        this.walk = null;
      }
      this.stand(moving ? Math.abs(beat) * 5 * pace : 0, moving ? beat * 5 * pace : 0);
      this.raiseFlag();
      this.frameView();
      return moving;
    });
  }

  private stand(hop = 0, lean = 0) {
    const y = ridgeAt(this.x) - hop;
    this.parts.hiker.setAttribute(
      "transform",
      `translate(${this.x.toFixed(1)} ${y.toFixed(1)}) rotate(${lean.toFixed(1)})`,
    );
    this.parts.body.setAttribute(
      "transform",
      `scale(${0.19 * this.face} 0.19) translate(-128 -238)`,
    );
  }

  private raiseFlag() {
    this.parts.flag.setAttribute(
      "transform",
      `translate(1036 ${(156 + 52 * (1 - this.top)).toFixed(1)})`,
    );
  }

  /** The view follows the climber, the far hills move less than the near ones, and the sun comes up on the way. */
  private frameView() {
    const { sky, sun, far, near } = this.parts;
    if (!this.following) {
      sky.setAttribute("viewBox", WHOLE_VIEW);
      [sun, far, near].forEach((layer) => layer.removeAttribute("transform"));
      return;
    }
    const { width, height } = this.view;
    if (!width || !height) return;
    const phone = width < 744;
    const zoom = phone ? 0.78 : 1.05;
    const w = width / zoom;
    const h = height / zoom;
    const x = this.x - w * (phone ? 0.4 : 0.42);
    const ground = (ridgeAt(this.x - 70) + ridgeAt(this.x) + ridgeAt(this.x + 70)) / 3;
    const y = Math.min(ground - h * 0.66, 550 - h);
    const drift = x + w / 2 - 600;
    const up = clamp((this.x - START) / 1270);
    const shift = (layer: SVGElement, dx: number, dy: number) =>
      layer.setAttribute("transform", `translate(${dx.toFixed(1)} ${dy.toFixed(1)})`);

    sky.setAttribute("viewBox", [x, y, w, h].map((value) => value.toFixed(1)).join(" "));
    shift(far, drift * 0.5, y * 0.6 + 34);
    shift(near, drift * 0.25, y * 0.3 + 12);
    shift(sun, x + w * 0.78 - 742, y + h * (0.62 - 0.38 * up) - 92);
  }
}
