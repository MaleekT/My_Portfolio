/**
 * The kit every building is made from. A block is a front face with a top and a
 * side behind it. 0,0 is its bottom left corner, and depth runs 20 right, 16 up.
 */
const DEPTH_X = 20;
const DEPTH_Y = 16;
const DEPTH = `l${DEPTH_X} ${-DEPTH_Y}`;

export type BlockKind = "box" | "roof" | "dome" | "disc" | "left" | "right" | "awning";

export interface Faces {
  front: string;
  top: string;
  side: string;
}

type Point = [number, number];

const arc = (r: number, sweep: 0 | 1, x: number, y: number) =>
  `A${r} ${r} 0 0 ${sweep} ${x} ${y}`;

/** The band of depth behind a curved edge that runs from a to b. */
const band = (r: number, a: Point, b: Point) =>
  `M${a[0]} ${a[1]}${DEPTH}${arc(r, 1, b[0] + DEPTH_X, b[1] - DEPTH_Y)}L${b[0]} ${b[1]}${arc(r, 0, a[0], a[1])}z`;

const onCircle = (r: number, cx: number, cy: number, u: number, v: number): Point => [
  Number((cx + r * u).toFixed(1)),
  Number((cy + r * v).toFixed(1)),
];

export const ring = (x: number, y: number, r: number, ry = r) =>
  `M${x - r} ${y}a${r} ${ry} 0 1 1 ${2 * r} 0a${r} ${ry} 0 1 1 ${-2 * r} 0z`;

export const stripe = (x: number, w: number, h: number) =>
  `M${x} ${-h}h${w}V-14a${w / 2} 14 0 0 1 ${-w} 0z`;

/** Rows of lit windows, n to a row. */
export function windows(w: number, h: number, n: number): string {
  const gap = (w - n * 9) / (n + 1);
  let d = "";
  for (let y = -h + 13; y < -20; y += 23) {
    for (let x = 0; x < n; x++) d += `M${(gap + x * (9 + gap)).toFixed(1)} ${y}h9v12h-9z`;
  }
  return d;
}

/** O(1): every kind has a fixed number of edges. */
export function faces(kind: BlockKind, w: number, h: number): Faces {
  const r = w / 2;
  const flatTop = `M0 ${-h}${DEPTH}h${w}L${w} ${-h}z`;
  switch (kind) {
    case "roof":
      return {
        front: `M0 0L${r} ${-h}L${w} 0z`,
        top: "",
        side: `M${w} 0L${r} ${-h}${DEPTH}L${w + DEPTH_X} ${-DEPTH_Y}z`,
      };
    case "dome": {
      const turn = onCircle(r, r, 0, 0.707, -0.707);
      return {
        front: `M0 0${arc(r, 1, w, 0)}z`,
        top: band(r, onCircle(r, r, 0, -0.625, -0.781), turn),
        side: band(r, turn, [w, 0]),
      };
    }
    case "disc": {
      const turn = onCircle(r, r, -r, 0.707, -0.707);
      return {
        front: ring(r, -r, r),
        top: band(r, onCircle(r, r, -r, -0.625, -0.781), turn),
        side: band(r, turn, onCircle(r, r, -r, 0.625, 0.781)),
      };
    }
    case "left":
      return {
        front: `M${w} 0${arc(w, 1, w, -2 * w)}z`,
        top: band(w, onCircle(w, w, -w, -0.625, -0.781), [w, -2 * w]),
        side: `M${w} 0V${-2 * w}${DEPTH}V${-DEPTH_Y}z`,
      };
    case "right": {
      const turn = onCircle(w, 0, -w, 0.707, -0.707);
      return {
        front: `M0 0${arc(w, 0, 0, -2 * w)}z`,
        top: band(w, [0, -2 * w], turn),
        side: band(w, turn, onCircle(w, 0, -w, 0.625, 0.781)),
      };
    }
    case "awning":
      return {
        front: Array.from({ length: 8 }, (_, i) => stripe((i * w) / 8, w / 8, h)).join(""),
        top: flatTop,
        side: `M${w} -14V${-h}${DEPTH}V${-14 - DEPTH_Y}z`,
      };
    case "box":
      return {
        front: `M0 0V${-h}h${w}V0z`,
        top: flatTop,
        side: `M${w} 0V${-h}${DEPTH}V${-DEPTH_Y}z`,
      };
  }
}
