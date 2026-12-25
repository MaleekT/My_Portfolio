"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight } from "@/components/ui/icons";
import { useFit } from "@/hooks/use-fit";
import { useReducedMotion } from "@/hooks/use-media";
import { useSite } from "@/hooks/use-site";
import { prefersStill } from "@/lib/motion";
import { REPLAY_EVENT, site } from "@/lib/site";
import { Timers } from "@/lib/timers";
import { Cord } from "./cord";
import { openCurtain } from "./curtain";
import { Words } from "./words";
import styles from "./Entrance.module.css";

const MESSAGE =
  "The hard part isn’t adding things. It’s knowing what to leave out. I find the job your site has to do, then design and build everything around it. If it could be anyone’s site, it’s not done.";

/** An old bulb catches on the third try: [ms, lit]. */
const FLICKER: [number, boolean][] = [
  [0, true],
  [60, false],
  [130, true],
  [180, false],
];
const LAMP_STEADY = 320;

const CURTAIN_MS = 1700;
const QUICK_CURTAIN_MS = 1000;

type Reading = "waiting" | "reading" | "read";
type Leaving = "curtain" | "fade" | "quick-fade";

/**
 * The welcome, and the light cord that hangs over the whole site. The page is
 * its children: always in the server markup, and out of reach until the visitor
 * comes in.
 */
