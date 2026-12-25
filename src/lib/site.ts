/**
 * What the whole page shares: the theme, and whether the visitor has come in
 * past the welcome. Both live on <html> as data attributes, so CSS can react
 * before React does and the server markup never flashes the wrong state.
 */
export type Theme = "dark" | "light";

export interface SiteState {
  theme: Theme;
  inside: boolean;
  /** how long after coming in the page is open enough for the first animation, in ms */
  opensIn: number;
}

const THEME_KEY = "theme";
const INSIDE_KEY = "inside";

const OPENS_IN = 600;
/** Fired on window by the footer button that plays the welcome again. */
export const REPLAY_EVENT = "replay-entrance";

const SERVER_STATE: SiteState = { theme: "dark", inside: false, opensIn: OPENS_IN };
const listeners = new Set<() => void>();
let snapshot: SiteState | null = null;
let opensIn = OPENS_IN;

/** Runs in <head> before the first paint. A returning visitor or a deep link skips the welcome. */
export const PRE_PAINT_SCRIPT = `(function(d){try{var s=sessionStorage;if(s.getItem("${THEME_KEY}")==="light")d.dataset.theme="light";if(s.getItem("${INSIDE_KEY}")||location.hash.length>1)d.dataset.inside=""}catch(e){}})(document.documentElement)`;

function read(): SiteState {
  const { dataset } = document.documentElement;
  return {
    theme: dataset.theme === "light" ? "light" : "dark",
    inside: dataset.inside !== undefined,
    opensIn,
  };
}

function remember(key: string, value: string | null) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // Private windows can refuse storage. The page works the same, it just forgets.
  }
}

function commit() {
  snapshot = read();
  listeners.forEach((listener) => listener());
}

export const site = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  get(): SiteState {
    snapshot ??= read();
    return snapshot;
  },
  getServer(): SiteState {
    return SERVER_STATE;
  },
  setTheme(theme: Theme) {
    document.documentElement.dataset.theme = theme;
    remember(THEME_KEY, theme);
    commit();
  },
  setInside(inside: boolean, curtain = OPENS_IN) {
    const root = document.documentElement;
    opensIn = curtain;
    if (inside) root.dataset.inside = "";
    else delete root.dataset.inside;
    remember(INSIDE_KEY, inside ? "1" : null);
    commit();
  },
};
