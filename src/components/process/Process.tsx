"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { steps } from "@/data/process";
import { useFit } from "@/hooks/use-fit";
import { prefersStill } from "@/lib/motion";
import { isPointing } from "@/lib/pointer";
import { Climb } from "./climb";
import {
  FAR_HILLS,
  FAR_SIDE,
  FLAG,
  HIKER,
  LIT_FACES,
  NEAR_HILLS,
  RIDGE_SHAPE,
  TENT,
  TENTS,
} from "./landscape";
import styles from "./Process.module.css";

const HOVER_DELAY = 60;

export function Process() {
  /** `seen` turns true once the section is on screen, and the climb begins */
  const [view, setView] = useState({ step: 0, seen: false });
  const follows = useFit()?.upright ?? false;

  const sectionRef = useRef<HTMLElement>(null);
  const skyRef = useRef<SVGSVGElement>(null);
  const sunRef = useRef<SVGCircleElement>(null);
  const farRef = useRef<SVGPathElement>(null);
  const nearRef = useRef<SVGPathElement>(null);
  const flagRef = useRef<SVGGElement>(null);
  const hikerRef = useRef<SVGGElement>(null);
  const bodyRef = useRef<SVGPathElement>(null);
  const listRef = useRef<HTMLOListElement>(null);

  const climb = useRef<Climb | null>(null);
  const latest = useRef(view);
  /** the step that was clicked last, where the climber goes back to */
  const held = useRef<number | null>(null);
  const hover = useRef({ index: -1, timer: 0 });

  const forget = () => {
    window.clearTimeout(hover.current.timer);
    hover.current.index = -1;
  };
  const show = (step: number) => {
    forget();
    if (!follows) setView({ step, seen: true });
  };
  const pick = (step: number) => {
    if (follows) {
      climb.current?.scrollTo(step);
      return;
    }
    held.current = step;
    show(step);
  };
  // A short pause keeps a passing mouse from switching every step it crosses.
  const want = (step: number, event: PointerEvent) => {
    if (!isPointing(event) || follows || hover.current.index === step) return;
    forget();
    if (step === view.step) return;
    hover.current = { index: step, timer: window.setTimeout(() => show(step), HOVER_DELAY) };
  };

  useEffect(() => {
    const [section, sky, list] = [sectionRef.current, skyRef.current, listRef.current];
    const [sun, far, near] = [sunRef.current, farRef.current, nearRef.current];
    const [flag, hiker, body] = [flagRef.current, hikerRef.current, bodyRef.current];
    if (!section || !sky || !list || !sun || !far || !near || !flag || !hiker || !body) return;

    const items = Array.from(list.children) as HTMLElement[];
    const engine = new Climb(
      { section, sky, sun, far, near, flag, hiker, body, steps: items },
      (step) => setView((now) => (now.step === step && now.seen ? now : { step, seen: true })),
    );
    climb.current = engine;

    // The climb begins when the section comes into view.
    const observer = new IntersectionObserver(
      (entries) => {
        if (!prefersStill() && !entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        setView((now) => (now.seen ? now : { ...now, seen: true }));
      },
      { threshold: 0.4 },
    );
    observer.observe(section);

    const { current: waiting } = hover;
    return () => {
      observer.disconnect();
      window.clearTimeout(waiting.timer);
      engine.destroy();
      climb.current = null;
    };
  }, []);

  useEffect(() => {
    const { step, seen } = latest.current;
    climb.current?.setFollowing(follows, seen ? step : null);
  }, [follows]);

  useEffect(() => {
    const before = latest.current;
    latest.current = view;
    if (before !== view && view.seen && !follows) climb.current?.walkTo(view.step);
  }, [view, follows]);

  return (
    <>
      <div className={styles.divider} />
      <section
        id="process"
        ref={sectionRef}
        aria-labelledby="process-title"
        className={styles.section}
      >
        <svg
          ref={skyRef}
          aria-hidden="true"
          width="4000"
          height="552"
          viewBox="-1400 0 4000 552"
          className={styles.sky}
        >
          <circle ref={sunRef} cx="742" cy="92" r="46" className={styles.sun} />
          <path ref={farRef} d={FAR_HILLS} className={styles.far} />
          <path ref={nearRef} d={NEAR_HILLS} className={styles.near} />
          {TENTS.map(([x, y], i) => (
            <path
              key={x}
              d={TENT}
              transform={`translate(${x} ${y}) scale(0.15)`}
              className={styles.tent}
              data-reached={(view.seen && view.step >= i) || undefined}
            />
          ))}
          <g ref={flagRef} transform="translate(1036 208)">
            <path d={FLAG} transform="translate(-6 -44) scale(0.2)" className={styles.climber} />
          </g>
          <path d={RIDGE_SHAPE} className={styles.ridge} />
          <path d={FAR_SIDE} className={styles.farSide} />
          <path d={LIT_FACES} className={styles.lit} />
          <g ref={hikerRef} transform="translate(-286 430)">
            <path
              ref={bodyRef}
              d={HIKER}
              transform="scale(0.19) translate(-128 -238)"
              className={styles.climber}
            />
          </g>
        </svg>
        <div aria-hidden="true" className={styles.edge} />
        <div
          className={styles.stage}
          onPointerLeave={() => {
            forget();
            if (held.current !== null) show(held.current);
          }}
        >
          <div className={styles.head}>
            <h2 id="process-title">My process</h2>
            <p className={styles.mouseTip}>
              Four camps to the top. Hover a step and I walk up to it.
            </p>
            <p className={styles.touchTip}>
              Four camps to the top. Tap a step and I walk up to it.
            </p>
            <p className={styles.scrollTip}>Four camps to the top. Scroll and I climb with you.</p>
          </div>
          <ol ref={listRef} className={styles.list}>
            {steps.map(({ title, text }, i) => (
              <li
                key={title}
                data-on={i === view.step || undefined}
                onPointerMove={(event) => want(i, event)}
                onClick={() => pick(i)}
              >
                <h3>
                  <button type="button" aria-pressed={i === view.step} onFocus={() => show(i)}>
                    {title}
                  </button>
                </h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
