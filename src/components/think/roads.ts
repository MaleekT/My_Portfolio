type Point = readonly [number, number];
/** Where a curve starts, its two handles, and where it ends. */
export type Curve = readonly [Point, Point, Point, Point];

/** A thought on the page: its left edge, its top and its type size. */
export interface Spot {
  x: number;
  y: number;
  size: number;
}

/** A point on the line, and how far along it lies. */
type Mark = readonly [x: number, y: number, distance: number];

export interface Road {
  path: string;
  marks: Mark[];
  length: number;
}

const PIECES = 32;

const LAPTOP: Curve[] = [
  [
    [236, 150],
    [262, 40],
    [392, 12],
    [486, 84],
  ],
  [
    [750, 90],
    [908, 66],
    [912, 236],
    [676, 302],
  ],
  [
    [884, 322],
    [890, 256],
    [928, 204],
    [994, 204],
  ],
];

/** The laptop's drawing, smaller. The second thought keeps a readable size, so its ends follow its type. */
function tabletCurves(width: number, spots: Spot[]): Curve[] {
  const k = width / 1200;
  const { x, size } = spots[1];
  const bend = 110 * (1 - k);
  return [
    [
      [236 * k, 150 * k],
      [262 * k, 40 * k],
      [392 * k, 18 * k],
      [x - 16, 40 * k + 26 + 0.64 * size],
    ],
    [
      [x + 8.26 * size + 18, 40 * k + 26 + 0.9 * size],
      [908 * k + bend, 66 * k],
      [912 * k + bend, 236 * k],
      [676 * k, 302 * k],
    ],
    [
      [884 * k, 322 * k],
      [890 * k, 256 * k],
      [928 * k, 178 * k + 26],
      [1006 * k - 12, 178 * k + 26],
    ],
  ];
}

/** One thought under the other, and the line runs down through them. */
function phoneCurves(width: number, spots: Spot[]): Curve[] {
  const [, second, third, fourth] = spots;
  const middle = second.y + 26 + 0.62 * second.size;
  const right = Math.min(width + 4, second.x + 9.7 * second.size + 40);
  return [
    [
      [width * 0.62, second.y - 50],
      [right, second.y - 34],
      [right, middle],
      [second.x + 5.1 * second.size + 14, middle],
    ],
    [
      [second.x - 14, third.y - 62 - 1.9 * second.size],
      [second.x - 58, third.y - 62 - second.size],
      [-10, third.y - 62],
      [6, third.y - 12],
    ],
    [
      [width * 0.16, fourth.y - 50],
      [width * 0.12, fourth.y + 10],
      [fourth.x * 0.5, fourth.y + 44],
      [fourth.x - 14, fourth.y + 44],
    ],
  ];
}

/** Measures a curve once, so the light can run along it at an even speed. O(PIECES) */
function measure([a, b, c, d]: Curve): Road {
  const marks: Mark[] = [];
  let length = 0;
  for (let i = 0; i <= PIECES; i++) {
    const t = i / PIECES;
    const u = 1 - t;
    const at = (n: 0 | 1) =>
      u ** 3 * a[n] + 3 * u * u * t * b[n] + 3 * u * t * t * c[n] + t ** 3 * d[n];
    const [x, y] = [at(0), at(1)];
    if (i > 0) length += Math.hypot(x - marks[i - 1][0], y - marks[i - 1][1]);
    marks.push([x, y, length]);
  }
  const text = (point: Point) => point.map((value) => Number(value.toFixed(1))).join(",");
  return { path: `M${text(a)}C${text(b)} ${text(c)} ${text(d)}`, marks, length };
}

export const LAPTOP_ROADS = LAPTOP.map(measure);

export function roadsFor(layout: "tablet" | "phone", width: number, spots: Spot[]): Road[] {
  const curves = layout === "phone" ? phoneCurves(width, spots) : tabletCurves(width, spots);
  return curves.map(measure);
}

/** The point `distance` along a road. O(PIECES) */
export function along({ marks }: Road, distance: number): Point {
  let i = 1;
  while (i < PIECES && marks[i][2] < distance) i++;
  const [x0, y0, d0] = marks[i - 1];
  const [x1, y1, d1] = marks[i];
  const part = (distance - d0) / (d1 - d0 || 1);
  return [x0 + (x1 - x0) * part, y0 + (y1 - y0) * part];
}
