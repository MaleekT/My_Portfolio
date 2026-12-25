import type { ProjectId } from "@/data/projects";
import { faces, ring, stripe, windows, type BlockKind, type Faces } from "./blocks";

/** 1 is the strongest colour of the theme, 4 the quietest. */
type Tone = 1 | 2 | 3 | 4;

/** [kind, left, bottom, width, height, tone, drawing on its face] */
type BlockSpec = [BlockKind, number, number, number, number, Tone, string?];

/** [left, top, right, bottom] inside the picture */
type Cut = [number, number, number, number];

interface Plan {
  before: BlockSpec[];
  after: BlockSpec[];
  /** where the website comes apart, so no headline or face is cut in half. Lowest blocks first */
  cuts: Cut[];
}

export interface Part {
  kind: "block" | "picture" | "whole";
  left: number;
  bottom: number;
  width: number;
  height: number;
  tone: Tone;
  art: string;
  faces: Faces | null;
}

/** The website stands in every building at the same place. */
export const PICTURE = { left: 560, top: 165, width: 480, height: 300 };
export const GROUND = 465;

const middle = (head: number, foot: number, a: number, b: number, c: number): Cut[] => [
  [0, foot, b, 300],
  [b, foot, 480, 300],
  [0, head, a, foot],
  [a, head, c, foot],
  [c, head, 480, foot],
  [0, 0, 480, head],
];

const awningStripes = [0, 2, 4, 6].map((i) => stripe(i * 73.5, 73.5, 46)).join("");
const domeLights = [170, 140, 110, 80, 50, 20]
  .map((degrees) => {
    const a = (degrees - 5) * 0.01745;
    return ring(
      Number((108 + 76 * Math.cos(a)).toFixed(1)),
      Number((-14 - 72 * Math.sin(a)).toFixed(1)),
      8,
    );
  })
  .join("");
const eye = ring(320, -34, 23) + ring(320, -34, 15, 23) + ring(320, -34, 6.5, 23);

