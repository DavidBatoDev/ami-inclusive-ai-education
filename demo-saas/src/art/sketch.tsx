/**
 * Drawing kit for the hand-inked illustrations on the home page.
 *
 * Every shape is drawn three times: a white knockout, a flat colour fill nudged a couple of pixels
 * off-register, and a round-capped black outline on top. Together with the wobble filter in
 * <ArtFrame> this gives the marker-and-print look of a sketchbook drawing.
 * All components draw in local coordinates; place them with <At>.
 */

import { useId, type ReactNode } from "react";

export const INK = "#1d1d1f";
export const PAPER = "#ffffff";

export const COLORS = {
  red: "#ff4f4f",
  darkRed: "#c9252c",
  pink: "#ff7eb6",
  magenta: "#e3008c",
  orange: "#ff8c2b",
  yellow: "#ffd43a",
  gold: "#f5b51f",
  lime: "#9be15d",
  green: "#25c26e",
  darkGreen: "#178a4b",
  teal: "#18c4b4",
  cyan: "#35c8ff",
  sky: "#a9e6ff",
  blue: "#3d6bff",
  indigo: "#3454d1",
  purple: "#8c4dff",
  violet: "#6633cc",
  brown: "#9c5f31",
  tan: "#e3a764",
  sand: "#f3d9b1",
  grey: "#c7ccd1",
  silver: "#dfe4ea",
  steel: "#8d98a5",
  charcoal: "#3b3b40",
} as const;

export type Pt = readonly [number, number];

const n = (v: number): string => String(Math.round(v * 10) / 10);

/* ------------------------------------------------------------------ */
/* path builders                                                       */
/* ------------------------------------------------------------------ */

export function rr(x: number, y: number, w: number, h: number, r = 0): string {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  if (k === 0) return `M${n(x)} ${n(y)}H${n(x + w)}V${n(y + h)}H${n(x)}Z`;
  const a = `A${n(k)} ${n(k)} 0 0 1`;
  return (
    `M${n(x + k)} ${n(y)}H${n(x + w - k)}${a} ${n(x + w)} ${n(y + k)}V${n(y + h - k)}` +
    `${a} ${n(x + w - k)} ${n(y + h)}H${n(x + k)}${a} ${n(x)} ${n(y + h - k)}V${n(y + k)}${a} ${n(x + k)} ${n(y)}Z`
  );
}

export function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  return `M${n(cx - rx)} ${n(cy)}A${n(rx)} ${n(ry)} 0 1 0 ${n(cx + rx)} ${n(cy)}A${n(rx)} ${n(ry)} 0 1 0 ${n(cx - rx)} ${n(cy)}Z`;
}

export function circle(cx: number, cy: number, r: number): string {
  return ellipse(cx, cy, r, r);
}

export function poly(pts: readonly Pt[], close = true): string {
  return pts.map(([x, y], i) => `${i ? "L" : "M"}${n(x)} ${n(y)}`).join("") + (close ? "Z" : "");
}