export function Entrance({ children }: { children: ReactNode }) {
  const { theme, inside } = useSite();
  const still = useReducedMotion();
  const fit = useFit();

  const [reading, setReading] = useState<Reading>("waiting");
  const [flicker, setFlicker] = useState<boolean | null>(null);
  const [pulled, setPulled] = useState(false);
  const [leaving, setLeaving] = useState<Leaving>("fade");
  const [frozenWidth, setFrozenWidth] = useState<number>();

  const rootRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const beadRef = useRef<HTMLButtonElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const welcomeRef = useRef<HTMLDivElement>(null);
  const wordsRef = useRef<HTMLSpanElement>(null);
  const comeInRef = useRef<HTMLButtonElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const cord = useRef<Cord | null>(null);
  const words = useRef<Words | null>(null);
  const closeCurtain = useRef<(() => void) | null>(null);
  const timers = useRef(new Timers());
  const flickers = useRef(new Timers());

  const lit = flicker ?? theme === "light";

  const switchLight = useCallback(() => {
    flickers.current.clear();
    setPulled(true);
    const now = site.get();
    const next = now.theme === "light" ? "dark" : "light";
    if (next === "light" && !now.inside && !prefersStill()) {
      FLICKER.forEach(([ms, on]) => flickers.current.after(ms, () => setFlicker(on)));
      flickers.current.after(LAMP_STEADY, () => setFlicker(null));
      setFlicker(false);
    } else {
      setFlicker(null);
    }
    site.setTheme(next);
  }, []);

  const finishReading = useCallback(() => {
    const skipHadFocus = document.activeElement === skipRef.current;
    words.current?.show();
    setReading("read");
    // Skip has done its job, so the keyboard moves on to Come in.
    if (skipHadFocus) timers.current.after(60, () => comeInRef.current?.focus({ preventScroll: true }));
    if (!prefersStill()) cord.current?.sway();
  }, []);

  // The cord, for as long as the page is open.
  useEffect(() => {
    if (!rootRef.current || !lineRef.current || !beadRef.current) return;
    const engine = new Cord(
      { root: rootRef.current, line: lineRef.current, bead: beadRef.current },
      switchLight,
    );
    cord.current = engine;
    return () => {
      engine.destroy();
      cord.current = null;
    };
  }, [switchLight]);

  useEffect(() => {
    if (still) cord.current?.settle();
    else cord.current?.refresh();
  }, [inside, fit, still]);

  // The message reads itself out once its font is in and the tab is being looked at.
  useEffect(() => {
    if (inside || reading !== "waiting" || !wordsRef.current) return;
    const engine = new Words(wordsRef.current);
    words.current = engine;
    let gone = false;
    let fontReady = false;
    const start = () => {
      if (gone || !fontReady || document.hidden) return;
      gone = true;
      if (still) {
        finishReading();
        return;
      }
      setReading("reading");
      engine.play(finishReading);
    };
    const onFont = () => {
      fontReady = true;
      start();
    };
    if (still) onFont();
    else document.fonts.ready.then(onFont, onFont);
    const slowFont = window.setTimeout(onFont, 1500);
    document.addEventListener("visibilitychange", start);
    return () => {
      gone = true;
      window.clearTimeout(slowFont);
      document.removeEventListener("visibilitychange", start);
    };
  }, [inside, reading, still, finishReading]);

  // Nothing behind the welcome can be reached. Set here and not in the markup, so the page still works without JavaScript.
  useEffect(() => {
    if (pageRef.current) pageRef.current.inert = !inside;
  }, [inside]);

  // A page brought back by the Back button must not resume halfway through a curtain.
  useEffect(() => {
    const onReturn = (event: PageTransitionEvent) => {
      if (event.persisted) closeCurtain.current?.();
    };
    window.addEventListener("pageshow", onReturn);
    return () => window.removeEventListener("pageshow", onReturn);
  }, []);

  useEffect(() => {
    const [all, lamp] = [timers.current, flickers.current];
    return () => {
      all.clear();
      lamp.clear();
      closeCurtain.current?.();
      words.current?.show();
    };
  }, []);

  const comeIn = (quick: boolean) => {
    if (inside || !welcomeRef.current || !canvasRef.current) return;
    const { offsetWidth: width, offsetHeight: height } = welcomeRef.current;
    const duration = quick ? QUICK_CURTAIN_MS : CURTAIN_MS;
    words.current?.show();
    closeCurtain.current = still
      ? null
      : openCurtain(canvasRef.current, { width, height, light: lit, duration });
    const curtain = closeCurtain.current !== null;
    setFrozenWidth(width); // it keeps its width while it goes, whatever the scrollbar does
    setLeaving(curtain ? "curtain" : quick ? "quick-fade" : "fade");
    setReading("read");
    // The first photo is printed once the curtain is nearly open.
    site.setInside(true, curtain ? duration - 200 : undefined);
    timers.current.after(450, () =>
      document.getElementById("hero-title")?.focus({ preventScroll: true }),
    );
  };

  useEffect(() => {
    const replay = () => {
      timers.current.clear();
      flickers.current.clear();
      closeCurtain.current?.();
      setFlicker(null);
      setPulled(false);
      setFrozenWidth(undefined);
      words.current?.hide();
      site.setTheme("dark");
      site.setInside(false);
      setReading("waiting");
      window.scrollTo({ top: 0, behavior: "instant" });
      timers.current.after(80, () => beadRef.current?.focus({ preventScroll: true }));
    };
    window.addEventListener(REPLAY_EVENT, replay);
    return () => window.removeEventListener(REPLAY_EVENT, replay);
  }, []);

  return (
    <div ref={rootRef} id="top" className={styles.root} data-lit={lit || undefined}>
      <div ref={lineRef} aria-hidden="true" className={styles.cord} />
      <button
        ref={beadRef}
        type="button"
        className={styles.bead}
        aria-label="Light switch"
        aria-pressed={theme === "light"}
        onClick={() => {
          if (cord.current?.moved) cord.current.moved = false;
          else if (still) switchLight();
          else cord.current?.pullOnce();
        }}
        onPointerDown={(event) => {
          if (still) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          cord.current?.grab(event.clientX, event.clientY);
        }}
        onPointerMove={(event) => cord.current?.move(event.clientX, event.clientY)}
        onPointerUp={() => cord.current?.drop()}
        onPointerCancel={() => cord.current?.drop()}
      >
        <span aria-hidden="true" />
      </button>

      <div ref={pageRef}>{children}</div>

      <canvas ref={canvasRef} aria-hidden="true" width={1} height={1} className={styles.curtain} />

      <div
        ref={welcomeRef}
        className={styles.welcome}
        aria-hidden={inside}
        data-reading={reading}
        data-pulled={pulled || undefined}
        data-leaving={inside ? leaving : undefined}
        style={{ width: inside ? frozenWidth : undefined } as CSSProperties}
      >
        <div aria-hidden="true" className={styles.halo} />
        <div className={styles.text}>
          <p className={styles.name}>Maleek Taiwo, UI/UX designer and website developer</p>
          <p className={styles.message}>
            <span className="sr-only">{MESSAGE}</span>
            <span ref={wordsRef} aria-hidden="true">
              {MESSAGE.split(" ").flatMap((word, i) => [
                i > 0 ? " " : null,
                <span key={i} style={{ opacity: 0.12 }}>
                  {word}
                </span>,
              ])}
            </span>
          </p>
          <div className={styles.next}>
            <button
              ref={comeInRef}
              type="button"
              className={styles.comeIn}
              onClick={() => comeIn(false)}
            >
              Come in
              <ArrowRight strokeWidth={2} />
            </button>
            <p>
              {theme === "light"
                ? "Pull the cord for the dark site"
                : "Pull the cord for the light site"}
            </p>
          </div>
        </div>
        <div aria-hidden="true" className={styles.lamp}>
          <span className={styles.wire} />
          <span className={styles.socket} />
          <span className={styles.bulb} />
        </div>
        <button ref={skipRef} type="button" className={styles.skip} onClick={() => comeIn(true)}>
          Skip
        </button>
      </div>
      <noscript>
        <style>{`.${styles.root}{height:auto!important}.${styles.welcome},.${styles.cord},.${styles.bead}{display:none!important}`}</style>
      </noscript>
    </div>
  );
}
