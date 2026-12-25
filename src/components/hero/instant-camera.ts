import { FrameLoop } from "@/lib/frame-loop";
import { Timers } from "@/lib/timers";

/** The timing of one photo, in ms, and where it comes to rest. */
const SHUTTER = 240;
const MOTOR = 1650;
const HOLD = 280;
const DROP = 460;
const SPIN_UP = 90;
const DEVELOP = 6000;
const REST_Y = 26;
const REST_TURN = -4;

export type PhotoPhase = "waiting" | "printing" | "developing" | "done";

export interface PhotoState {
  phase: PhotoPhase;
  /** out of the camera, so it can hang over the slot and be dragged */
  free: boolean;
  captioned: boolean;
}

export const PHOTO_WAITING: PhotoState = { phase: "waiting", free: false, captioned: false };

export interface CameraParts {
  stage: HTMLElement;
  body: HTMLElement;
  key: HTMLElement;
  print: HTMLElement;
  photo: HTMLElement;
  veil: HTMLElement;
}

interface Drag {
  id: number;
  startX: number;
  startY: number;
  fromX: number;
  fromY: number;
  x: number;
  y: number;
  lastX: number;
  lastY: number;
}

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const easeOut = (value: number) => 1 - (1 - clamp(value, 0, 1)) ** 3;
/** Repeatable noise from 0 to 1. */
const noise = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * The instant camera in the hero: it prints a photo, the photo develops, and
 * shaking or dragging it speeds that up. One loop, O(1) a frame, asleep
 * whenever the photo is still or off screen.
 */
export class InstantCamera {
  private mode: "waiting" | "printing" | "resting" | "leaving" = "waiting";
  private x = 0;
  private y = 0;
  private turn = 0;
  private vx = 0;
  private vy = 0;
  private vturn = 0;
  private from = { x: 0, y: 0, turn: 0 };
  private developed = 0;
  private energy = 0;
  private swing = 0;
  private drag: Drag | null = null;
  private start = 0;
  private last = 0;
  private hiddenAt = 0;
  private height = 402;
  private due: number | null = null;
  private visible = false;
  private state = PHOTO_WAITING;

  private readonly loop = new FrameLoop((now) => this.frame(now));
  private readonly timers = new Timers();
  private readonly observer: IntersectionObserver;

  constructor(
    private readonly parts: CameraParts,
    private readonly onChange: (state: PhotoState) => void,
  ) {
    this.loop.pause();
    this.reset();
    this.observer = new IntersectionObserver((entries) => this.see(entries[entries.length - 1].isIntersecting));
    this.observer.observe(parts.stage);
  }

  /** Takes the first photo `delay` ms from now, or as soon after that as it is on screen. */
  takeFirst(delay: number) {
    this.due = delay;
    this.takeDue();
  }

  /** Back in the camera, for a replay of the welcome. */
  reset() {
    this.timers.clear();
    this.loop.stop();
    this.due = null;
    this.mode = "waiting";
    this.hide();
    this.change(PHOTO_WAITING);
  }

  /** Straight to the finished photo. */
  finish(captionDelay = 200) {
    if (this.mode !== "resting") {
      this.x = 0;
      this.y = REST_Y;
      this.turn = REST_TURN;
      this.stand();
    }
    this.due = null;
    this.mode = "resting";
    this.developed = 1;
    this.parts.print.style.opacity = "1";
    this.drawBody(0, 0, 1);
    this.drawPrint();
    this.drawPhoto();
    this.change({ phase: "done", free: true });
    this.timers.after(captionDelay, () => this.change({ captioned: true }));
  }

  retake() {
    if (this.mode !== "resting") return;
    this.mode = "leaving";
    this.start = performance.now();
    this.from = { x: this.x, y: this.y, turn: this.turn };
    this.drag = null;
    this.change({ phase: "printing", free: false, captioned: false });
    this.loop.wake();
  }

  shake() {
    if (this.state.phase !== "developing") return;
    [16, -28, 24, -18, 10].forEach((push, i) => {
      this.timers.after(i * 85, () => {
        this.vx += push;
        this.vturn += push * 0.12;
        this.energy += 140;
        this.loop.wake();
      });
    });
  }

