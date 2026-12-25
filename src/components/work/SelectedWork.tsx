"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { ArrowLeft, ArrowOut, ArrowRight, Check } from "@/components/ui/icons";
import { projects } from "@/data/projects";
import { TABLET } from "@/hooks/use-fit";
import { EASE_OUT, prefersStill } from "@/lib/motion";
import { isPointing } from "@/lib/pointer";
import { Building, type Built } from "./Building";
import { buildingOf, GROUND } from "./buildings";
import styles from "./SelectedWork.module.css";

const CHAPTERS = ["The brief", "The approach", "The results"] as const;

interface View {
  project: number;
  /** reading the case study, instead of browsing the row */
  open: boolean;
  chapter: number;
}

const isPhone = () => !window.matchMedia(`(min-width: ${TABLET}px)`).matches;
const scrollStyle = (): ScrollBehavior => (prefersStill() ? "auto" : "smooth");

/** Motion is only ever added on top of content that is already there. */
function rise(el: HTMLElement | null, distance: number, duration: number) {
  if (!el) return;
  const reduced = prefersStill();
  const moves = !reduced && distance > 0;
  el.animate(
    [
      { opacity: 0, ...(moves && { transform: `translateY(${distance}px)` }) },
      { opacity: 1, ...(moves && { transform: "translateY(0px)" }) },
    ],
    { duration: reduced ? 160 : duration, easing: EASE_OUT, fill: "backwards" },
  );
}

/** Blocks land from the ground up, then the uncut picture settles over the website. */
function buildUp(wall: HTMLElement | null, parts: ReturnType<typeof buildingOf>) {
  if (!wall) return;
  const reduced = prefersStill();
  parts.forEach((part, i) => {
    const el = wall.children[i];
    if (reduced) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
    } else if (part.kind === "whole") {
      el.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 200,
        delay: 480,
        easing: "ease",
        fill: "backwards",
      });
    } else {
      el.animate(
        [
          { opacity: 0, transform: "translateY(-54px)" },
          { opacity: 1, transform: "translateY(-20px)", offset: 0.3 },
          { opacity: 1, transform: "translateY(0px)" },
        ],
        {
          duration: 340,
          delay: 30 + (GROUND - part.bottom) * 0.62 + (part.left % 90) * 0.5,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "backwards",
        },
      );
    }
  });
}

/** The old building steps back as a copy, only as far built as it was at that moment. */
function stepBack(wall: HTMLElement | null, ghost: HTMLElement | null) {
  if (!wall || !ghost) return;
  // Read first, write after: a copy forgets which blocks were still in the air.
  const looks = Array.from(wall.children, (part) => {
    const { opacity, transform } = getComputedStyle(part);
    return { opacity, transform };
  });
  const copy = wall.cloneNode(true) as HTMLElement;
  looks.forEach((look, i) => Object.assign((copy.children[i] as HTMLElement).style, look));
  copy.removeAttribute("role");
  copy.removeAttribute("aria-label");
  copy.inert = true;
  ghost.replaceChildren(copy);
  copy.animate(
    prefersStill()
      ? [{ opacity: 1 }, { opacity: 0 }]
      : [
          { opacity: 1, translate: "0px 0px" },
          { opacity: 0, translate: "0px 12px" },
        ],
    { duration: 200, easing: EASE_OUT, fill: "forwards" },
  ).onfinish = () => copy.remove();
}

