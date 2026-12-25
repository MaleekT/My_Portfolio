/** Matches --ease-out in globals.css, for animations started from code. */
export const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

/** Whether the visitor asked their device for less movement, at this moment. */
export const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
