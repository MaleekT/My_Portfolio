/** Timeouts that can all be dropped at once when their owner goes away. */
export class Timers {
  private readonly ids = new Set<number>();

  after(ms: number, run: () => void) {
    const id = window.setTimeout(() => {
      this.ids.delete(id);
      run();
    }, ms);
    this.ids.add(id);
  }

  clear() {
    this.ids.forEach((id) => window.clearTimeout(id));
    this.ids.clear();
  }
}
