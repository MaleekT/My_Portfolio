const READ = 1;
const UNREAD = 0.12;

/** Reads a sentence out: each word waits its turn by length, with a breath after a comma and a longer one after a full stop. O(words), once. */
export class Words {
  private runs: Animation[] = [];

  constructor(private readonly line: HTMLElement) {}

  play(onEnd: () => void) {
    if (this.runs.length) return;
    let delay = 500;
    this.runs = Array.from(this.line.children, (word) => {
      const text = word.textContent ?? "";
      const run = word.animate([{ opacity: UNREAD }, { opacity: READ }], {
        duration: 460,
        delay,
        easing: "cubic-bezier(0.23, 1, 0.32, 1)",
        fill: "both",
      });
      delay += 55 + 11 * text.length + (text.endsWith(".") ? 360 : text.endsWith(",") ? 140 : 0);
      return run;
    });
    const last = this.runs.at(-1);
    if (last) last.onfinish = onEnd;
    else onEnd();
  }

  show() {
    this.set(READ);
  }

  hide() {
    this.set(UNREAD);
  }

  private set(opacity: number) {
    for (const word of this.line.children) (word as HTMLElement).style.opacity = String(opacity);
    this.runs.forEach((run) => {
      run.onfinish = null;
      run.cancel();
    });
    this.runs = [];
  }
}