/** Smooth Catmull-Rom curve through the points (closed by default: organic blobs). */
export function curve(pts: readonly Pt[], close = true): string {
  const count = pts.length;
  if (count < 3) return poly(pts, close);
  const at = (i: number): Pt => (close ? pts[(i + count) % count] : pts[Math.max(0, Math.min(count - 1, i))]);
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
  const segments = close ? count : count - 1;
  for (let i = 0; i < segments; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C${n(c1x)} ${n(c1y)} ${n(c2x)} ${n(c2y)} ${n(p2[0])} ${n(p2[1])}`;
  }
  return close ? d + "Z" : d;
}

/** Heart centred on (cx, cy), `w` wide. */
export function heartPath(cx: number, cy: number, w: number): string {
  const s = w;
  const p = (x: number, y: number) => `${n(cx + x * s)} ${n(cy + y * s)}`;
  return (
    `M${p(0, 0.4)}C${p(-0.2, 0.25)} ${p(-0.5, 0.06)} ${p(-0.5, -0.15)}` +
    `C${p(-0.5, -0.38)} ${p(-0.24, -0.49)} ${p(0, -0.27)}` +
    `C${p(0.24, -0.49)} ${p(0.5, -0.38)} ${p(0.5, -0.15)}` +
    `C${p(0.5, 0.06)} ${p(0.2, 0.25)} ${p(0, 0.4)}Z`
  );
}

/** Pointed star (n points). */
export function starPath(cx: number, cy: number, outer: number, inner: number, points = 5, rotation = -90): string {
  const pts: Pt[] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = ((rotation + (i * 180) / points) * Math.PI) / 180;
    const r = i % 2 === 0 ? outer : inner;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return poly(pts);
}

/** Four-point twinkle with concave sides. */
export function sparklePath(cx: number, cy: number, r: number): string {
  const k = r * 0.22;
  return (
    `M${n(cx)} ${n(cy - r)}Q${n(cx + k)} ${n(cy - k)} ${n(cx + r)} ${n(cy)}` +
    `Q${n(cx + k)} ${n(cy + k)} ${n(cx)} ${n(cy + r)}Q${n(cx - k)} ${n(cy + k)} ${n(cx - r)} ${n(cy)}` +
    `Q${n(cx - k)} ${n(cy - k)} ${n(cx)} ${n(cy - r)}Z`
  );
}

/** Arc from angle a0 to a1 (degrees, 0 = right, clockwise). */
export function arcPath(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const rad = (a: number) => (a * Math.PI) / 180;
  const x0 = cx + Math.cos(rad(a0)) * r;
  const y0 = cy + Math.sin(rad(a0)) * r;
  const x1 = cx + Math.cos(rad(a1)) * r;
  const y1 = cy + Math.sin(rad(a1)) * r;
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  const sweep = a1 > a0 ? 1 : 0;
  return `M${n(x0)} ${n(y0)}A${n(r)} ${n(r)} 0 ${large} ${sweep} ${n(x1)} ${n(y1)}`;
}

/* ------------------------------------------------------------------ */
/* inking                                                              */
/* ------------------------------------------------------------------ */

export interface InkProps {
  d: string;
  /** Flat colour, printed slightly off-register. */
  fill?: string;
  /** Outline width (default 3). */
  sw?: number;
  /** Off-register distance of the colour (default 2). */
  shift?: number;
  /** Paint the shape white first so it hides what is behind (default true). */
  knock?: boolean;
  /** Colour of the knockout (default white). */
  base?: string;
  dash?: string;
  stroke?: string;
}

export function Ink({ d, fill, sw = 3, shift = 2, knock = true, base = PAPER, dash, stroke = INK }: InkProps) {
  return (
    <g>
      {knock && <path d={d} fill={base} />}
      {fill && <path d={d} fill={fill} transform={shift ? `translate(${shift} ${shift * 0.8})` : undefined} />}
      <path
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dash}
      />
    </g>
  );
}

export interface StrokeProps {
  d: string;
  sw?: number;
  color?: string;
  dash?: string;
  opacity?: number;
}

/** An outline only (lines, hatching, motion marks). */
export function Stroke({ d, sw = 3, color = INK, dash, opacity }: StrokeProps) {
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={dash}
      opacity={opacity}
    />
  );
}

/** A flat fill without outline (dots, glows, shadows). */
export function Fill({ d, fill = INK, opacity }: { d: string; fill?: string; opacity?: number }) {
  return <path d={d} fill={fill} opacity={opacity} />;
}

/** A cable or thick band: an inked edge around a coloured core. */
export function Cable({ d, color, w = 6, dash }: { d: string; color: string; w?: number; dash?: string }) {
  return (
    <g>
      <path d={d} fill="none" stroke={INK} strokeWidth={w + 3.4} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash} />
    </g>
  );
}

/** Handwritten lettering. */
export function Label({
  x,
  y,
  size = 20,
  color = INK,
  rot = 0,
  anchor = "middle",
  weight = 700,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
  rot?: number;
  anchor?: "start" | "middle" | "end";
  weight?: number;
  children: ReactNode;
}) {
  return (
    <text
      x={x}
      y={y}
      fill={color}
      fontSize={size}
      fontWeight={weight}
      textAnchor={anchor}
      transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}
      fontFamily="'Segoe Print', 'Bradley Hand', 'Chalkboard SE', 'Comic Sans MS', 'Marker Felt', cursive"
    >
      {children}
    </text>
  );
}

/** Positions its children: translate, then rotate (degrees), then scale. */
export function At({
  x = 0,
  y = 0,
  r = 0,
  s = 1,
  flip = false,
  children,
}: {
  x?: number;
  y?: number;
  r?: number;
  s?: number;
  flip?: boolean;
  children: ReactNode;
}) {
  const parts = [`translate(${n(x)} ${n(y)})`];
  if (r) parts.push(`rotate(${n(r)})`);
  if (s !== 1 || flip) parts.push(`scale(${flip ? -s : s} ${s})`);
  return <g transform={parts.join(" ")}>{children}</g>;
}

/* ------------------------------------------------------------------ */
/* LED patterns                                                        */
/* ------------------------------------------------------------------ */

const P = (...rows: string[]) => rows.join("");

/** 5x5 LED patterns used by the illustrations ('#' on, '.' off). */
export const LEDS = {
  heart: P(".#.#.", "#####", "#####", ".###.", "..#.."),
  smallHeart: P(".....", ".#.#.", ".###.", "..#..", "....."),
  happy: P(".....", ".#.#.", ".....", "#...#", ".###."),
  sad: P(".....", ".#.#.", ".....", ".###.", "#...#"),
  asleep: P(".....", "##.##", ".....", ".###.", "....."),
  surprised: P(".#.#.", ".....", "..#..", ".#.#.", "..#.."),
  ghost: P(".###.", "#.#.#", "#####", "#####", "#.#.#"),
  yes: P(".....", "....#", "...#.", "#.#..", ".#..."),
  no: P("#...#", ".#.#.", "..#..", ".#.#.", "#...#"),
  diamond: P("..#..", ".#.#.", "#...#", ".#.#.", "..#.."),
  target: P("..#..", ".###.", "##.##", ".###.", "..#.."),
  dot: P(".....", ".....", "..#..", ".....", "....."),
  dash: P(".....", ".....", "#####", ".....", "....."),
  full: "#".repeat(25),
  bars: P(".....", "....#", "...##", "..###", ".####"),
  barGraph: P(".....", ".....", "#####", "#####", "#####"),
  meter: P(".....", "..#..", ".###.", "#####", "#####"),
  letterH: P("#...#", "#...#", "#####", "#...#", "#...#"),
  letterN: P("#...#", "##..#", "#.#.#", "#..##", "#...#"),
  digit3: P("####.", "....#", ".###.", "....#", "####."),
  die5: P("#...#", ".....", "..#..", ".....", "#...#"),
  die3: P("#....", ".....", "..#..", ".....", "....#"),
  hamster: P(".....", ".#.#.", ".....", "..#..", ".#.#."),
  dollar: P(".####", "#.#..", ".###.", "..#.#", "####."),
  clock: P(".###.", "#.#.#", "#.###", "#...#", ".###."),
  chessboard: P(".#.#.", "#.#.#", ".#.#.", "#.#.#", ".#.#."),
  arrowUp: P("..#..", ".###.", "#.#.#", "..#..", "..#.."),
  arrowRight: P("..#..", "...#.", "#####", "...#.", "..#.."),
  music: P("..#..", "..##.", "..#.#", "###..", "###.."),
  catFace: P("#...#", "#####", "#.#.#", "#####", ".###."),
  plus: P(".....", "..#..", ".###.", "..#..", "....."),
  drop: P("..#..", ".###.", ".###.", "#####", ".###."),
  wave: P(".....", "#...#", ".#.#.", "..#..", "....."),
  sun: P("#.#.#", ".###.", "#####", ".###.", "#.#.#"),
  one: P("..#..", ".##..", "..#..", "..#..", ".###."),
} as const;

export type LedPatternName = keyof typeof LEDS;

/* ------------------------------------------------------------------ */
/* the micro:bit board                                                 */
/* ------------------------------------------------------------------ */

export interface BoardProps {
  /** Width; the board is 0.8 x w tall. Drawn with its top-left at (0, 0). */
  w: number;
  leds?: string;
  led?: string;
  accent?: string;
  /** Override the outline width. */
  sw?: number;
  buttons?: boolean;
  connector?: boolean;
  /** Shift of the colour fills (default scales with the board). */
  shift?: number;
}

/** A hand-drawn micro:bit: corner triangles, buttons A/B, the 5x5 LED grid and the gold edge connector. */
export function Board({ w, leds = "", led = COLORS.red, accent = COLORS.cyan, sw, buttons = true, connector = true, shift }: BoardProps) {
  const h = w * 0.8;
  const s = sw ?? Math.max(1.6, Math.min(3.4, w / 42));
  const ls = Math.max(1, s * 0.55);
  const off = shift ?? Math.max(1, w / 70);
  const corner = w * 0.07;
  const lw = w * 0.034;
  const lh = w * 0.062;
  const cells: ReactNode[] = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const on = leds.charAt(r * 5 + c) === "#";
      const cx = w * (0.5 + (c - 2) * 0.085);
      const cy = h * (0.21 + r * 0.115);
      const d = rr(cx - lw / 2, cy - lh / 2, lw, lh, lw * 0.35);
      cells.push(
        on ? (
          <g key={`${r}-${c}`}>
            <Fill d={circle(cx, cy, lh * 0.95)} fill={led} opacity={0.22} />
            <Ink d={d} fill={led} sw={ls} shift={0} />
          </g>
        ) : (
          <Stroke key={`${r}-${c}`} d={d} sw={ls * 0.85} opacity={0.38} />
        ),
      );
    }
  }
  const pads = [0.1, 0.3, 0.5, 0.7, 0.9];
  return (
    <g>
      <Ink d={rr(0, 0, w, h, corner)} sw={s} />
      <Ink d={poly([[0, w * 0.26], [0, corner], [corner, 0], [w * 0.26, 0]])} fill={accent} sw={ls} shift={off} knock={false} />
      <Ink d={poly([[w * 0.29, 0], [w * 0.36, 0], [w * 0.29, w * 0.07]])} fill={accent} sw={ls} shift={0} knock={false} />
      <Ink d={poly([[w * 0.39, 0], [w * 0.46, 0], [w * 0.39, w * 0.07]])} fill={accent} sw={ls} shift={0} knock={false} />
      {buttons && (
        <>
          <Ink d={rr(w * 0.05, h * 0.36, w * 0.13, w * 0.13, w * 0.015)} fill={COLORS.grey} sw={ls} shift={off * 0.6} />
          <Fill d={circle(w * 0.115, h * 0.36 + w * 0.065, w * 0.04)} />
          <Ink d={rr(w * 0.82, h * 0.36, w * 0.13, w * 0.13, w * 0.015)} fill={COLORS.grey} sw={ls} shift={off * 0.6} />
          <Fill d={circle(w * 0.885, h * 0.36 + w * 0.065, w * 0.04)} />
        </>
      )}
      {cells}
      {connector && (
        <>
          <Ink d={rr(w * 0.025, h * 0.8, w * 0.95, h * 0.17, w * 0.02)} fill={COLORS.gold} sw={ls} shift={off * 0.6} knock={false} />
          {pads.map((p, i) => (
            <g key={p}>
              <Ink d={circle(w * p, h * 0.885, w * 0.04)} sw={ls} />
              {i < pads.length - 1 && (
                <Stroke
                  d={[0.05, 0.1, 0.15]
                    .map((t) => `M${n(w * (p + t))} ${n(h * 0.84)}V${n(h * 0.93)}`)
                    .join("")}
                  sw={ls * 0.7}
                />
              )}
            </g>
          ))}
        </>
      )}
    </g>
  );
}

/** A free-standing LED matrix (big squares), e.g. for Karel. */
export function LedMatrix({ cell, leds, on = COLORS.red, gap = 0.22 }: { cell: number; leds: string; on?: string; gap?: number }) {
  const size = cell * (1 - gap);
  const items: ReactNode[] = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const lit = leds.charAt(r * 5 + c) === "#";
      items.push(
        <Ink
          key={`${r}-${c}`}
          d={rr(c * cell, r * cell, size, size, size * 0.2)}
          fill={lit ? on : undefined}
          sw={Math.max(1.4, cell / 12)}
          shift={lit ? 1.5 : 0}
        />,
      );
    }
  }
  return <g>{items}</g>;
}

/* ------------------------------------------------------------------ */
/* small motifs                                                        */
/* ------------------------------------------------------------------ */

/** Radiating dashes around (cx, cy) at the given angles (degrees, 0 = right, clockwise). */
export function Burst({
  cx,
  cy,
  r1,
  r2,
  angles,
  sw = 3,
  color = INK,
}: {
  cx: number;
  cy: number;
  r1: number;
  r2: number;
  angles: readonly number[];
  sw?: number;
  color?: string;
}) {
  const d = angles
    .map((a) => {
      const t = (a * Math.PI) / 180;
      return `M${n(cx + Math.cos(t) * r1)} ${n(cy + Math.sin(t) * r1)}L${n(cx + Math.cos(t) * r2)} ${n(cy + Math.sin(t) * r2)}`;
    })
    .join("");
  return <Stroke d={d} sw={sw} color={color} />;
}

/** Evenly spaced angles from a to b (inclusive). */
export function spread(a: number, b: number, count: number): number[] {
  if (count <= 1) return [a];
  return Array.from({ length: count }, (_, i) => a + ((b - a) * i) / (count - 1));
}

/** Concentric radio arcs facing `dir` degrees. */
export function Waves({
  cx,
  cy,
  r = 10,
  count = 3,
  gap = 9,
  dir = 0,
  open = 70,
  sw = 3,
  color = INK,
}: {
  cx: number;
  cy: number;
  r?: number;
  count?: number;
  gap?: number;
  dir?: number;
  open?: number;
  sw?: number;
  color?: string;
}) {
  const d = Array.from({ length: count }, (_, i) => arcPath(cx, cy, r + i * gap, dir - open / 2, dir + open / 2)).join("");
  return <Stroke d={d} sw={sw} color={color} />;
}

export function Heart({ cx, cy, w, fill = COLORS.red, sw = 3, dots = false }: { cx: number; cy: number; w: number; fill?: string; sw?: number; dots?: boolean }) {
  const seeds: Pt[] = [
    [-0.3, -0.2], [-0.12, -0.12], [0.12, -0.12], [0.3, -0.2], [-0.36, 0], [-0.19, 0.04], [0, 0.02],
    [0.19, 0.04], [0.36, 0], [-0.22, 0.17], [-0.06, 0.19], [0.1, 0.19], [0.24, 0.15], [-0.08, 0.31], [0.08, 0.31],
  ];
  return (
    <g>
      <Ink d={heartPath(cx, cy, w)} fill={fill} sw={sw} shift={w / 40} />
      {dots &&
        seeds.map(([x, y]) => (
          <Fill key={`${x},${y}`} d={ellipse(cx + x * w, cy + y * w, w * 0.025, w * 0.035)} fill={INK} />
        ))}
    </g>
  );
}

/** A die drawn around its top-left corner, `s` wide. */
export function Die({ s, face, fill = PAPER, pip = INK, sw = 3 }: { s: number; face: 1 | 2 | 3 | 4 | 5 | 6; fill?: string; pip?: string; sw?: number }) {
  const spots: Record<number, Pt[]> = {
    1: [[0.5, 0.5]],
    2: [[0.27, 0.27], [0.73, 0.73]],
    3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]],
    4: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]],
    5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]],
    6: [[0.27, 0.22], [0.73, 0.22], [0.27, 0.5], [0.73, 0.5], [0.27, 0.78], [0.73, 0.78]],
  };
  const depth = s * 0.16;
  return (
    <g>
      <Ink d={poly([[0, 0], [depth, -depth], [s + depth, -depth], [s + depth, s - depth], [s, s], [s, 0]])} fill={COLORS.grey} sw={sw} shift={0} />
      <Stroke d={`M${n(s)} 0L${n(s + depth)} ${n(-depth)}`} sw={sw * 0.8} />
      <Ink d={rr(0, 0, s, s, s * 0.14)} fill={fill} sw={sw} shift={0} />
      {spots[face].map(([x, y]) => (
        <Fill key={`${x},${y}`} d={circle(x * s, y * s, s * 0.085)} fill={pip} />
      ))}
    </g>
  );
}

/** A music note (quaver) with its head at (0, 0). */
export function Note({ fill = INK, double = false, sw = 3 }: { fill?: string; double?: boolean; sw?: number }) {
  return (
    <g>
      <Ink d={ellipse(-6, 0, 8, 6)} fill={fill} sw={sw} shift={0} />
      <Stroke d="M1.6 -1V-34" sw={sw} />
      {double ? (
        <>
          <Ink d={ellipse(22, -6, 8, 6)} fill={fill} sw={sw} shift={0} />
          <Stroke d="M29.6 -7V-40" sw={sw} />
          <Ink d={poly([[1.6, -34], [29.6, -40], [29.6, -33], [1.6, -27]])} fill={INK} sw={sw} shift={0} />
        </>
      ) : (
        <Stroke d="M1.6 -34C8 -28 16 -26 14 -14" sw={sw} />
      )}
    </g>
  );
}

export function Sparkle({ cx, cy, r, fill = COLORS.yellow, sw = 2.4 }: { cx: number; cy: number; r: number; fill?: string; sw?: number }) {
  return <Ink d={sparklePath(cx, cy, r)} fill={fill} sw={sw} shift={r / 8} />;
}

/** Speech bubble; the tail sits under the bubble at the given side. */
export function Bubble({ w, h, tail = "left", fill = PAPER, sw = 3 }: { w: number; h: number; tail?: "left" | "right" | "none"; fill?: string; sw?: number }) {
  const r = Math.min(h / 2, 14);
  let d = rr(0, 0, w, h, r);
  if (tail !== "none") {
    const x = tail === "left" ? w * 0.22 : w * 0.78;
    const dx = tail === "left" ? -10 : 10;
    d =
      `M${n(r)} 0H${n(w - r)}A${n(r)} ${n(r)} 0 0 1 ${n(w)} ${n(r)}V${n(h - r)}A${n(r)} ${n(r)} 0 0 1 ${n(w - r)} ${n(h)}` +
      (tail === "right"
        ? `H${n(x + 7)}L${n(x + dx)} ${n(h + 14)}L${n(x - 6)} ${n(h)}`
        : `H${n(x + 6)}L${n(x + dx)} ${n(h + 14)}L${n(x - 7)} ${n(h)}`) +
      `H${n(r)}A${n(r)} ${n(r)} 0 0 1 0 ${n(h - r)}V${n(r)}A${n(r)} ${n(r)} 0 0 1 ${n(r)} 0Z`;
  }
  return <Ink d={d} fill={fill === PAPER ? undefined : fill} sw={sw} shift={1.5} />;
}

/** Round face with a mood; centred on (0, 0). */
export function Face({ r, mood, fill = COLORS.yellow, sw = 3 }: { r: number; mood: "happy" | "sad" | "meh" | "surprised" | "worried" | "asleep"; fill?: string; sw?: number }) {
  const eyeY = -r * 0.18;
  const eyeX = r * 0.34;
  const mouth: Record<typeof mood, string> = {
    happy: `M${n(-r * 0.42)} ${n(r * 0.2)}Q0 ${n(r * 0.72)} ${n(r * 0.42)} ${n(r * 0.2)}`,
    sad: `M${n(-r * 0.38)} ${n(r * 0.5)}Q0 ${n(r * 0.1)} ${n(r * 0.38)} ${n(r * 0.5)}`,
    meh: `M${n(-r * 0.34)} ${n(r * 0.38)}L${n(r * 0.34)} ${n(r * 0.32)}`,
    surprised: ellipse(0, r * 0.38, r * 0.14, r * 0.18),
    worried: `M${n(-r * 0.4)} ${n(r * 0.42)}Q${n(-r * 0.2)} ${n(r * 0.25)} 0 ${n(r * 0.42)}Q${n(r * 0.2)} ${n(r * 0.58)} ${n(r * 0.4)} ${n(r * 0.42)}`,
    asleep: `M${n(-r * 0.25)} ${n(r * 0.4)}Q0 ${n(r * 0.52)} ${n(r * 0.25)} ${n(r * 0.4)}`,
  };
  const closed = mood === "asleep";
  return (
    <g>
      <Ink d={circle(0, 0, r)} fill={fill} sw={sw} shift={r / 14} />
      {closed ? (
        <Stroke
          d={`M${n(-eyeX - r * 0.13)} ${n(eyeY)}Q${n(-eyeX)} ${n(eyeY + r * 0.12)} ${n(-eyeX + r * 0.13)} ${n(eyeY)}M${n(eyeX - r * 0.13)} ${n(eyeY)}Q${n(eyeX)} ${n(eyeY + r * 0.12)} ${n(eyeX + r * 0.13)} ${n(eyeY)}`}
          sw={sw * 0.9}
        />
      ) : (
        <>
          <Fill d={ellipse(-eyeX, eyeY, r * 0.09, r * 0.13)} />
          <Fill d={ellipse(eyeX, eyeY, r * 0.09, r * 0.13)} />
        </>
      )}
      <Stroke d={mouth[mood]} sw={sw * 0.9} />
    </g>
  );
}

/** A kid's head, centred on (0, 0). */
export function Kid({ r, hair, skin = PAPER, sw = 3 }: { r: number; hair: string; skin?: string; sw?: number }) {
  const hairPath = curve([
    [-r * 1.08, r * 0.15],
    [-r * 1.05, -r * 0.6],
    [-r * 0.45, -r * 1.1],
    [r * 0.35, -r * 1.12],
    [r * 1.02, -r * 0.65],
    [r * 1.1, r * 0.1],
    [r * 0.7, -r * 0.35],
    [0, -r * 0.48],
    [-r * 0.7, -r * 0.3],
  ]);
  return (
    <g>
      <Ink d={ellipse(0, r * 0.05, r * 0.92, r)} fill={skin === PAPER ? undefined : skin} sw={sw} />
      <Ink d={hairPath} fill={hair} sw={sw} shift={r / 12} />
      <Fill d={ellipse(-r * 0.33, r * 0.08, r * 0.08, r * 0.11)} />
      <Fill d={ellipse(r * 0.33, r * 0.08, r * 0.08, r * 0.11)} />
      <Stroke d={`M${n(-r * 0.3)} ${n(r * 0.48)}Q0 ${n(r * 0.75)} ${n(r * 0.3)} ${n(r * 0.48)}`} sw={sw * 0.85} />
    </g>
  );
}

/** Pointing hand: the finger tip is at (0, 0) pointing up; the hand hangs below (about 104 tall). */
export function PointingHand({ fill = PAPER, cuff = COLORS.cyan, sw = 3 }: { fill?: string; cuff?: string; sw?: number }) {
  const hand =
    "M-5 46L-5 6C-5 -1.5 5 -1.5 5 6L5 30C7 25 15 25 15 31C17 27 24 28 24 34C26 31 33 33 32 40" +
    "L32 60C32 72 24 80 12 80L0 80C-10 80 -16 74 -17 66L-19 56C-25 50 -27 42 -22 40C-18 38 -14 42 -11 46L-5 50Z";
  return (
    <g>
      <Ink d={rr(-15, 74, 44, 30, 4)} fill={cuff} sw={sw} />
      <Ink d={hand} fill={fill === PAPER ? undefined : fill} sw={sw} />
      <Stroke d="M15 31V40M24 34V42M-11 46C-8 52 -6 56 -5 60" sw={sw * 0.8} />
    </g>
  );
}

/** Open hand, palm out, fingers up; the middle finger tip is at (0, 0). About 96 tall. */
export function OpenHand({ fill = PAPER, cuff = COLORS.magenta, sw = 3 }: { fill?: string; cuff?: string; sw?: number }) {
  const f = fill === PAPER ? undefined : fill;
  return (
    <g>
      <Ink d={rr(-17, 74, 36, 22, 4)} fill={cuff} sw={sw} />
      <Ink d={rr(-21, 8, 10, 40, 5)} fill={f} sw={sw} />
      <Ink d={rr(-10, 0, 10, 44, 5)} fill={f} sw={sw} />
      <Ink d={rr(1, 3, 10, 42, 5)} fill={f} sw={sw} />
      <Ink d={rr(12, 12, 9, 36, 4.5)} fill={f} sw={sw} />
      <g transform="rotate(-38 -20 58)">
        <Ink d={rr(-25, 30, 10, 32, 5)} fill={f} sw={sw} />
      </g>
      <Ink d={rr(-22, 34, 44, 44, 15)} fill={f} sw={sw} />
      <Stroke d="M-12 40V46M-1 38V45M10 40V46" sw={sw * 0.7} />
    </g>
  );
}

/** Teardrop flame, tip at (0, 0), about 44 tall. */
export function Flame({ outer = COLORS.orange, inner = COLORS.yellow, sw = 3 }: { outer?: string; inner?: string; sw?: number }) {
  const d = "M0 0C6 10 16 16 16 28C16 38 9 44 0 44C-9 44 -16 38 -16 28C-16 20 -10 16 -8 8C-4 14 -2 14 0 0Z";
  return (
    <g>
      <Ink d={d} fill={outer} sw={sw} shift={1.5} />
      <Ink d="M1 18C4 24 8 28 8 33C8 38 4 41 0 41C-5 41 -8 38 -8 34C-8 29 -4 27 -3 22C-1 25 0 24 1 18Z" fill={inner} sw={sw * 0.7} shift={0} knock={false} />
    </g>
  );
}

/** Water drop, tip at (0, 0), about 22 tall. */
export function Drop({ fill = COLORS.cyan, sw = 2.4, s = 1 }: { fill?: string; sw?: number; s?: number }) {
  const d = `M0 0C${n(4 * s)} ${n(7 * s)} ${n(8 * s)} ${n(11 * s)} ${n(8 * s)} ${n(15 * s)}C${n(8 * s)} ${n(19.5 * s)} ${n(4.4 * s)} ${n(22 * s)} 0 ${n(22 * s)}C${n(-4.4 * s)} ${n(22 * s)} ${n(-8 * s)} ${n(19.5 * s)} ${n(-8 * s)} ${n(15 * s)}C${n(-8 * s)} ${n(11 * s)} ${n(-4 * s)} ${n(7 * s)} 0 0Z`;
  return <Ink d={d} fill={fill} sw={sw} shift={1} />;
}

/** Ghost, top-left at (0, 0), 26 x 30. */
export function Ghost({ fill = PAPER, sw = 2.6 }: { fill?: string; sw?: number }) {
  return (
    <g>
      <Ink
        d="M0 30L0 14C0 4 6 0 13 0C20 0 26 4 26 14L26 30L21.6 26L17.3 30L13 26L8.7 30L4.3 26Z"
        fill={fill === PAPER ? undefined : fill}
        sw={sw}
      />
      <Fill d={ellipse(9, 12, 2.2, 3)} />
      <Fill d={ellipse(17, 12, 2.2, 3)} />
      <Stroke d="M10 19Q13 22 16 19" sw={sw * 0.8} />
    </g>
  );
}

/** A potted plant; the pot rim is centred at (0, 0), the pot hangs below (about 60 tall) and leaves grow above. */
export function PottedPlant({
  pot = COLORS.tan,
  leaf = COLORS.green,
  sw = 3,
  leaves = 5,
  fan = 60,
}: {
  pot?: string;
  leaf?: string;
  sw?: number;
  leaves?: number;
  /** Half-angle of the leaf fan in degrees. */
  fan?: number;
}) {
  const leafShapes: ReactNode[] = [];
  const angles = spread(-fan, fan, leaves);
  angles.forEach((a, i) => {
    const len = 34 + (i % 2) * 10;
    leafShapes.push(
      <g key={a} transform={`rotate(${a} 0 -4)`}>
        <Stroke d={`M0 -4V${-4 - len * 0.5}`} sw={sw * 0.8} />
        <Ink d={`M0 ${-4 - len * 0.35}C14 ${-4 - len * 0.55} 10 ${-4 - len} 0 ${-4 - len * 1.05}C-10 ${-4 - len} -14 ${-4 - len * 0.55} 0 ${-4 - len * 0.35}Z`} fill={leaf} sw={sw} shift={1.5} />
        <Stroke d={`M0 ${-4 - len * 0.4}V${-4 - len * 0.95}`} sw={sw * 0.6} />
      </g>,
    );
  });
  return (
    <g>
      {leafShapes}
      <Ink d={poly([[-30, 8], [30, 8], [22, 60], [-22, 60]])} fill={pot} sw={sw} />
      <Ink d={rr(-36, -4, 72, 14, 4)} fill={pot} sw={sw} shift={1.5} />
      <Fill d={ellipse(0, -2, 30, 3)} fill={COLORS.brown} opacity={0.85} />
    </g>
  );
}

/** A Codebit-style statement block with text, top-left at (0, 0). */
export function CodeBlock({
  w,
  text,
  color = COLORS.magenta,
  h = 40,
  sw = 3,
  font = 18,
}: {
  w: number;
  text: string;
  color?: string;
  h?: number;
  sw?: number;
  font?: number;
}) {
  const r = 5;
  const d =
    `M${r} 0H12L18 6H34L40 0H${n(w - r)}A${r} ${r} 0 0 1 ${n(w)} ${r}V${n(h - r)}A${r} ${r} 0 0 1 ${n(w - r)} ${n(h)}` +
    `H40L34 ${n(h + 6)}H18L12 ${n(h)}H${r}A${r} ${r} 0 0 1 0 ${n(h - r)}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
  return (
    <g>
      <Ink d={d} fill={color} sw={sw} shift={0} />
      <text
        x={14}
        y={h / 2 + font * 0.36}
        fill="#fff"
        fontSize={font}
        fontWeight={700}
        fontFamily="Monaco, Menlo, 'Ubuntu Mono', Consolas, monospace"
      >
        {text}
      </text>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* frame                                                               */
/* ------------------------------------------------------------------ */

export interface ArtFrameProps {
  width: number;
  height: number;
  /** Strength of the hand-drawn wobble in px. */
  wobble?: number;
  /** Seed for the wobble so neighbouring cards wobble differently. */
  seed?: number;
  /** Noise frequency of the wobble (lower = longer, softer waves). */
  frequency?: number;
  background?: ReactNode;
  className?: string;
  preserveAspectRatio?: string;
  children: ReactNode;
}

/** Decorative SVG canvas with the wobble filter. Hidden from assistive technology. */
export function ArtFrame({
  width,
  height,
  wobble = 2,
  seed = 1,
  frequency = 0.035,
  background,
  className,
  preserveAspectRatio,
  children,
}: ArtFrameProps) {
  const uid = `art${seed}-` + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg
      className={className}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio={preserveAspectRatio}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <filter id={uid} x="-4%" y="-4%" width="108%" height="108%">
          <feTurbulence type="fractalNoise" baseFrequency={frequency} numOctaves={2} seed={seed} result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale={wobble} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      {background}
      <g filter={wobble > 0 ? `url(#${uid})` : undefined}>{children}</g>
    </svg>
  );
}
