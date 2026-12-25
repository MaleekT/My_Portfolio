"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { EXPERTISE_COUNT, tools } from "@/data/tools";
import { useFit } from "@/hooks/use-fit";
import { isPointing } from "@/lib/pointer";
import { dropBall, type DropParts } from "./drop";
import styles from "./Tools.module.css";

const GROUPS = [
  { title: "Expertise", from: 0, items: tools.slice(0, EXPERTISE_COUNT) },
  { title: "Tools", from: EXPERTISE_COUNT, items: tools.slice(EXPERTISE_COUNT) },
];
/** The handle moves seven on, so every name comes up once before any repeats. */
const TURN = 7;
const FIRST = 1;
const HOVER_DELAY = 100;

/** Where an arrow key leads, by the rows the names have wrapped into. O(names) */
function neighbour(names: HTMLElement[], from: number, key: string): number | null {
  const rows: number[][] = [];
  let lastTop = -Infinity;
  names.forEach((name, i) => {
    const { top } = name.getBoundingClientRect();
    if (Math.abs(top - lastTop) > 8) rows.push([]);
    lastTop = top;
    rows[rows.length - 1].push(i);
  });
  const row = rows.findIndex((line) => line.includes(from));
  const column = rows[row].indexOf(from);
  switch (key) {
    case "ArrowRight":
      return Math.min(names.length - 1, from + 1);
    case "ArrowLeft":
      return Math.max(0, from - 1);
    case "ArrowDown":
    case "ArrowUp": {
      const line = rows[row + (key === "ArrowDown" ? 1 : -1)];
      return line ? line[Math.min(line.length - 1, column)] : from;
    }
    default:
      return null;
  }
}

export function Tools() {
  const [view, setView] = useState({ shown: FIRST, turns: 0 });
  const fit = useFit();

  const sectionRef = useRef<HTMLElement>(null);
  const sayRef = useRef<HTMLDivElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const machineRef = useRef<HTMLDivElement>(null);
  const fitRef = useRef(fit);

  /** the name that was clicked last: the mouse can look around and leave without losing it */
  const held = useRef<number | null>(null);
  const hover = useRef({ index: -1, timer: 0 });

  const forget = () => {
    window.clearTimeout(hover.current.timer);
    hover.current.index = -1;
  };
  const show = (index: number) => {
    forget();
    setView((now) => (now.shown === index ? now : { shown: index, turns: now.turns + 1 }));
  };
  const hold = (index: number) => {
    held.current = index;
    show(index);
  };
  // A short pause keeps a passing mouse from switching everything it crosses.
  const want = (index: number, event: PointerEvent) => {
    if (!isPointing(event) || hover.current.index === index) return;
    forget();
    if (index === view.shown) return;
    hover.current = { index, timer: window.setTimeout(() => show(index), HOVER_DELAY) };
  };
  const onKeyDown = (index: number, event: KeyboardEvent) => {
    const names = Array.from(
      sectionRef.current?.querySelectorAll<HTMLElement>("[data-name]") ?? [],
    );
    const next = neighbour(names, index, event.key);
    if (next === null) return;
    event.preventDefault();
    names[next].focus();
  };

  useEffect(() => {
    fitRef.current = fit;
  }, [fit]);

  useLayoutEffect(() => {
    if (view.turns === 0) return;
    const parts = {
      say: sayRef.current,
      ball: ballRef.current,
      shade: shadeRef.current,
      machine: machineRef.current,
    };
    if (Object.values(parts).some((part) => !part)) return;
    return dropBall(parts as DropParts, fitRef.current);
  }, [view.turns]);

  useEffect(() => {
    const { current: waiting } = hover;
    return () => window.clearTimeout(waiting.timer);
  }, []);

  const tool = tools[view.shown];

  return (
    <div className={styles.band}>
      <section
        id="skills"
        ref={sectionRef}
        aria-labelledby="skills-title"
        className={styles.section}
        data-low={(fit?.phone && fit.height < 700) || undefined}
        data-flat={(fit?.phone && fit.height < 520) || undefined}
      >
        <div
          className={styles.stage}
          onPointerLeave={() => {
            forget();
            if (held.current !== null) show(held.current);
          }}
        >
          <div className={styles.head}>
            <h2 id="skills-title">Tools and expertise</h2>
            <p>Pick a name, or turn the handle and see what drops out.</p>
          </div>

          {GROUPS.map(({ title, from, items }) => (
            <div key={title} role="group" aria-label={title} className={styles.group}>
              <p>{title}</p>
              <div className={styles.names}>
                {items.map(({ name }, i) => {
                  const index = from + i;
                  const on = index === view.shown;
                  return (
                    <button
                      key={name}
                      type="button"
                      data-name=""
                      aria-pressed={on}
                      tabIndex={on ? 0 : -1}
                      onPointerMove={(event) => want(index, event)}
                      onFocus={() => show(index)}
                      onClick={() => hold(index)}
                      onKeyDown={(event) => onKeyDown(index, event)}
                    >
                      <span>{name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className={styles.dock}>
            <div className={styles.answer}>
              <div ref={sayRef} aria-live="polite">
                <p className={styles.name}>{tool.name}</p>
                <p className={styles.does}>{tool.does}</p>
                <p className={styles.used}>Used on {tool.usedOn}</p>
              </div>
              <div aria-hidden="true" className={styles.tray}>
                <div ref={shadeRef} className={styles.shade} />
                <div ref={ballRef} className={styles.ball} data-colour={view.shown % 4} />
              </div>
            </div>
            <div className={styles.rig}>
              <div ref={machineRef} aria-hidden="true" className={styles.machine}>
                <div className={styles.shadow} />
                {/* three pictures of the same machine, so the balls inside settle after a turn */}
                {["a", "b", "c"].map((mix, i) => (
                  <div
                    key={mix}
                    className={styles.picture}
                    data-mix={mix}
                    data-shown={view.turns % 3 === i || undefined}
                  />
                ))}
              </div>
              <button
                type="button"
                className={styles.handle}
                aria-label="Turn the handle for another one"
                onClick={() => hold((view.shown + TURN) % tools.length)}
              >
                <span
                  aria-hidden="true"
                  style={{ transform: `rotate(${view.turns * 90}deg)` }}
                />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