  /** Answers whether the photo was picked up. */
  grab(id: number, x: number, y: number): boolean {
    if (this.mode !== "resting" || !this.state.free || this.drag) return false;
    this.drag = {
      id,
      startX: x,
      startY: y,
      fromX: this.x,
      fromY: this.y,
      x: this.x,
      y: this.y,
      lastX: x,
      lastY: y,
    };
    this.loop.wake();
    return true;
  }

  move(id: number, x: number, y: number) {
    const drag = this.drag;
    if (!drag || drag.id !== id) return;
    // On the smallest phones the whole camera is drawn a little smaller.
    const { stage } = this.parts;
    const scale = stage.getBoundingClientRect().width / stage.offsetWidth || 1;
    const dx = (x - drag.lastX) / scale;
    const dy = (y - drag.lastY) / scale;
    drag.lastX = x;
    drag.lastY = y;
    drag.x = clamp(drag.fromX + (x - drag.startX) / scale, -260, 260);
    drag.y = clamp(drag.fromY + (y - drag.startY) / scale, -10, 220);
    this.swing = this.swing * 0.5 + dx * 0.5;
    this.energy += Math.abs(dx) + Math.abs(dy);
    this.loop.wake();
  }

  drop() {
    if (!this.drag) return;
    this.drag = null;
    this.loop.wake();
  }

  destroy() {
    this.observer.disconnect();
    this.timers.clear();
    this.loop.stop();
  }

  private see(visible: boolean) {
    if (visible === this.visible) return;
    this.visible = visible;
    if (visible) {
      if (this.hiddenAt) {
        this.start += performance.now() - this.hiddenAt;
        this.last = 0;
      }
      this.hiddenAt = 0;
      this.loop.resume();
      this.takeDue();
    } else {
      this.hiddenAt = performance.now();
      this.loop.pause();
    }
  }

  private takeDue() {
    if (this.due === null || !this.visible) return;
    const delay = this.due;
    this.due = null;
    this.timers.after(delay, () => this.print());
  }

  private print() {
    this.height = this.parts.print.offsetHeight || 402;
    this.mode = "printing";
    this.start = performance.now();
    this.hiddenAt = this.visible ? 0 : this.start;
    this.hide();
    this.change({ phase: "printing", free: false, captioned: false });
    this.loop.wake();
  }

  private hide() {
    this.x = 0;
    this.y = -(this.height + 8);
    this.turn = 0;
    this.stand();
    this.drag = null;
    this.developed = 0;
    this.energy = 0;
    this.last = 0;
    this.parts.print.style.opacity = "1";
    this.drawBody(0, 0, 1);
    this.drawPrint();
    this.drawPhoto();
  }

  private stand() {
    this.vx = 0;
    this.vy = 0;
    this.vturn = 0;
  }

  private change(next: Partial<PhotoState>) {
    this.state = { ...this.state, ...next };
    this.onChange(this.state);
  }

  private frame(now: number): boolean {
    const passed = this.last ? Math.min(64, now - this.last) : 16;
    this.last = now;
    let moving = true;
    if (this.mode === "printing") this.printing(now - this.start);
    else if (this.mode === "leaving") this.leaving(now - this.start);
    else if (this.mode === "resting") moving = this.resting(passed);
    else moving = false;
    this.drawPrint();
    return moving;
  }