/** Every website is the front of a building that suits the client. */
const PLANS: Record<ProjectId, Plan> = {
  "amal-global": {
    before: [
      ["box", 488, 465, 66, 236, 2, windows(66, 236, 2)],
      ["box", 500, 229, 42, 48, 3],
    ],
    after: [
      ["box", 574, 165, 70, 54, 3, windows(70, 54, 3)],
      ["box", 652, 165, 90, 108, 1, windows(90, 108, 3)],
      ["box", 750, 165, 64, 36, 2],
      ["box", 822, 165, 84, 78, 3, windows(84, 78, 3)],
      ["box", 914, 165, 52, 122, 2, windows(52, 122, 2)],
      ["box", 974, 165, 58, 48, 1, windows(58, 48, 2)],
      ["box", 1046, 465, 68, 374, 1, windows(68, 374, 2)],
      ["box", 1072, 91, 14, 34, 2],
    ],
    cuts: [
      [0, 208, 172, 300],
      [172, 208, 345, 300],
      [345, 208, 480, 300],
      [0, 27, 246, 208],
      [246, 27, 480, 208],
      [0, 0, 480, 27],
    ],
  },
  "gods-time": {
    before: [["box", 516, 465, 36, 300, 3]],
    after: [
      ["box", 1048, 465, 36, 300, 3],
      ["awning", 506, 165, 588, 46, 4, awningStripes],
      ["box", 728, 119, 144, 14, 2],
      ["disc", 764, 105, 72, 72, 1, `${ring(36, -36, 27)}M34.5 -36V-55h3v17.5h12v3h-15z`],
    ],
    cuts: middle(26, 212, 88, 233, 386),
  },
  split: {
    before: [
      ["box", 486, 465, 68, 230, 1, windows(68, 230, 2)],
      ["dome", 486, 235, 68, 34, 3],
    ],
    after: [
      ["box", 690, 165, 224, 16, 3],
      ["left", 740, 149, 52, 104, 1, "M52 -14A38 38 0 0 1 52 -90zM52 -22A30 30 0 0 1 52 -82z"],
      ["right", 812, 149, 52, 104, 1, "M0 -14A38 38 0 0 0 0 -90zM0 -22A30 30 0 0 0 0 -82z"],
      ["box", 1046, 465, 68, 230, 1, windows(68, 230, 2)],
      ["dome", 1046, 235, 68, 34, 3],
    ],
    cuts: [
      [0, 229, 200, 300],
      [200, 229, 285, 300],
      [285, 229, 480, 300],
      [0, 130, 225, 229],
      [0, 24, 225, 130],
      [225, 24, 480, 229],
      [0, 0, 480, 24],
    ],
  },
  pop: {
    before: [
      ["box", 494, 465, 56, 170, 3],
      ["disc", 490, 295, 64, 64, 1],
    ],
    after: [
      ["box", 636, 165, 328, 16, 2],
      ["dome", 692, 149, 216, 108, 1, domeLights],
      ["box", 1050, 465, 56, 170, 3],
      ["disc", 1046, 295, 64, 64, 1],
    ],
    cuts: [
      [0, 178, 250, 300],
      [250, 250, 480, 300],
      [0, 122, 250, 178],
      [0, 24, 250, 122],
      [250, 24, 480, 250],
      [0, 0, 480, 24],
    ],
  },
  "vantage-point": {
    before: [
      ["box", 486, 465, 32, 84, 4],
      ["box", 520, 465, 34, 168, 3],
    ],
    after: [
      ["box", 560, 165, 270, 18, 3],
      ["box", 602, 147, 118, 34, 2, windows(118, 34, 5)],
      ["box", 1050, 465, 56, 326, 1, windows(56, 326, 1)],
      ["box", 1030, 139, 96, 14, 3],
      ["box", 1046, 125, 64, 38, 2, "M10 -29h44v18h-44z"],
      ["roof", 1032, 87, 92, 44, 1],
    ],
    cuts: middle(25, 221, 104, 231, 368),
  },
  "hayes-valley": {
    before: [
      ["box", 517, 465, 10, 44, 2],
      ["disc", 490, 429, 64, 64, 1],
    ],
    after: [
      ["box", 934, 141, 40, 86, 2],
      [
        "roof",
        536,
        165,
        528,
        116,
        1,
        "M241 -44a21 21 0 0 1 21 -21v21zM266 -65a21 21 0 0 1 21 21h-21zM241 -40h21v21a21 21 0 0 1 -21 -21zM266 -40h21a21 21 0 0 1 -21 21z",
      ],
      ["box", 1079, 465, 10, 36, 2],
      ["disc", 1055, 435, 58, 58, 3],
    ],
    cuts: [
      [0, 245, 125, 300],
      [125, 245, 240, 300],
      [240, 245, 355, 300],
      [355, 245, 480, 300],
      [0, 24, 243, 245],
      [243, 152, 480, 245],
      [243, 24, 480, 152],
      [0, 0, 480, 24],
    ],
  },
  melon: {
    before: [
      ["box", 496, 465, 22, 300, 3],
      ["box", 530, 465, 22, 300, 3],
    ],
    after: [
      ["box", 1048, 465, 22, 300, 3],
      ["box", 1082, 465, 22, 300, 3],
      ["box", 486, 165, 628, 16, 2],
      ["roof", 480, 149, 640, 96, 1, eye],
    ],
    cuts: [
      [0, 224, 252, 300],
      [252, 224, 480, 300],
      [0, 129, 252, 224],
      [0, 30, 252, 129],
      [252, 30, 480, 224],
      [0, 0, 480, 30],
    ],
  },
};

const block = ([kind, left, bottom, width, height, tone, art = ""]: BlockSpec): Part => ({
  kind: "block",
  left,
  bottom,
  width,
  height,
  tone,
  art,
  faces: faces(kind, width, height),
});

const made = new Map<ProjectId, Part[]>();

/** The parts of one building, ground first, with its website cut into blocks of its own. Made once per project, O(parts). */
export function buildingOf(id: ProjectId): Part[] {
  const known = made.get(id);
  if (known) return known;
  const { before, after, cuts } = PLANS[id];
  const parts: Part[] = [
    ...before.map(block),
    ...cuts.map(([left, top, right, bottom]): Part => ({
      kind: "picture",
      left: PICTURE.left + left,
      bottom: PICTURE.top + bottom,
      width: right - left,
      height: bottom - top,
      tone: 3,
      art: "",
      faces: faces("box", right - left, bottom - top),
    })),
    // One uncut picture settles over the pieces at the end, so no joint shows at any zoom.
    {
      kind: "whole",
      left: PICTURE.left,
      bottom: GROUND,
      width: PICTURE.width,
      height: PICTURE.height,
      tone: 3,
      art: "",
      faces: null,
    },
    ...after.map(block),
  ];
  made.set(id, parts);
  return parts;
}
