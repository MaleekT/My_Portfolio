"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import type { EnquiryKind } from "@/data/contact";
import { useFit } from "@/hooks/use-fit";
import { useSite } from "@/hooks/use-site";
import { EASE_OUT, prefersStill } from "@/lib/motion";
import { isPointing } from "@/lib/pointer";
import { Timers } from "@/lib/timers";
import { ContactForm } from "./ContactForm";
import styles from "./Contact.module.css";

const HOVER_DELAY = 90;
const CLOSE_DELAY = 240;
/** A form takes clicks only once it can be seen. Until then a click there holds its half open. */
const READY_DELAY = 440;

const HALVES = [
  { kind: "hire", words: ["Hire", "me"], line: "Full-time roles" },
  { kind: "project", words: ["Start a", "project"], line: "Websites, redesigns and builds" },
] as const satisfies readonly { kind: EnquiryKind; words: readonly string[]; line: string }[];

interface View {
  open: EnquiryKind | null;
  /** what was open before, because a half that comes back from the side fades in instead of crossing the big words */
  before: EnquiryKind | null;
  /** clicked or being filled in, so the mouse can leave without closing it */
  held: EnquiryKind | null;
}

const CLOSED: View = { open: null, before: null, held: null };

export function Contact() {
  const [view, setView] = useState<View>(CLOSED);
  const [ready, setReady] = useState<EnquiryKind | null>(null);
  const { theme } = useSite();
  const stacked = useFit()?.upright ?? false;

  const halves = useRef(new Map<EnquiryKind, HTMLDivElement>());
  const titles = useRef(new Map<EnquiryKind, HTMLButtonElement>());
  const forms = useRef(new Map<EnquiryKind, HTMLFormElement>());
  const hover = useRef({
    timers: new Timers(),
    next: null as EnquiryKind | null,
    /** just let go: the mouse has to leave before it can open this one again */
    freed: null as EnquiryKind | null,
  });

  const forget = () => {
    hover.current.timers.clear();
    hover.current.next = null;
  };
  const go = (open: EnquiryKind | null, held: EnquiryKind | null) => {
    forget();
    setView((now) => ({ open, held, before: now.open === open ? now.before : now.open }));
  };
  const keep = (kind: EnquiryKind) => {
    if (view.held === kind) forget();
    else go(kind, kind);
  };
  const toggle = (kind: EnquiryKind) => {
    const free = view.held === kind;
    hover.current.freed = free ? kind : null;
    go(free ? null : kind, free ? null : kind);
  };
  /** A click anywhere on a half holds it open. */
  const tap = (kind: EnquiryKind, event: MouseEvent) => {
    if (!(event.target as Element).closest("button, a, input, textarea, label")) keep(kind);
  };
  /** Pointing at a half opens it, unless the other one is being filled in. */
  const want = (kind: EnquiryKind, event: PointerEvent) => {
    const { current: now } = hover;
    if (!isPointing(event) || stacked || view.held) return;
    if (now.next === kind || now.freed === kind) return;
    forget();
    now.freed = null;
    if (view.open === kind) return;
    now.next = kind;
    now.timers.after(HOVER_DELAY, () => go(kind, null));
  };
  const leave = () => {
    forget();
    hover.current.freed = null;
    if (!view.held && view.open) hover.current.timers.after(CLOSE_DELAY, () => go(null, null));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !view.open) return;
    const { open } = view;
    hover.current.freed = open;
    go(null, null);
    titles.current.get(open)?.focus();
  };

  useEffect(() => {
    if (!view.open) return;
    const { open } = view;
    const timer = window.setTimeout(() => setReady(open), READY_DELAY);
    return () => {
      window.clearTimeout(timer);
      setReady(null);
    };
    // Only a half opening or closing counts here, not one that was open and is now held.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.open]);

  // On a phone the opened half comes to the top of the screen, and its form rises into place.
  const opened = useRef<EnquiryKind | null>(null);
  useEffect(() => {
    const changed = opened.current !== view.open;
    opened.current = view.open;
    if (!changed || !view.open || !stacked) return;
    const half = halves.current.get(view.open);
    if (!half) return;
    const still = prefersStill();
    const slant = view.open === "project" ? 34 : 0;
    window.scrollBy({
      top: half.getBoundingClientRect().top + slant,
      behavior: still ? "auto" : "smooth",
    });
    forms.current.get(view.open)?.animate(
      still
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [
            { opacity: 0, transform: "translateY(14px)" },
            { opacity: 1, transform: "translateY(0px)" },
          ],
      {
        duration: still ? 160 : 420,
        delay: still ? 0 : 120,
        easing: EASE_OUT,
        fill: "backwards",
      },
    );
  }, [view.open, stacked]);

  useEffect(() => {
    const { timers } = hover.current;
    return () => timers.clear();
  }, []);

  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className={styles.section}
      data-open={view.open ?? "none"}
      onPointerLeave={leave}
      onKeyDown={onKeyDown}
    >
      {HALVES.map(({ kind, words, line }) => {
        const on = view.open === kind;
        const away = view.open !== null && !on;
        return (
          <div
            key={kind}
            ref={(el) => {
              if (el) halves.current.set(kind, el);
              else halves.current.delete(kind);
            }}
            className={`${styles.half} ${styles[kind]}`}
            data-on={on || undefined}
            data-away={away || undefined}
            data-back={(!away && view.before !== null && view.before !== kind) || undefined}
            onPointerMove={(event) => want(kind, event)}
            onClick={(event) => tap(kind, event)}
          >
            <div className={styles.stage}>
              {kind === "hire" && (
                <h2 id="contact-title" className={styles.title}>
                  What brings you here?
                </h2>
              )}
              <div aria-hidden="true" className={styles.art}>
                {kind === "hire" ? (
                  <div className={styles.portrait} />
                ) : (
                  <div className={styles.sites}>
                    <div />
                    <div />
                    <div />
                  </div>
                )}
              </div>
              <div className={styles.big}>
                <h3>
                  <button
                    ref={(el) => {
                      if (el) titles.current.set(kind, el);
                      else titles.current.delete(kind);
                    }}
                    type="button"
                    aria-expanded={on}
                    aria-controls={`contact-${kind}`}
                    onClick={() => toggle(kind)}
                  >
                    {words[0]}{" "}
                    <br />
                    {words[1]}
                  </button>
                </h3>
              </div>
              <p className={styles.line}>
                {line}
                <span aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 256 256">
                    <path d="M228,128a12,12,0,0,1-12,12H140v76a12,12,0,0,1-24,0V140H40a12,12,0,0,1,0-24h76V40a12,12,0,0,1,24,0v76h76A12,12,0,0,1,228,128Z" />
                  </svg>
                </span>
              </p>
              <ContactForm
                ref={(el) => {
                  if (el) forms.current.set(kind, el);
                  else forms.current.delete(kind);
                }}
                id={`contact-${kind}`}
                kind={kind}
                held={view.held === kind}
                tone={(theme === "light") === (kind === "hire") ? "light" : "dark"}
                className={`${styles.form} ${ready === kind ? styles.ready : ""}`}
                onUse={() => keep(kind)}
              />
            </div>
          </div>
        );
      })}
    </section>
  );
}