  private printing(time: number) {
    const inside = -(this.height + 8);
    const held = -10;
    let bodyX = 0;
    let bodyY = 0;
    this.x = 0;
    this.turn = 0;

    if (time < SHUTTER) {
      // The key goes down and the body dips once.
      if (time > 40 && time < 150) bodyY = 1.2 * Math.sin((Math.PI * (time - 40)) / 110);
      this.y = inside;
    } else if (time < SHUTTER + MOTOR) {
      // The motor: a steady push after a short spin-up, with a tick every 104ms and a fine buzz.
      const t = time - SHUTTER;
      const n = Math.floor(t / 33);
      const travelled = t < SPIN_UP ? (t * t) / (2 * SPIN_UP) : t - SPIN_UP / 2;
      this.y =
        inside +
        ((held - inside) * travelled) / (MOTOR - SPIN_UP / 2) +
        0.9 * Math.sin(t * 0.0604) +
        (noise(n) - 0.5) * 0.7;
      this.x = (noise(n + 17) - 0.5) * 0.6;
      this.turn = (noise(n + 29) - 0.5) * 0.16;
      bodyX = (noise(n + 41) - 0.5) * 0.8;
      bodyY = (noise(n + 53) - 0.5) * 0.9;
    } else if (time < SHUTTER + MOTOR + HOLD) {
      // The motor stops and the last few millimetres stay in the rollers, with one small clunk.
      const t = time - SHUTTER - MOTOR;
      this.y = held + (t < 90 ? 1.1 * Math.sin((Math.PI * t) / 90) : 0);
      if (t < 80) bodyY = 0.8 * Math.sin((Math.PI * t) / 80);
    } else {
      // It comes free and lands at a slight angle.
      const t = Math.min(1, (time - SHUTTER - MOTOR - HOLD) / DROP);
      const eased = 1 - (1 - t) ** 4;
      this.y = held + (REST_Y - held) * eased;
      this.turn = REST_TURN * eased;
      if (!this.state.free && this.y >= 14) this.change({ free: true });
      if (t >= 1) {
        this.mode = "resting";
        this.stand();
        this.vturn = -0.5;
        this.change({ phase: "developing", free: true });
      }
    }
    this.drawBody(bodyX, bodyY, time < 110 ? 0.78 : 1);
  }

  private leaving(time: number) {
    const t = Math.min(1, time / 380);
    const eased = easeOut(t);
    this.x = this.from.x - 70 * eased;
    this.y = this.from.y + 520 * eased;
    this.turn = this.from.turn - 14 * eased;
    this.parts.print.style.opacity = String(1 - eased);
    if (t >= 1) this.print();
  }

  private resting(passed: number): boolean {
    const { drag } = this;
    const x = drag ? drag.x : 0;
    const y = drag ? drag.y : REST_Y;
    const turn = drag ? REST_TURN + clamp(this.swing * 1.4, -22, 22) : REST_TURN;
    const pull = drag ? 0.3 : 0.1;
    const damping = drag ? 0.6 : 0.8;
    this.vx = (this.vx + (x - this.x) * pull) * damping;
    this.vy = (this.vy + (y - this.y) * pull) * damping;
    this.vturn = (this.vturn + (turn - this.turn) * 0.09) * 0.86;
    this.x += this.vx;
    this.y += this.vy;
    this.turn += this.vturn;
    this.swing *= 0.82;

    let moving =
      drag !== null ||
      Math.abs(this.vx) + Math.abs(this.vy) + Math.abs(this.vturn) > 0.02 ||
      Math.abs(x - this.x) + Math.abs(y - this.y) + Math.abs(turn - this.turn) > 0.06;
    if (!moving) {
      this.x = x;
      this.y = y;
      this.turn = turn;
    }

    if (this.state.phase === "developing") {
      const speed = 1 + Math.min(5, this.energy / 60);
      this.developed = Math.min(1, this.developed + (passed / DEVELOP) * speed);
      this.energy *= 0.9;
      this.drawPhoto();
      if (this.developed < 1) {
        moving = true;
      } else {
        this.change({ phase: "done" });
        this.timers.after(150, () => this.change({ captioned: true }));
      }
    }
    return moving;
  }

  private drawPrint() {
    this.parts.print.style.transform = `translate(${this.x.toFixed(2)}px, ${this.y.toFixed(2)}px) rotate(${this.turn.toFixed(2)}deg)`;
  }

  private drawBody(x: number, y: number, key: number) {
    this.parts.body.style.transform = x || y ? `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)` : "none";
    this.parts.key.style.transform = key < 1 ? `scale(${key})` : "none";
  }

  private drawPhoto() {
    const light = easeOut(this.developed / 0.55);
    const colour = easeOut((this.developed - 0.25) / 0.75);
    const focus = easeOut(this.developed / 0.45);
    this.parts.veil.style.opacity = (0.94 * (1 - light)).toFixed(3);
    this.parts.photo.style.filter = [
      `brightness(${(0.4 + 0.6 * light).toFixed(3)})`,
      `contrast(${(0.7 + 0.36 * colour).toFixed(3)})`,
      `saturate(${(0.05 + colour).toFixed(3)})`,
      `sepia(${(0.06 + 0.34 * (1 - colour)).toFixed(3)})`,
      `blur(${(1.6 * (1 - focus)).toFixed(2)}px)`,
    ].join(" ");
  }
}
