"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { useFit } from "@/hooks/use-fit";
import { prefersStill } from "@/lib/motion";
import { isPointing } from "@/lib/pointer";
import { Journey } from "./journey";
import { LAPTOP_ROADS } from "./roads";
import styles from "./Think.module.css";

const HOVER_DELAY = 70;
const REST_DELAY = 240;
/** The thoughts light up one after another on the first trip. */
const FIRST_LIGHT = 700;

interface Thought {
  label: string;
  words: ReactNode;
}

const THOUGHTS: Thought[] = [
  {
    label: "I design how it should feel to be there.",
    words: (
      <>
        <span>I design</span>
        <span>how it should</span>
        <span>
          <em>feel</em> to be there.
        </span>
      </>
    ),
  },
  {
    label: "The details you feel but never notice are the ones that took the longest.",
    words: (
      <>
        <span>The details</span>
        <span>you feel but never</span>
        <span>
          <em>notice</em> are the ones
        </span>
        <span>
          that took the{" "}
          {Array.from("longest.", (letter, i) => (
            <span key={i} className={styles.letter} style={{ "--n": i + 1 } as CSSProperties}>
              {letter}
            </span>
          ))}
        </span>
      </>
    ),
  },
  {
    label: "Less, but better.",
    words: (
      <>
        <span className={styles.less}>Less,</span>
        <span className={styles.better}>
          but <em>better.</em>
        </span>
      </>
    ),
  },
  {
    label: "Designed for people, not panels.",
    words: (
      <>
        <span>Designed</span>
        <span className={styles.people}>
          for <em>people,</em>
        </span>
        <span className={styles.panels}>not panels.</span>
      </>
    ),
  },
];

interface View {
  /** the thought the light is on, or null while all four rest */
  lit: number | null;
  /** the one that was clicked. A second click lets it go */
  held: number | null;
  seen: boolean;
  /** the first trip is over */
  settled: boolean;
}

export function Think() {
  const [view, setView] = useState<View>({ lit: null, held: null, seen: false, settled: false });
  const fit = useFit();

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const poolRef = useRef<HTMLDivElement>(null);
  const roadsRef = useRef<SVGGElement>(null);
  const trailsRef = useRef<SVGGElement>(null);
  const lightRef = useRef<SVGGElement>(null);
  const listRef = useRef<HTMLOListElement>(null);

  const journey = useRef<Journey | null>(null);
  const hover = useRef({ index: -1, freed: -1, timer: 0 });

  const forget = () => {
    window.clearTimeout(hover.current.timer);
    hover.current.index = -1;
  };
  const show = (lit: number | null) => {
    forget();
    setView((now) => ({ ...now, lit, seen: true, settled: true }));
  };
  const hold = (index: number) => {
    forget();
    const free = view.held === index;
    const next = free ? null : index;
    hover.current.freed = free ? index : -1;
    setView({ lit: next, held: next, seen: true, settled: true });
  };
  // A short pause, so a passing mouse does not set off every thought it crosses.
  const want = (index: number, event: PointerEvent) => {
    const { current: last } = hover;
    if (!isPointing(event) || last.index === index || last.freed === index) return;
    forget();
    if (index === view.lit) return;
    last.index = index;
    last.timer = window.setTimeout(() => show(index), HOVER_DELAY);
  };
  // Back to the clicked thought, or to rest.
  const leave = () => {
    forget();
    hover.current.freed = -1;
    hover.current.timer = window.setTimeout(() => {
      setView((now) => ({ ...now, lit: now.held, seen: true, settled: true }));
    }, REST_DELAY);
  };
  // While the room is lit, its light leans towards the mouse.
  const lean = (event: PointerEvent) => {
    const { current: pool } = poolRef;
    if (view.lit !== 0 || !pool || event.pointerType === "touch" || prefersStill()) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left - box.width / 2 + 380) * 0.45;
    const y = (event.clientY - box.top - 280) * 0.45;
    pool.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  };

  useEffect(() => {
    const [section, stage, list] = [sectionRef.current, stageRef.current, listRef.current];
    const [roads, trails, light] = [roadsRef.current, trailsRef.current, lightRef.current];
    if (!section || !stage || !list || !roads || !trails || !light) return;
    const engine = new Journey({
      section,
      stage,
      thoughts: Array.from(list.children) as HTMLElement[],
      roads: Array.from(roads.children) as SVGPathElement[],
      trails: Array.from(trails.children) as SVGPathElement[],
      light,
    });
    journey.current = engine;

    const observer = new IntersectionObserver(
      (entries) => {
        // A phone's section is taller than its screen, so filling the screen counts too.
        const seen = entries.some(
          ({ isIntersecting, intersectionRatio, intersectionRect }) =>
            isIntersecting &&
            (intersectionRatio >= 0.4 || intersectionRect.height > window.innerHeight * 0.45),
        );
        if (!seen && !prefersStill()) return;
        observer.disconnect();
        setView((now) => ({ ...now, seen: true }));
      },
      { threshold: [0.1, 0.2, 0.3, 0.4] },
    );
    observer.observe(section);

    const { current: waiting } = hover;
    return () => {
      observer.disconnect();
      window.clearTimeout(waiting.timer);
      engine.destroy();
      journey.current = null;
    };
  }, []);

  useEffect(() => {
    journey.current?.setFit(fit);
  }, [fit]);

  useEffect(() => {
    if (view.lit !== null) journey.current?.goTo(view.lit);
    else if (view.seen) {
      journey.current?.begin(() => setView((now) => ({ ...now, settled: true })));
    }
  }, [view.lit, view.seen]);

  return (
    <div className={styles.band}>
      <section
        id="think"
        ref={sectionRef}
        aria-labelledby="think-title"
        className={styles.section}
        data-lit={view.lit ?? undefined}
        data-seen={view.seen || undefined}
        onPointerMove={lean}
      >
        <div ref={stageRef} className={styles.stage}>
          <div aria-hidden="true" className={styles.room}>
            <div ref={poolRef} />
          </div>
          <svg aria-hidden="true" width="1200" height="552" className={styles.line}>
            <g ref={roadsRef} className={styles.roads}>
              {LAPTOP_ROADS.map(({ path }) => (
                <path key={path} d={path} pathLength="1" />
              ))}
            </g>
            <g ref={trailsRef} className={styles.trails}>
              {LAPTOP_ROADS.map(({ path }) => (
                <path key={path} d={path} pathLength="1" />
              ))}
            </g>
            <g ref={lightRef} opacity="0" className={styles.light}>
              <circle r="13" />
              <circle r="5" />
            </g>
          </svg>
          <div className={styles.head}>
            <span aria-hidden="true" />
            <h2 id="think-title">How I think</h2>
          </div>
          <ol ref={listRef} className={styles.thoughts}>
            {THOUGHTS.map(({ label, words }, i) => (
              <li
                key={label}
                data-on={(view.seen && (view.lit === null || view.lit === i)) || undefined}
                style={{ "--wait": `${view.settled ? 0 : i * FIRST_LIGHT}ms` } as CSSProperties}
                onPointerMove={(event) => want(i, event)}
                onPointerLeave={leave}
              >
                <button
                  type="button"
                  aria-label={label}
                  aria-pressed={view.held === i}
                  onClick={() => hold(i)}
                  onFocus={() => show(i)}
                  onBlur={leave}
                >
                  <span aria-hidden="true" className={styles.number}>
                    0{i + 1}
                  </span>
                  {words}
                </button>
              </li>
            ))}
          </ol>
          <p className={styles.tip}>Pick a thought and follow the light.</p>
        </div>
      </section>
    </div>
  );
}
