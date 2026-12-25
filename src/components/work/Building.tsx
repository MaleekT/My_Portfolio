import type { CSSProperties, Ref } from "react";
import type { Project } from "@/data/projects";
import { buildingOf, GROUND, PICTURE, type Part } from "./buildings";
import styles from "./Building.module.css";

/** how far the building is taken apart: 0 in pieces, 1 loose, 2 built */
export type Built = 0 | 1 | 2;

const CENTRE_X = PICTURE.left + PICTURE.width / 2;

function moved(part: Part, i: number, built: Built): string {
  if (built === 2 || part.kind === "whole") return "translate(0px, 0px) rotate(0deg) scale(1)";
  if (built === 1) return `translate(0px, ${part.bottom <= PICTURE.top ? -6 : 0}px) rotate(0deg) scale(0.92)`;
  // Every piece leans its own way, the same way each time.
  const x = part.left + part.width / 2 - CENTRE_X;
  const y = part.bottom - part.height / 2 - GROUND;
  const dx = (-x * 0.08 + ((i * 7) % 5) - 2).toFixed(1);
  const dy = (-y * 0.06 + ((i * 5) % 7) - 3).toFixed(1);
  return `translate(${dx}px, ${dy}px) rotate(${((i * 37) % 13) - 6}deg) scale(0.74)`;
}

interface BuildingProps {
  ref: Ref<HTMLDivElement>;
  project: Project;
  built: Built;
  onClick?: () => void;
}

/** A project's website as the front of a building. O(parts), at most 20. */
export function Building({ ref, project, built, onClick }: BuildingProps) {
  const image = `url("${project.image.src}")`;
  return (
    <div
      ref={ref}
      role="img"
      aria-label={`${project.name} website, built from blocks`}
      className={styles.wall}
      data-open={onClick ? undefined : ""}
      onClick={onClick}
    >
      {buildingOf(project.id).map((part, i) => {
        const top = part.bottom - part.height;
        return (
          <div
            key={i}
            className={styles.part}
            style={{ left: part.left, top, width: part.width, height: part.height }}
          >
            <div
              className={styles.move}
              style={
                {
                  transform: moved(part, i, built),
                  "--wait": `${(i * 17) % 90}ms`,
                } as CSSProperties
              }
            >
              {part.faces && (
                <svg width="1" height="1" viewBox="0 0 1 1" className={styles[`tone${part.tone}`]}>
                  <path d={part.faces.top} className={styles.top} />
                  <path d={part.faces.side} className={styles.side} />
                  <path d={part.faces.front} className={styles.front} />
                  {part.art && <path d={part.art} className={styles.art} fillRule="evenodd" />}
                </svg>
              )}
              {part.kind === "picture" && (
                <div
                  className={styles.picture}
                  style={{
                    backgroundImage: image,
                    backgroundPosition: `${PICTURE.left - part.left}px ${PICTURE.top - top}px`,
                  }}
                />
              )}
              {part.kind === "whole" && (
                <div
                  className={styles.whole}
                  style={{ backgroundImage: image }}
                  data-shown={built === 2 || undefined}
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
