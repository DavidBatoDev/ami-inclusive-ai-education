/**
 * Codebit icon set: filled, 24x24 grid, drawn for this app.
 *
 * Each icon is a list of layers. A layer paints its `draw` shapes in currentColor and knocks its `cut`
 * shapes out of them (via an SVG mask), so holes stay transparent on any background.
 * Shapes with `stroke` are drawn as round-capped lines of that width.
 */

import { useId, type CSSProperties } from "react";

export type IconName =
  | "home"
  | "share"
  | "help"
  | "settings"
  | "user-plus-circle"
  | "blocks"
  | "js"
  | "python"
  | "chevron-down"
  | "chevron-up"
  | "chevron-left"
  | "chevron-right"
  | "search"
  | "upload"
  | "plus"
  | "plus-circle"
  | "minus-circle"
  | "times"
  | "close-circle"
  | "check"
  | "save"
  | "github"
  | "undo"
  | "redo"
  | "zoom-in"
  | "zoom-out"
  | "stop"
  | "play"
  | "refresh"
  | "bug"
  | "volume-up"
  | "volume-mute"
  | "camera"
  | "expand"
  | "compress"
  | "download"
  | "link"
  | "ellipsis-h"
  | "file-download"
  | "print"
  | "trash"
  | "history"
  | "globe"
  | "paint-brush"
  | "sign-out"
  | "info"
  | "exclamation-circle"
  | "lightbulb"
  | "usb"
  | "list"
  | "code"
  | "pencil"
  | "copy"
  | "external-link"
  | "star"
  | "book"
  | "graduation-cap"
  | "flag"
  | "clock"
  | "arrow-right"
  | "arrow-left"
  | "bars"
  // extras
  | "sliders"
  | "hdd"
  | "user"
  | "file"
  | "caret-down"
  | "caret-right"
  | "warning";

export interface IconShape {
  d: string;
  /** Stroke width: the path is drawn as a round-capped line instead of being filled. */
  stroke?: number;
  evenodd?: boolean;
}

export interface IconLayer {
  draw: IconShape[];
  cut?: IconShape[];
}

export type IconDef = readonly IconLayer[];

/* ------------------------------------------------------------------ */
/* geometry helpers                                                    */
/* ------------------------------------------------------------------ */

type Pt = readonly [number, number];

const f = (v: number): string => String(Math.round(v * 100) / 100);

