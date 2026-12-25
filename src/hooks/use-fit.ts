"use client";

import { useSyncExternalStore } from "react";

/**
 * The room a small screen has. Stylesheets handle everything that only depends
 * on a breakpoint; this is for the drawings, which are scaled by an exact number.
 */
export interface Fit {
  /** page width without the scrollbar */
  width: number;
  /** width between the page margins */
  room: number;
  /** screen height when the width last changed, so a hiding address bar moves nothing */
  height: number;
  phone: boolean;
  /** a phone or an upright tablet */
  upright: boolean;
}

export const LAPTOP = 1232;
export const TABLET = 744;
export const WIDE_TABLET = 1000;

const listeners = new Set<() => void>();
let current: Fit | null = null;
let width = -1;
let stop: (() => void) | null = null;

function measure(): boolean {
  const next = document.documentElement.clientWidth;
  if (next === width) return false;
  width = next;
  const laptop = window.matchMedia(`(min-width: ${LAPTOP}px)`).matches;
  const phone = !window.matchMedia(`(min-width: ${TABLET}px)`).matches;
  const upright = !window.matchMedia(`(min-width: ${WIDE_TABLET}px)`).matches;
  const before = current;
  current = laptop
    ? null
    : { width, room: width - (phone ? 40 : 64), height: window.innerHeight, phone, upright };
  return current !== before;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!stop) {
    let request = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(request);
      request = requestAnimationFrame(() => {
        if (measure()) listeners.forEach((run) => run());
      });
    });
    observer.observe(document.documentElement);
    stop = () => {
      cancelAnimationFrame(request);
      observer.disconnect();
    };
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stop?.();
      stop = null;
    }
  };
}

function getSnapshot() {
  if (width < 0) measure();
  return current;
}

/** null on a laptop, where every drawing keeps the size it was made at. */
export function useFit(): Fit | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}
