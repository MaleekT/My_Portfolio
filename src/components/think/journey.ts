import type { Fit } from "@/hooks/use-fit";
import { FrameLoop } from "@/lib/frame-loop";
import { prefersStill } from "@/lib/motion";
import { onScrollFrame } from "@/lib/scroll-frame";
import { along, LAPTOP_ROADS, roadsFor, type Spot } from "./roads";

export interface JourneyParts {
  section: HTMLElement;
  stage: HTMLElement;
  /** the four thoughts, in order */
  thoughts: HTMLElement[];
  /** the quiet line between them */
  roads: SVGPathElement[];
  /** the lit stretch of it, behind the light */
  trails: SVGPathElement[];
  light: SVGElement;
}

const LAST = 3;
const FIRST_TRIP = 2600;

const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const easeInOut = (value: number) => {
  const t = clamp(value);
  return t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
};

/**
 * The light that travels between the thoughts. Positions run from 0 to 3: a
 * whole number is a thought, and the space between is the line to the next one.
 * O(1) a frame, and no frames while it rests.
 */
export class Journey {
  private at = 0;
  private tail = 0;
  /** how much of the line has been drawn */
  private drawn = 0;
  private goal = 0;
  private following = false;
  private awake = false;
  private last = 0;
  private roads = LAPTOP_ROADS;
  private spots: Spot[] = [];
  private move: ((passed: number) => boolean) | null = null;
  /** ends the trip under way at once, where it was going */
  private arrive: (() => void) | null = null;
  private stopScroll: (() => void) | null = null;

  private readonly loop = new FrameLoop((now) => {
    const passed = this.last ? now - this.last : 0;
    this.last = now;
    const more = this.move?.(passed) ?? false;
    this.draw();
    if (!more) this.stop();
    return more;
  });

  constructor(private readonly parts: JourneyParts) {
    this.draw();
  }

  /** A new screen size: the line is laid again between the thoughts, where the stylesheet put them. */
  setFit(fit: Fit | null) {
    const { arrive } = this;
    this.stop();
    arrive?.();
    this.stopScroll?.();
    this.stopScroll = null;
    this.spots = this.parts.thoughts.map((thought) => {
      const { left, top, fontSize } = getComputedStyle(thought);
      return { x: parseFloat(left), y: parseFloat(top), size: parseFloat(fontSize) };
    });
    this.roads = fit
      ? roadsFor(fit.phone ? "phone" : "tablet", this.parts.stage.clientWidth, this.spots)
      : LAPTOP_ROADS;
    this.roads.forEach(({ path }, i) => {
      this.parts.roads[i].setAttribute("d", path);
      this.parts.trails[i].setAttribute("d", path);
    });
    this.following = fit?.phone ?? false;
    if (this.awake) this.drawn = LAST;
    if (this.following) this.stopScroll = onScrollFrame(() => this.read());
    this.draw();
    this.read();
  }

  /** The section has been seen. On a phone the light follows the scroll, elsewhere it makes one trip along the whole line. */
  begin(onEnd: () => void) {
    if (this.awake) return;
    this.awake = true;
    if (this.following) this.read();
    else this.travel(LAST, FIRST_TRIP, onEnd);
  }

  /** To a thought that was picked. */
  goTo(thought: number) {
    this.awake = true;
    this.travel(thought);
  }

  destroy() {
    this.stop();
    this.stopScroll?.();
  }

  private start(move: (passed: number) => boolean) {
    this.move = move;
    this.last = 0;
    this.loop.wake();
  }

  private stop() {
    this.loop.stop();
    this.move = null;
    this.arrive = null;
    this.last = 0;
  }

  private travel(to: number, firstTrip = 0, onEnd?: () => void) {
    const arrive = () => {
      this.at = to;
      this.tail = to;
      this.drawn = LAST;
      onEnd?.();
    };
    if (prefersStill()) {
      this.stop();
      arrive();
      this.draw();
      return;
    }
    const { at: from, tail, drawn } = this;
    const duration = firstTrip || 420 + 160 * Math.abs(to - from);
    let time = 0;
    this.start((passed) => {
      time += passed;
      this.at = from + (to - from) * easeInOut(time / duration);
      this.tail = tail + (to - tail) * easeInOut((time - 150) / duration);
      this.drawn = firstTrip
        ? Math.max(drawn, this.at)
        : drawn + (LAST - drawn) * easeInOut(time / 420);
      if (time - 150 < duration) return true;
      arrive();
      return false;
    });
    this.arrive = arrive;
  }

  /** On a phone the light comes down the line as the page scrolls. */
  private read() {
    if (!this.following || !this.awake) return;
    const { top, bottom } = this.parts.section.getBoundingClientRect();
    const screen = window.innerHeight;
    if (bottom < 0 || top > screen) return;
    const line = screen * 0.62 - top;
    let goal = 0;
    for (let i = 0; i < LAST; i++) {
      goal += clamp((line - this.spots[i].y) / (this.spots[i + 1].y - this.spots[i].y));
    }
    this.goal = goal;
    if (prefersStill()) {
      this.drawn = LAST;
      this.at = Math.round(goal);
      this.tail = this.at;
      this.draw();
      return;
    }
    this.start(this.follow);
  }

  private readonly follow = (passed: number) => {
    const dt = passed ? Math.min(50, passed) : 16;
    this.at += (this.goal - this.at) * (1 - Math.exp(-dt / 170));
    this.tail += (this.at - this.tail) * (1 - Math.exp(-dt / 300));
    this.drawn = Math.max(this.drawn, this.at);
    const moving = Math.abs(this.goal - this.at) > 0.003 || Math.abs(this.at - this.tail) > 0.003;
    if (!moving) {
      this.at = this.goal;
      this.tail = this.goal;
    }
    return moving;
  };

  private draw() {
    const { roads, trails, light } = this.parts;
    const from = Math.min(this.at, this.tail);
    const to = Math.max(this.at, this.tail);
    for (let i = 0; i < LAST; i++) {
      const shown = clamp(this.drawn - i);
      roads[i].style.visibility = shown ? "visible" : "hidden";
      roads[i].setAttribute("stroke-dasharray", `${shown.toFixed(4)} 3`);
      const [a, b] = [clamp(from - i), clamp(to - i)];
      trails[i].style.visibility = b - a > 0.002 ? "visible" : "hidden";
      trails[i].setAttribute("stroke-dasharray", `0 ${a.toFixed(4)} ${(b - a).toFixed(4)} 3`);
    }
    const i = Math.min(LAST - 1, Math.floor(this.at));
    const road = this.roads[i];
    const distance = (this.at - i) * road.length;
    const [x, y] = along(road, distance);
    // The light goes into a thought and comes out of the next one.
    const near = Math.min(distance, road.length - distance);
    light.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    light.setAttribute("opacity", Math.min(1, near / 26).toFixed(2));
  }
}