function circle(cx: number, cy: number, r: number): string {
  return `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
}

function rrect(x: number, y: number, w: number, h: number, r = 0): string {
  if (r <= 0) return `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`;
  const rr = Math.min(r, w / 2, h / 2);
  return (
    `M${f(x + rr)} ${f(y)}h${f(w - 2 * rr)}a${f(rr)} ${f(rr)} 0 0 1 ${f(rr)} ${f(rr)}` +
    `v${f(h - 2 * rr)}a${f(rr)} ${f(rr)} 0 0 1 ${f(-rr)} ${f(rr)}` +
    `h${f(-(w - 2 * rr))}a${f(rr)} ${f(rr)} 0 0 1 ${f(-rr)} ${f(-rr)}` +
    `v${f(-(h - 2 * rr))}a${f(rr)} ${f(rr)} 0 0 1 ${f(rr)} ${f(-rr)}Z`
  );
}

function poly(points: readonly Pt[]): string {
  return points.map(([x, y], i) => `${i ? "L" : "M"}${f(x)} ${f(y)}`).join("") + "Z";
}

function polar(cx: number, cy: number, r: number, deg: number): Pt {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}

function star(cx: number, cy: number, outer: number, inner: number, points = 5): string {
  const pts: Pt[] = [];
  for (let i = 0; i < points * 2; i++) {
    pts.push(polar(cx, cy, i % 2 ? inner : outer, -90 + (i * 180) / points));
  }
  return poly(pts);
}

function gear(cx: number, cy: number, body: number, tip: number, teeth: number): string {
  const pts: Pt[] = [];
  const step = 360 / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = -90 + i * step;
    pts.push(
      polar(cx, cy, body, a - 14),
      polar(cx, cy, tip, a - 9),
      polar(cx, cy, tip, a + 9),
      polar(cx, cy, body, a + 14),
      polar(cx, cy, body, a + step / 2),
    );
  }
  return poly(pts);
}

const fill = (d: string): IconShape => ({ d });
const line = (d: string, width: number): IconShape => ({ d, stroke: width });
const holed = (d: string): IconShape => ({ d, evenodd: true });
const one = (draw: IconShape[], cut?: IconShape[]): IconDef => [cut ? { draw, cut } : { draw }];

/* ------------------------------------------------------------------ */
/* shared parts                                                        */
/* ------------------------------------------------------------------ */

const DISC = fill(circle(12, 12, 10.5));
const TRAY = fill(
  "M2.5 15.5h5.7V17a1.4 1.4 0 0 0 1.4 1.4h4.8a1.4 1.4 0 0 0 1.4-1.4v-1.5h5.7V21a1.2 1.2 0 0 1-1.2 1.2H3.7A1.2 1.2 0 0 1 2.5 21Z",
);
const SPEAKER = fill("M3 9.2h3.6L12 4.6v14.8l-5.4-4.6H3a1 1 0 0 1-1-1v-3.6a1 1 0 0 1 1-1Z");
const FILE_BODY = fill("M6 2h7.4v5.6H19V21a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z");
const FILE_FOLD = fill("M14.8 2.3l3.9 3.9h-3.9Z");
const PLUS_CIRCLE = one([DISC], [line("M12 7v10M7 12h10", 2.6)]);
const MINUS_CIRCLE = one([DISC], [line("M7 12h10", 2.6)]);

/* ------------------------------------------------------------------ */
/* the set                                                             */
/* ------------------------------------------------------------------ */

export const ICONS: Readonly<Record<IconName, IconDef>> = {
  home: one([
    fill("M12 2.6L1.6 11.4L3 13l1.6-1.3v9.7h5.2v-6.2h4.4v6.2h5.2v-9.7L21 13l1.4-1.6-3-2.5V4h-2.8v2.5Z"),
  ]),
  share: one([
    fill(circle(17.5, 5, 3.2)),
    fill(circle(6.5, 12, 3.2)),
    fill(circle(17.5, 19, 3.2)),
    line("M6.5 12L17.5 5M6.5 12L17.5 19", 2.2),
  ]),
  help: one(
    [DISC],
    [line("M8.9 9.2a3.1 3.1 0 1 1 4.6 2.7c-1 .6-1.5 1.1-1.5 2.4v.4", 2.4), fill(circle(12, 17.6, 1.5))],
  ),
  settings: one([holed(gear(12, 12, 8.4, 11, 8) + circle(12, 12, 3.5))]),
  "user-plus-circle": [
    {
      draw: [
        holed(circle(11, 11, 9.6) + circle(11, 11, 7.8)),
        fill(circle(11, 8.9, 3.4)),
        fill("M6.27 17.2c1-2.3 2.8-3.6 4.73-3.6s3.73 1.3 4.73 3.6a7.8 7.8 0 0 1-9.46 0Z"),
      ],
      cut: [fill(circle(18.6, 18.6, 6.4))],
    },
    {
      draw: [fill(circle(18.6, 18.6, 4.9))],
      cut: [line("M18.6 16.2v4.8M16.2 18.6h4.8", 1.8)],
    },
  ],
  blocks: one(
    [fill(rrect(4, 7.5, 15, 14.5, 1.5)), fill(circle(11.5, 5.2, 3)), fill(rrect(10, 6, 3, 3))],
    [fill(circle(19, 14.8, 2.7))],
  ),
  js: one(
    [fill(rrect(2, 2, 20, 20, 2.5))],
    [
      line("M11 11.2v5.8c0 1.7-.9 2.5-2.3 2.5-1.1 0-1.9-.5-2.3-1.4", 1.9),
      line(
        "M19.2 12.4c-.4-.9-1.2-1.3-2.2-1.3-1.3 0-2.2.7-2.2 1.8 0 2.6 4.6 1.5 4.6 4.1 0 1.3-1 2.1-2.4 2.1-1.2 0-2.1-.6-2.6-1.5",
        1.9,
      ),
    ],
  ),
  python: one(
    [
      fill(rrect(7.7, 2.2, 8.6, 8.2, 2.4)),
      fill(rrect(3, 6.4, 8.5, 6.2, 2.4)),
      fill(rrect(7.7, 13.6, 8.6, 8.2, 2.4)),
      fill(rrect(12.5, 11.4, 8.5, 6.2, 2.4)),
    ],
    [fill(circle(10.1, 4.6, 1)), fill(circle(13.9, 19.4, 1))],
  ),
  "chevron-down": one([line("M5 8.5l7 7 7-7", 3)]),
  "chevron-up": one([line("M5 15.5l7-7 7 7", 3)]),
  "chevron-left": one([line("M15.5 5l-7 7 7 7", 3)]),
  "chevron-right": one([line("M8.5 5l7 7-7 7", 3)]),
  search: one([line(circle(10.2, 10.2, 6.6), 2.8), line("M15.2 15.2l5.6 5.6", 3.4)]),
  upload: one([fill("M12 1.8L19 9h-4.6v7.4H9.6V9H5Z"), TRAY]),
  download: one([fill("M9.6 1.8h4.8v7.4H19L12 16.4 5 9.2h4.6Z"), TRAY]),
  plus: one([line("M12 4v16M4 12h16", 3.4)]),
  "plus-circle": PLUS_CIRCLE,
  "minus-circle": MINUS_CIRCLE,
  times: one([line("M6 6l12 12M18 6L6 18", 3)]),
  "close-circle": one([fill(circle(12, 12, 11))], [line("M8.2 8.2l7.6 7.6M15.8 8.2l-7.6 7.6", 2.6)]),
  check: one([line("M4 12.6l5 5L20.2 6.4", 3.4)]),
  save: one(
    [fill("M4.5 2.5h12l5 5v12a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2Z")],
    [fill(rrect(6, 5.2, 9.5, 4.2, 0.7)), fill(circle(12, 15.4, 2.9))],
  ),
  github: one(
    [fill(circle(12, 12, 11))],
    [
      fill(
        "M7.3 9.7c0-1 .3-1.9.9-2.6L8 3.9l2.6 1.7c.9-.2 1.9-.2 2.8 0L16 3.9l-.2 3.2c.6.7.9 1.6.9 2.6 0 3-1.9 4.1-3.1 4.4.5.4.8 1.1.8 2V23.5H9.6v-5c-2.2.4-3.4-.5-4-1.9-.3-.7-.8-1.2-1.3-1.4.9-.1 1.6.5 2.1 1.2.7.9 1.8 1 3.2.7V16.2c0-.9.3-1.6.8-2-1.2-.3-3.1-1.4-3.1-4.5Z",
      ),
    ],
  ),
  undo: one([
    line("M5.42 8.2A7.6 7.6 0 1 1 6.63 17.37", 2.8),
    fill(poly([[3.62, 11.32], [8.29, 9.63], [2.75, 6.43]])),
  ]),
  redo: one([
    line("M18.58 8.2A7.6 7.6 0 1 0 17.37 17.37", 2.8),
    fill(poly([[20.38, 11.32], [15.71, 9.63], [21.25, 6.43]])),
  ]),
  "zoom-in": PLUS_CIRCLE,
  "zoom-out": MINUS_CIRCLE,
  stop: one([fill(rrect(4.5, 4.5, 15, 15, 1.6))]),
  play: one([fill(poly([[6.5, 3.8], [20, 12], [6.5, 20.2]]))]),
  refresh: one([
    line("M5.05 10.14A7.2 7.2 0 0 1 18.77 9.54", 2.6),
    fill(poly([[19.86, 12.55], [21.49, 8.23], [15.85, 10.29]])),
    line("M18.95 13.86A7.2 7.2 0 0 1 5.23 14.46", 2.6),
    fill(poly([[4.14, 11.45], [2.51, 15.77], [8.15, 13.71]])),
  ]),
  bug: one(
    [
      fill("M7 14a5 6.4 0 1 0 10 0a5 6.4 0 1 0-10 0Z"),
      fill(circle(12, 7.2, 3.2)),
      line("M7.4 11.6L3.6 9.6M7 15H2.8M7.6 18.4l-3.4 2.6M16.6 11.6l3.8-2M17 15h4.2M16.4 18.4l3.4 2.6", 1.8),
    ],
    [line("M6.6 9.3h10.8", 1.3), line("M12 10v10.6", 1.2)],
  ),
  "volume-up": one([SPEAKER, line("M15 9a4.2 4.2 0 0 1 0 6", 2), line("M17.6 6.4a8 8 0 0 1 0 11.2", 2)]),
  "volume-mute": one([SPEAKER, line("M15.4 9.4l5.2 5.2M20.6 9.4l-5.2 5.2", 2.2)]),
  camera: one(
    [
      fill(rrect(2, 6.5, 20, 14, 2.2)),
      fill("M8 7l1.5-2.6c.2-.4.6-.6 1-.6h3c.4 0 .8.2 1 .6L16 7Z"),
    ],
    [line(circle(12, 13.5, 3.7), 1.8)],
  ),
  expand: one([
    line("M6 6l12 12", 2.4),
    fill(poly([[3, 3], [10, 3], [3, 10]])),
    fill(poly([[21, 21], [14, 21], [21, 14]])),
  ]),
  compress: one([
    line("M3.5 3.5L9 9M20.5 20.5L15 15", 2.4),
    fill(poly([[10.8, 10.8], [10.8, 4.6], [4.6, 10.8]])),
    fill(poly([[13.2, 13.2], [13.2, 19.4], [19.4, 13.2]])),
  ]),
  link: one([line("M9.5 7H7a5 5 0 0 0 0 10h2.5M14.5 7H17a5 5 0 0 1 0 10h-2.5M8 12h8", 2.2)]),
  "ellipsis-h": one([fill(circle(5, 12, 2.3)), fill(circle(12, 12, 2.3)), fill(circle(19, 12, 2.3))]),
  "file-download": one(
    [FILE_BODY, FILE_FOLD],
    [line("M12 10.2v7.2", 2.1), line("M8.9 14.6L12 17.7l3.1-3.1", 2.1)],
  ),
  print: [
    {
      draw: [fill(rrect(2, 8, 20, 10, 2)), fill(rrect(6, 2.5, 12, 4.2, 0.8))],
      cut: [fill(rrect(5, 13, 14, 11)), fill(circle(18.4, 10.8, 0.9))],
    },
    { draw: [fill(rrect(6.5, 14.4, 11, 7.6, 0.6))] },
  ],
  trash: one([
    fill(rrect(3, 4.4, 18, 2.6, 0.8)),
    fill("M9.5 4.4V3.2c0-.6.5-1.1 1.1-1.1h2.8c.6 0 1.1.5 1.1 1.1v1.2Z"),
    fill("M5 8.6h14l-1.1 12.2a1.6 1.6 0 0 1-1.6 1.4H7.7a1.6 1.6 0 0 1-1.6-1.4Z"),
  ]),
  history: one([
    line("M4.98 9.26A8 8 0 1 1 4.98 14.74", 2.4),
    fill(poly([[3.82, 12.46], [7.71, 10.25], [2.25, 8.27]])),
    line("M12.5 7.6v4.8l3.2 2.2", 2.2),
  ]),
  globe: one(
    [DISC],
    [
      line(
        "M12 1.5c-2.9 2.9-4.3 6.4-4.3 10.5s1.4 7.6 4.3 10.5M12 1.5c2.9 2.9 4.3 6.4 4.3 10.5s-1.4 7.6-4.3 10.5M1.5 12h21M3.3 7h17.4M3.3 17h17.4",
        1.3,
      ),
    ],
  ),
  "paint-brush": one([
    line("M20.8 3.2L13.3 11.4", 3),
    fill(
      "M10.2 13.2c1.6-.2 2.9 1.1 2.6 2.7-.4 2.8-3.4 4.8-7.4 4.9-1 0-1.9-.1-2.8-.4 1.5-.6 2.4-1.6 2.7-3.2.4-2.2 2.4-3.8 4.9-4Z",
    ),
  ]),
  "sign-out": one([
    line("M9.5 3.8H5.6A1.6 1.6 0 0 0 4 5.4v13.2a1.6 1.6 0 0 0 1.6 1.6h3.9", 2.4),
    fill(rrect(8.5, 10.3, 7.5, 3.4, 0.4)),
    fill(poly([[14.5, 5.8], [21, 12], [14.5, 18.2]])),
  ]),
  info: one([DISC], [fill(circle(12, 7.4, 1.55)), line("M12 11v6.4", 2.6)]),
  "exclamation-circle": one([DISC], [line("M12 6.6v6.6", 2.6), fill(circle(12, 16.9, 1.55))]),
  lightbulb: one([
    fill("M12 2a7 7 0 0 0-4.2 12.6c.7.6 1.2 1.4 1.2 2.4h6c0-1 .5-1.8 1.2-2.4A7 7 0 0 0 12 2Z"),
    fill(rrect(9, 18, 6, 1.8, 0.5)),
    fill(rrect(9.8, 20.4, 4.4, 1.8, 0.9)),
  ]),
  usb: one([
    line("M3.5 12h14", 1.8),
    fill(poly([[22, 12], [17.4, 9.4], [17.4, 14.6]])),
    fill(circle(3.6, 12, 2.2)),
    line("M7.4 12l3-4.4h3.6", 1.6),
    fill(rrect(13.6, 6, 3.2, 3.2, 0.3)),
    line("M9.6 12l2.8 4.4h2.6", 1.6),
    fill(circle(16.4, 16.4, 1.6)),
  ]),
  list: one([
    fill(circle(4.2, 6, 1.7)),
    fill(circle(4.2, 12, 1.7)),
    fill(circle(4.2, 18, 1.7)),
    line("M9 6h12M9 12h12M9 18h12", 2.6),
  ]),
  code: one([line("M7.8 6.5L2.6 12l5.2 5.5M16.2 6.5l5.2 5.5-5.2 5.5", 2.6), line("M14 4.2L10 19.8", 2.2)]),
  pencil: one(
    [fill("M3 21l1.1-4.9L15.6 4.6a1.7 1.7 0 0 1 2.4 0l1.4 1.4a1.7 1.7 0 0 1 0 2.4L7.9 19.9Z")],
    [line("M13.6 6.6l3.8 3.8", 1.3)],
  ),
  copy: [
    { draw: [fill(rrect(2.5, 2, 12.5, 15, 1.6))], cut: [fill(rrect(6.6, 5.6, 16, 17.4, 2.2))] },
    { draw: [fill(rrect(8, 7, 13.5, 15, 1.6))] },
  ],
  "external-link": one([
    line("M18 13.5V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 19V8a1.5 1.5 0 0 1 1.5-1.5H11", 2.2),
    line("M10.6 13.4L19.6 4.4", 2.4),
    fill(poly([[13.6, 2.6], [21.4, 2.6], [21.4, 10.4]])),
  ]),
  star: one([fill(star(12, 12.6, 10.8, 4.6))]),
  book: one(
    [
      fill(
        "M5.5 2H19a1 1 0 0 1 1 1v14.5a1 1 0 0 1-1 1H6.5a1 1 0 0 0 0 2H20V22H6.5a3 3 0 0 1-3-3V4a2 2 0 0 1 2-2Z",
      ),
    ],
    [line("M8 7h8M8 10.4h5.6", 1.4)],
  ),
  "graduation-cap": one([
    fill(poly([[12, 3.5], [23, 8.5], [12, 13.5], [1, 8.5]])),
    fill("M5.5 11.3V16c0 1.8 2.9 3.4 6.5 3.4s6.5-1.6 6.5-3.4v-4.7L12 14.3Z"),
    line("M20.4 9.6v6", 1.4),
    fill(circle(20.4, 16.4, 1.3)),
  ]),
  flag: one([
    line("M5 2.5v19", 2.2),
    fill("M6.2 4c3-1.6 5.5-.6 7.5.4s4.2 1.6 6.8.3v9.4c-2.6 1.3-4.8.7-6.8-.3s-4.5-2-7.5-.4Z"),
  ]),
  clock: one([DISC], [line("M12 6.4V12l3.8 2.6", 2.2)]),
  "arrow-right": one([line("M4 12h15", 3), line("M13 5.5l6.5 6.5-6.5 6.5", 3)]),
  "arrow-left": one([line("M20 12H5", 3), line("M11 5.5L4.5 12l6.5 6.5", 3)]),
  bars: one([line("M3.5 6h17M3.5 12h17M3.5 18h17", 2.6)]),
  sliders: one([
    line("M3 6h18M3 12h18M3 18h18", 1.8),
    fill(rrect(14, 3.6, 3.2, 4.8, 1)),
    fill(rrect(6.4, 9.6, 3.2, 4.8, 1)),
    fill(rrect(11.8, 15.6, 3.2, 4.8, 1)),
  ]),
  hdd: one(
    [
      fill("M4.4 10l2.4-5.1c.3-.6.9-.9 1.5-.9h7.4c.6 0 1.2.3 1.5.9l2.4 5.1Z"),
      fill(rrect(2.5, 11.2, 19, 9.3, 2)),
    ],
    [fill(circle(17.4, 15.85, 1.2)), fill(circle(13.8, 15.85, 1.2))],
  ),
  user: one([
    fill(circle(12, 7.4, 4.6)),
    fill("M3.5 20.6c0-4.2 3.8-7.3 8.5-7.3s8.5 3.1 8.5 7.3c0 .8-.6 1.4-1.4 1.4H4.9c-.8 0-1.4-.6-1.4-1.4Z"),
  ]),
  file: one([FILE_BODY, FILE_FOLD]),
  "caret-down": one([fill(poly([[5.5, 9], [18.5, 9], [12, 16]]))]),
  "caret-right": one([fill(poly([[9, 5.5], [16, 12], [9, 18.5]]))]),
  warning: one(
    [fill("M10.6 3.3a1.6 1.6 0 0 1 2.8 0l9 15.9a1.6 1.6 0 0 1-1.4 2.4H3a1.6 1.6 0 0 1-1.4-2.4Z")],
    [line("M12 9v5.4", 2.4), fill(circle(12, 17.6, 1.4))],
  ),
};

export const ICON_NAMES = Object.keys(ICONS) as IconName[];

export function isIconName(value: string): value is IconName {
  return Object.prototype.hasOwnProperty.call(ICONS, value);
}

/* ------------------------------------------------------------------ */
/* rendering                                                           */
/* ------------------------------------------------------------------ */

export interface IconProps {
  name: IconName;
  /** Width and height in px (default 16). */
  size?: number;
  className?: string;
  style?: CSSProperties;
  /** When set, the icon is announced (role="img") with this label; otherwise it is decorative. */
  title?: string;
}

function shapeElement(shape: IconShape, key: number, color: string) {
  if (shape.stroke !== undefined) {
    return (
      <path
        key={key}
        d={shape.d}
        fill="none"
        stroke={color}
        strokeWidth={shape.stroke}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }
  return <path key={key} d={shape.d} fill={color} fillRule={shape.evenodd ? "evenodd" : undefined} />;
}

/** <Icon name="home" size={24} /> */
export function Icon({ name, size = 16, className, style, title }: IconProps) {
  const reactId = useId();
  const uid = "mci" + reactId.replace(/[^a-zA-Z0-9_-]/g, "");
  const layers = ICONS[name];
  return (
    <svg
      className={className ? `mc-icon ${className}` : "mc-icon"}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      focusable="false"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      aria-label={title}
      style={style}
    >
      {layers.some((l) => l.cut) && (
        <defs>
          {layers.map((layer, i) =>
            layer.cut ? (
              <mask key={i} id={`${uid}-${i}`} maskUnits="userSpaceOnUse" x="-2" y="-2" width="28" height="28">
                <rect x="-2" y="-2" width="28" height="28" fill="#fff" />
                {layer.cut.map((shape, j) => shapeElement(shape, j, "#000"))}
              </mask>
            ) : null,
          )}
        </defs>
      )}
      {layers.map((layer, i) => (
        <g key={i} mask={layer.cut ? `url(#${uid}-${i})` : undefined}>
          {layer.draw.map((shape, j) => shapeElement(shape, j, "currentColor"))}
        </g>
      ))}
    </svg>
  );
}

