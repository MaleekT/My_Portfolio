/** Cloudflare's spam check. The site key is public by design; the secret stays on the server. */
const SITE_KEY = "0x4AAAAAADutiFBUORLSjLKe";
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const PATIENCE = 15_000;

interface TurnstileApi {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let loading: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      script.remove();
      loading = null; // the next try loads it again
      reject(new Error("The spam check did not load"));
    };
    script.src = SCRIPT;
    script.async = true;
    script.onerror = fail;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : fail());
    document.head.append(script);
  });
  return loading;
}

interface Waiting {
  resolve: (token: string) => void;
  reject: (error: Error) => void;
  timer: number;
}

/** One spam check for one form. It works while the visitor types, and only shows itself if it needs a click. */
export class SpamCheck {
  private api: TurnstileApi | null = null;
  private id: string | null = null;
  private token = "";
  private failed = false;
  /** it wants a click from the visitor */
  private asking = false;
  private gone = false;
  private waiting: Waiting | null = null;

  constructor(
    private readonly el: HTMLElement,
    private readonly theme: "light" | "dark",
    /** told whenever it starts or stops wanting a click */
    private readonly onAsk: (asking: boolean) => void,
  ) {
    this.start();
  }

  /** A fresh token, now or as soon as the check is done. */
  getToken(): Promise<string> {
    if (this.token) return Promise.resolve(this.token);
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(
        () => this.fail(new Error("The spam check took too long")),
        PATIENCE,
      );
      this.waiting = { resolve, reject, timer };
      if (this.asking) window.clearTimeout(timer); // it is the visitor's turn, so there is no hurry
      if (this.id === null) this.start();
      else if (this.failed) this.reset();
    });
  }

  /** A token works once, so every try to send needs a new one. */
  reset() {
    this.token = "";
    this.failed = false;
    this.ask(false);
    if (this.api && this.id !== null) this.api.reset(this.id);
  }

  destroy() {
    this.gone = true;
    this.fail(new Error("The form was closed"));
    if (this.api && this.id !== null) this.api.remove(this.id);
    this.id = null;
  }

  private async start() {
    try {
      const api = await loadTurnstile();
      if (this.gone || this.id !== null) return;
      this.api = api;
      this.id = api.render(this.el, {
        sitekey: SITE_KEY,
        theme: this.theme,
        appearance: "interaction-only",
        size: (this.el.closest("form")?.clientWidth ?? 0) < 300 ? "compact" : "normal",
        callback: (token: string) => {
          this.token = token;
          this.failed = false;
          this.ask(false);
          this.settle()?.resolve(token);
        },
        "expired-callback": () => {
          this.token = "";
        },
        "error-callback": () => {
          this.fail(new Error("The spam check failed"));
          return true;
        },
        "before-interactive-callback": () => {
          if (this.waiting) window.clearTimeout(this.waiting.timer);
          this.ask(true);
        },
        "after-interactive-callback": () => this.ask(false),
      });
    } catch (error) {
      this.fail(error as Error);
    }
  }

  private ask(asking: boolean) {
    if (this.asking === asking) return;
    this.asking = asking;
    this.onAsk(asking);
  }

  private fail(error: Error) {
    this.token = "";
    this.failed = true;
    this.ask(false);
    this.settle()?.reject(error);
  }

  private settle(): Waiting | null {
    const { waiting } = this;
    this.waiting = null;
    if (waiting) window.clearTimeout(waiting.timer);
    return waiting;
  }
}
