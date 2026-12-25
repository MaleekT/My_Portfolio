/** A frame loop that sleeps while nothing moves. `frame` answers whether it needs another one. */
export class FrameLoop {
  private request = 0;
  private paused = false;

  constructor(private readonly frame: (now: number) => boolean) {}

  wake() {
    if (!this.request && !this.paused) this.request = requestAnimationFrame(this.tick);
  }

  stop() {
    cancelAnimationFrame(this.request);
    this.request = 0;
  }

  pause() {
    this.paused = true;
    this.stop();
  }

  resume() {
    this.paused = false;
    this.wake();
  }

  private readonly tick = (now: number) => {
    this.request = 0;
    if (this.frame(now)) this.wake();
  };
}