export function SelectedWork() {
  const [view, setView] = useState<View>({ project: 0, open: false, chapter: 0 });
  const shown = useRef(view);

  const sectionRef = useRef<HTMLElement>(null);
  const rowRef = useRef<HTMLElement>(null);
  const wallRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const chapterRef = useRef<HTMLDivElement>(null);

  const pointer = useRef("");
  const wanted = useRef({ index: -1, x: 0, y: 0, timer: 0 });

  const project = projects[view.project];
  const built: Built = view.open ? (view.chapter as Built) : 2;

  const forget = useCallback(() => {
    window.clearTimeout(wanted.current.timer);
    wanted.current.index = -1;
  }, []);

  const show = (index: number) => {
    forget();
    if (view.open || index === view.project) return;
    stepBack(wallRef.current, ghostRef.current);
    setView({ project: index, open: false, chapter: 0 });
  };

  const read = (index: number) => {
    forget();
    if (view.open && index === view.project) return;
    if (index !== view.project) stepBack(wallRef.current, ghostRef.current);
    setView({ project: index, open: true, chapter: 0 });
  };

  const close = useCallback(() => {
    forget();
    setView((now) => ({ ...now, open: false, chapter: 0 }));
  }, [forget]);

  // Waits for the pointer to slow down, so sweeping along the row rebuilds nothing on the way.
  const want = (index: number, event: PointerEvent) => {
    if (!isPointing(event)) return;
    const { clientX: x, clientY: y } = event;
    const last = wanted.current;
    if (index === last.index && Math.abs(x - last.x) < 6 && Math.abs(y - last.y) < 6) return;
    forget();
    const timer =
      index !== view.project && !view.open ? window.setTimeout(() => show(index), 90) : 0;
    wanted.current = { index, x, y, timer };
  };

  // By touch the first tap shows and the second opens. Inside a case study one tap goes straight to the next.
  const pick = (index: number) => {
    const firstTap = pointer.current === "touch" && !view.open && index !== view.project;
    pointer.current = "";
    if (firstTap) show(index);
    else read(index);
  };

  useLayoutEffect(() => {
    const before = shown.current;
    shown.current = view;
    const changed = before.project !== view.project;
    const turned = before.open !== view.open;
    const newChapter = before.chapter !== view.chapter;
    if (!changed && !turned && !newChapter) return;

    const names = rowRef.current?.querySelectorAll("button");
    const name = names?.[view.project];
    const row = rowRef.current;
    if (changed) {
      buildUp(wallRef.current, buildingOf(projects[view.project].id));
      // A swiped row brings the picked name to its middle.
      if (name && row && row.scrollWidth > row.clientWidth) {
        const left = name.offsetLeft - (row.clientWidth - name.offsetWidth) / 2;
        row.scrollTo({ left, behavior: scrollStyle() });
      }
    }

    if (!view.open) rise(summaryRef.current, turned ? 0 : 8, 260);
    else if (changed || turned) rise(pageRef.current, 10, 320);
    else rise(chapterRef.current, 10, 280);

    if (turned) {
      (view.open ? titleRef.current : name)?.focus({ preventScroll: true });
    } else if (view.open && !sectionRef.current?.contains(document.activeElement)) {
      titleRef.current?.focus({ preventScroll: true }); // Safari drops focus when a button is clicked
    }

    if (turned || (changed && view.open)) bringIntoView(sectionRef.current, row, view.open);
  }, [view]);

  useEffect(() => {
    if (!view.open) return;
    // Escape closes the case study while it is in view, but not from a form field.
    const onKey = (event: KeyboardEvent) => {
      const section = sectionRef.current;
      if (event.key !== "Escape" || !section || section.closest("[inert]")) return;
      if ((event.target as Element).matches("input, textarea, select")) return;
      const { top, bottom } = section.getBoundingClientRect();
      if (bottom > 80 && top < window.innerHeight - 80) {
        event.preventDefault();
        close();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [view.open, close]);

  // The pictures are ready before the first hover, but only once the section is near.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        projects.forEach(({ image }) => {
          new Image().src = image.src;
        });
      },
      { rootMargin: "600px" },
    );
    observer.observe(section);
    const { current: hover } = wanted;
    return () => {
      observer.disconnect();
      window.clearTimeout(hover.timer);
    };
  }, []);

  const position = `${project.name}, ${view.project + 1} of ${projects.length}`;

  return (
    <div className={styles.band}>
      <section
        id="work"
        ref={sectionRef}
        aria-labelledby="work-title"
        className={styles.section}
        data-open={view.open || undefined}
      >
        <div className={styles.stage}>
          <div className={styles.head}>
            <h2 id="work-title">Selected work</h2>
            <p className={styles.mouseTip}>
              Hover a name to build its website. Click for the case study.
            </p>
            <p className={styles.touchTip}>
              Tap a name to build its website, and tap it again for the case study.
            </p>
          </div>
          <p aria-live="polite" className="sr-only">
            {view.open ? `${position}, ${CHAPTERS[view.chapter]}` : position}
          </p>

          <nav ref={rowRef} aria-label="Projects" className={styles.row} onPointerLeave={forget}>
            {projects.map(({ id, short }, i) => (
              <button
                key={id}
                type="button"
                className={styles.slab}
                data-project={id}
                aria-label={`${short}, open the case study`}
                aria-current={i === view.project}
                onPointerDown={(event) => {
                  pointer.current = event.pointerType;
                }}
                onPointerMove={(event) => want(i, event)}
                onFocus={() => {
                  if (pointer.current !== "touch") show(i);
                }}
                onClick={() => pick(i)}
              >
                <span>{short}</span>
              </button>
            ))}
            <span aria-hidden="true" className={styles.rowEnd} />
          </nav>

          <div ref={ghostRef} aria-hidden="true" className={styles.ghost} />
          <Building
            ref={wallRef}
            project={project}
            built={built}
            onClick={view.open ? undefined : () => read(view.project)}
          />

          {view.open ? (
            <article ref={pageRef} aria-labelledby="case-title" className={styles.page}>
              <div className={styles.bar}>
                <button type="button" className={styles.quiet} onClick={close}>
                  <ArrowLeft className={styles.nudgeLeft} />
                  All work
                </button>
                {!project.siteDown && (
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Visit the live site: ${project.name}`}
                    className={styles.quiet}
                  >
                    Visit the live site
                    <ArrowOut />
                  </a>
                )}
              </div>
              <h3 id="case-title" ref={titleRef} tabIndex={-1}>
                {project.name}
              </h3>
              <p className={styles.kind}>{project.kind}</p>
              <div className={styles.chapters}>
                {CHAPTERS.map((title, i) => (
                  <button
                    key={title}
                    type="button"
                    className={styles.slab}
                    aria-current={i === view.chapter ? "step" : false}
                    onClick={() => setView((now) => ({ ...now, chapter: i }))}
                  >
                    <span>{title}</span>
                  </button>
                ))}
                <span aria-hidden="true" className={styles.chaptersEnd} />
              </div>
              <div ref={chapterRef} className={styles.text} data-chapter={view.chapter}>
                <p>{[project.brief, project.approach, project.results][view.chapter]}</p>
                {view.chapter === 0 && (
                  <dl>
                    <dt>Role</dt>
                    <dd>{project.role}</dd>
                    <dt>Tools</dt>
                    <dd>{project.tools.join(", ")}</dd>
                  </dl>
                )}
                {view.chapter === 2 && (
                  <ul>
                    {project.highlights.map((highlight) => (
                      <li key={highlight}>
                        <Check />
                        {highlight}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </article>
          ) : (
            <article className={styles.card}>
              <div ref={summaryRef} className={styles.summary}>
                <h3>{project.name}</h3>
                <p className={styles.kind}>{project.kind}</p>
                <p className={styles.about}>{project.summary}</p>
                <button
                  type="button"
                  className={styles.open}
                  aria-label={`Open the case study: ${project.name}`}
                  onClick={() => read(view.project)}
                >
                  Open the case study
                  <ArrowRight className={styles.nudgeRight} />
                </button>
              </div>
            </article>
          )}
        </div>
      </section>
    </div>
  );
}

/** A case study that opens, changes or closes is brought fully on screen by the shortest way. O(1) */
function bringIntoView(section: HTMLElement | null, row: HTMLElement | null, open: boolean) {
  if (!section || !row) return;
  const screen = window.innerHeight;
  let distance: number;
  if (isPhone() && !open) {
    // Closed again: back to the heading, where the menu link lands too.
    distance = section.getBoundingClientRect().top - 24;
  } else if (isPhone()) {
    // From its picture down, or from the names when the screen is short.
    const picture = 448 * Math.min(1, (document.documentElement.clientWidth - 8) / 660);
    distance = row.getBoundingClientRect().top;
    if (screen - picture - 72 > 300) distance -= picture + 10;
  } else {
    const { top, bottom, height } = section.getBoundingClientRect();
    distance = top < 0 || height > screen ? top : Math.max(0, bottom - screen);
  }
  if (Math.abs(distance) > 1) window.scrollBy({ top: distance, behavior: scrollStyle() });
}
