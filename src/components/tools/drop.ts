import type { Fit } from "@/hooks/use-fit";
import { EASE_OUT, prefersStill } from "@/lib/motion";

export interface DropParts {
  say: HTMLElement;
  ball: HTMLElement;
  shade: HTMLElement;
  machine: HTMLElement;
}

/** The size of the machine on a small screen. The stylesheet draws it at the same scale. */
const machineScale = ({ phone, height, room }: Fit) =>
  phone ? (height < 700 ? 0.36 : 0.44) : Math.min(0.92, 0.7 + (room - 680) / 1300);

/** How far the ball rolls from the machine's tray to its place beside the words. */
function rollFrom(fit: Fit | null, words: number): number {
  if (!fit) return 966 - words;
  const scale = machineScale(fit);
  return fit.phone ? (162 * scale - 150) / 0.6 : (fit.room - 140 * scale - words - 34) / 0.84;
}

/** The machine shakes, a ball drops into the tray and rolls to the words. Answers a way to stop it. O(1) */
export function dropBall({ say, ball, shade, machine }: DropParts, fit: Fit | null): () => void {
  if (prefersStill()) return () => {};

  const x = rollFrom(fit, say.offsetWidth);
  const side = x < 0 ? -1 : 1;
  const landed = x - (fit ? 26 : 70) * side;
  const at = (left: number, top: number) => `translate(${left}px, ${top}px)`;
  const roll = "cubic-bezier(0.3, 0.75, 0.35, 1)";
  const duration = 900;

  const moves = [
    ball.animate(
      [
        { transform: at(x, -48), opacity: 0, easing: "linear" },
        {
          transform: at(x, -47),
          opacity: 1,
          offset: 0.06,
          easing: "cubic-bezier(0.55, 0.06, 0.68, 0.19)",
        },
        {
          transform: at(x - 6 * side, -46),
          opacity: 1,
          offset: 0.16,
          easing: "cubic-bezier(0.45, 0.05, 0.75, 0.5)",
        },
        { transform: at(landed, 0), opacity: 1, offset: 0.3, easing: roll },
        { transform: at(0, 0), opacity: 1 },
      ],
      { duration },
    ),
    shade.animate(
      [
        { transform: at(x, 0), opacity: 0, easing: "linear" },
        {
          transform: at(x - (fit ? 12 : 40) * side, 0),
          opacity: 0,
          offset: 0.24,
          easing: "linear",
        },
        { transform: at(landed, 0), opacity: 1, offset: 0.3, easing: roll },
        { transform: at(0, 0), opacity: 1 },
      ],
      { duration },
    ),
    machine.animate(
      [
        { transform: "none" },
        { transform: "rotate(0.35deg)" },
        { transform: "rotate(-0.25deg)" },
        { transform: "none" },
      ],
      { duration: 260, easing: "ease-out" },
    ),
    say.animate(
      [
        { opacity: 0, transform: "translateY(6px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 240, easing: EASE_OUT },
    ),
  ];
  return () => moves.forEach((move) => move.cancel());
}