let markupCounter = 0;

/** The icon as an SVG markup string (for non-React hosts such as Blockly or innerHTML). */
export function iconMarkup(name: IconName, size = 16, color = "currentColor"): string {
  const uid = `mcis${++markupCounter}`;
  const layers = ICONS[name];
  const shape = (s: IconShape, c: string): string =>
    s.stroke !== undefined
      ? `<path d="${s.d}" fill="none" stroke="${c}" stroke-width="${s.stroke}" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<path d="${s.d}" fill="${c}"${s.evenodd ? ' fill-rule="evenodd"' : ""}/>`;
  const masks = layers
    .map((layer, i) =>
      layer.cut
        ? `<mask id="${uid}-${i}" maskUnits="userSpaceOnUse" x="-2" y="-2" width="28" height="28"><rect x="-2" y="-2" width="28" height="28" fill="#fff"/>${layer.cut
            .map((s) => shape(s, "#000"))
            .join("")}</mask>`
        : "",
    )
    .join("");
  const groups = layers
    .map(
      (layer, i) =>
        `<g${layer.cut ? ` mask="url(#${uid}-${i})"` : ""}>${layer.draw.map((s) => shape(s, color)).join("")}</g>`,
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${masks ? `<defs>${masks}</defs>` : ""}${groups}</svg>`;
}
