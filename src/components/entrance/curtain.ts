type Rgb = readonly [number, number, number];

interface Cloth {
  wall: Rgb;
  mid: Rgb;
  lit: Rgb;
  deep: Rgb;
  /** the start of an rgba() colour for the shade and the shadow */
  shade: string;
  strength: number;
}

const CLOTH: Record<"dark" | "light", Cloth> = {
  dark: {
    wall: [3, 35, 26],
    mid: [8, 74, 53],
    lit: [30, 128, 93],
    deep: [1, 19, 13],
    shade: "rgba(0,8,4,",
    strength: 0.55,
  },
  light: {
    wall: [250, 252, 245],
    mid: [214, 235, 213],
    lit: [243, 250, 238],
    deep: [142, 188, 158],
    shade: "rgba(16,74,50,",
    strength: 0.2,
  },
};

const ROWS = 14;
const MIDDLE = ROWS / 2;

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const mix = (a: Rgb, b: Rgb, amount: number): Rgb => [
  a[0] + (b[0] - a[0]) * amount,
  a[1] + (b[1] - a[1]) * amount,
  a[2] + (b[2] - a[2]) * amount,
];

/** Two halves of cloth, gathered to the sides. `time` runs from 0 to 1. O(strips x rows), about 350 x 15 at most. */
function drawCurtain(g: CanvasRenderingContext2D, w: number, h: number, time: number, cloth: Cloth) {
  const half = w / 2;
  const folds = Math.max(5, Math.round(half / 66));
  const edge: number[] = [];
  const pack: number[] = [];
  const soft: number[] = [];

  // The top is pulled first and the bottom trails behind it.
  for (let r = 0; r <= ROWS; r++) {
    const v = r / ROWS;
    const q = clamp((time - 0.15 * v ** 1.7) / 0.85);
    const eased = 1 - (1 - q * q * (3 - 2 * q)) ** 1.5;
    edge[r] = 1 - eased - 0.012 * Math.sin(v * 4 - time * 9) * Math.sin(Math.PI * eased);
    pack[r] = 0.25 + 0.05 * v;
    soft[r] = 0.08 * Math.min(1, eased * 6);
  }

  // Cloth stays where it hangs until the gathered part reaches it.
  const at = (u: number, r: number) => {
    const b = edge[r] - (1 - u) * pack[r];
    const d = u - b;
    return 0.5 * (u + b - Math.sqrt(d * d + soft[r] * soft[r]));
  };

  // Steps about 4px wide: a hanging fold gets more of them than a gathered one.
  const cuts = [0];
  for (let i = 0; i < folds; i++) {
    const wide = (at((i + 1) / folds, MIDDLE) - at(i / folds, MIDDLE)) * half;
    const steps = Math.max(7, Math.min(18, Math.round(wide / 4)));
    for (let k = 1; k <= steps; k++) cuts.push((i + k / steps) / folds);
  }
  const strips = cuts.length - 1;
  const x = cuts.map((u) => Array.from({ length: ROWS + 1 }, (_, r) => at(u, r) * half));
  const ripple = 0.2 * Math.min(1, time * 9);

  g.clearRect(0, 0, w, h);
  for (const right of [false, true]) {
    const place = (px: number) => (right ? w - px : px);
    for (let i = 0; i < strips; i++) {
      const spread = (x[i + 1][MIDDLE] - x[i][MIDDLE]) / (half * (cuts[i + 1] - cuts[i]));
      const depth = Math.min(1, ripple + clamp((1 - spread) / (1 - pack[MIDDLE])));
      const mid = (cuts[i] + cuts[i + 1]) / 2;
      const turn = mid * folds * 2 * Math.PI;
      const hem = mid > 1 - 0.24 / folds;
      const facing = hem ? 0.55 : 0.8 * Math.cos(turn) + (right ? -0.45 : 0.45) * Math.sin(turn);
      const base = mix(cloth.wall, cloth.mid, Math.min(1, depth * 1.2));
      const colour =
        facing > 0
          ? mix(base, cloth.lit, Math.min(1, facing) * depth * 0.8)
          : mix(base, cloth.deep, Math.min(1, -facing) * depth);
      const overlap = i === strips - 1 ? 0 : 1.2;

      g.fillStyle = `rgb(${colour.map(Math.round).join(",")})`;
      g.beginPath();
      g.moveTo(place(x[i][0]), 0);
      for (let r = 1; r <= ROWS; r++) g.lineTo(place(x[i][r]), (h * r) / ROWS);
      for (let r = ROWS; r >= 0; r--) g.lineTo(place(x[i + 1][r] + overlap), (h * r) / ROWS);
      g.fill();
    }
  }
  if (time <= 0) return;

  // A little darker near the rail and the floor.
  const much = Math.min(1, time * 5) * cloth.strength;
  const shade = g.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, `${cloth.shade}${0.7 * much})`);
  shade.addColorStop(0.24, `${cloth.shade}0)`);
  shade.addColorStop(0.62, `${cloth.shade}0)`);
  shade.addColorStop(1, `${cloth.shade}${much})`);
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = shade;
  g.fillRect(0, 0, w, h);

  // The shadow it throws on the page: many thin steps, so it reads as one soft shadow.
  g.globalCompositeOperation = "destination-over";
  const dim = cloth.strength * 0.06 * Math.min(1, time * 6, Math.max(0, edge[MIDDLE] * 5));
  g.fillStyle = `${cloth.shade}${dim.toFixed(4)})`;
  for (const right of [false, true]) {
    const side = right ? w : 0;
    for (let i = 1; i <= 24; i++) {
      const far = i * (0.8 + i * 0.075);
      g.beginPath();
      g.moveTo(side, 0);
      for (let r = 0; r <= ROWS; r++) {
        const reach = x[strips][r] + far;
        g.lineTo(right ? w - reach : reach, (h * r) / ROWS);
      }
      g.lineTo(side, h);
      g.fill();
    }
  }
  g.globalCompositeOperation = "source-over";
}

interface CurtainOptions {
  width: number;
  height: number;
  light: boolean;
  duration: number;
}

/** Opens the curtain on a canvas over the page. Answers null when it cannot play, or a way to stop it early. */
export function openCurtain(
  canvas: HTMLCanvasElement,
  { width, height, light, duration }: CurtainOptions,
): (() => void) | null {
  const g = canvas.getContext("2d");
  if (!g || !width || !height || document.hidden) return null;

  // At most twice the sharpness and five million pixels, so a large screen stays smooth.
  const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5e6 / (width * height)));
  const cloth = CLOTH[light ? "light" : "dark"];
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.style.display = "block";
  g.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  drawCurtain(g, width, height, 0, cloth);

  let request = 0;
  let start = 0;
  const stop = () => {
    cancelAnimationFrame(request);
    canvas.style.display = "none";
    canvas.width = 1;
    canvas.height = 1;
  };
  const step = (now: number) => {
    start ||= now;
    const time = (now - start) / duration;
    if (time >= 1) {
      stop();
      return;
    }
    drawCurtain(g, width, height, time, cloth);
    request = requestAnimationFrame(step);
  };
  request = requestAnimationFrame(step);
  return stop;
}
