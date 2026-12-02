/**
 * Toolbox categories in display order, with their colours and 20x20 icons.
 * Pure data (no Blockly import). Icons are original SVG drawings that use currentColor,
 * so a row can tint them with the category colour, or white when the row is selected.
 */
import type { CategoryId, CategoryInfo } from "../contracts";

const SVG_OPEN =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false">';
const SVG_CLOSE = "</svg>";

function svg(body: string): string {
  return `${SVG_OPEN}${body}${SVG_CLOSE}`;
}

/** Closed circle sub-path (for even-odd compositions). */
function circle(cx: number, cy: number, r: number): string {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
}

function evenOdd(d: string): string {
  return `<path fill-rule="evenodd" clip-rule="evenodd" d="${d}"/>`;
}

/** 3x3 grid of squares. */
const BASIC_ICON = svg(
  [1, 7.4, 13.8]
    .flatMap((y) => [1, 7.4, 13.8].map((x) => `<rect x="${x}" y="${y}" width="5.2" height="5.2" rx=".6"/>`))
    .join(""),
);

/** Thick ring with a centre dot. */
const INPUT_ICON = svg(evenOdd(circle(10, 10, 9) + circle(10, 10, 5.6) + circle(10, 10, 3.2)));

/** Headphones. */
const MUSIC_ICON = svg(
  '<path d="M2.6 13.5V10a7.4 7.4 0 0 1 14.8 0v3.5" fill="none" stroke="currentColor" stroke-width="2.2"/>' +
    '<rect x="1.4" y="11" width="4.8" height="7.6" rx="1.6"/>' +
    '<rect x="13.8" y="11" width="4.8" height="7.6" rx="1.6"/>',
);

/** Toggle switch: pill with the knob on the right. */
const LED_ICON = svg(evenOdd("M6.5 4.5h7a5.5 5.5 0 0 1 0 11h-7a5.5 5.5 0 0 1 0-11z" + circle(13.5, 10, 3.4)));

/** Five rising signal bars. */
const RADIO_ICON = svg(
  [4, 7, 10, 13, 16]
    .map((h, i) => `<rect x="${(1 + i * 3.8).toFixed(1)}" y="${18 - h}" width="2.6" height="${h}" rx=".5"/>`)
    .join(""),
);

/** Circular arrow. */
const LOOPS_ICON = svg(
  '<path d="M15.4 14.5A7 7 0 1 1 15.6 5.8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>' +
    '<path d="M11.6 8.2h7V1.2z"/>',
);

/** Shuffle arrows. */
const LOGIC_ICON = svg(
  '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">' +
    '<path d="M1.5 5.5h3c5 0 6 9 11 9h.8"/><path d="M1.5 14.5h3c5 0 6-9 11-9h.8"/></g>' +
    '<path d="M15.6 2.4l3.6 3.1-3.6 3.1z"/><path d="M15.6 11.4l3.6 3.1-3.6 3.1z"/>',
);

/** Three stacked bars. */
const VARIABLES_ICON = svg(
  [3, 8.6, 14.2].map((y) => `<rect x="2" y="${y}" width="16" height="2.8" rx=".5"/>`).join(""),
);

/** Calculator. */
const MATH_ICON = svg(
  evenOdd(
    "M4.5 1h11A1.5 1.5 0 0 1 17 2.5v15a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 17.5v-15A1.5 1.5 0 0 1 4.5 1z" +
      "M5.5 3.5h9V7h-9z" +
      [9, 12.1, 15.2].flatMap((y) => [5.5, 8.8, 12.1].map((x) => `M${x} ${y}h2.4v2.2h-2.4z`)).join(""),
  ),
);

/** Plus in a circle. */
const EXTENSIONS_ICON = svg(evenOdd(circle(10, 10, 9) + "M9 5h2v4h4v2h-4v4H9v-4H5V9h4z"));

const CHEVRON_ATTRS = 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';

/** Chevron down (Advanced collapsed). */
const ADVANCED_ICON = svg(`<path d="M3.5 7l6.5 6.5L16.5 7" ${CHEVRON_ATTRS}/>`);

/** Chevron up: the Advanced row icon while Advanced is expanded. */
export const ADVANCED_EXPANDED_ICON = svg(`<path d="M3.5 13l6.5-6.5 6.5 6.5" ${CHEVRON_ATTRS}/>`);

const SERIF = `font-family="Georgia,'Times New Roman',serif" font-style="italic"`;

/** Italic f(x). */
const FUNCTIONS_ICON = svg(
  `<text x="1.5" y="15" font-size="16" ${SERIF}>f</text><text x="7.6" y="17" font-size="9" ${SERIF}>(x)</text>`,
);

/** Bulleted list. */
const ARRAYS_ICON = svg(
  [3, 8.5, 14]
    .map((y) => `<rect x="1.5" y="${y}" width="3" height="3" rx=".5"/><rect x="6.5" y="${y + 0.4}" width="12" height="2.2" rx=".5"/>`)
    .join(""),
);

/** "T" over a line. */
const TEXT_ICON = svg(
  '<path d="M3 2H17V6.2H14.8V4.2H11.1V13H12.7V15H7.3V13H8.9V4.2H5.2V6.2H3Z"/>' +
    '<rect x="2" y="16.4" width="16" height="2" rx=".5"/>',
);

/** Gamepad with a d-pad and two buttons. */
const GAME_ICON = svg(
  evenOdd(
    "M6 4.5h8a5.5 5.5 0 0 1 0 11H6a5.5 5.5 0 0 1 0-11z" +
      "M5 7.6h1.6v1.6h1.6v1.6H6.6v1.6H5v-1.6H3.4V9.2H5z" +
      circle(13.4, 8.6, 1.2) +
      circle(15.6, 11.3, 1.2),
  ),
);

/** Picture frame with a mountain and the sun. */
const IMAGES_ICON = svg(
  evenOdd("M1 3h18v14H1zM2.8 4.8v10.4h14.4V4.8z") +
    '<path d="M4 14l4-5.5 3 3.5 2-2 3 4z"/><circle cx="13.6" cy="7.6" r="1.5"/>',
);

/** Bullseye. */
const PINS_ICON = svg(
  evenOdd(circle(10, 10, 9) + circle(10, 10, 7.2) + circle(10, 10, 5.2) + circle(10, 10, 3.4) + circle(10, 10, 1.6)),
);

/** USB trident. */
const SERIAL_ICON = svg(
  '<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">' +
    '<path d="M3.5 10H15.5"/><path d="M6.4 10l2.6-4.2h3"/><path d="M8.8 10l2.6 4.2h1.6"/></g>' +
    '<circle cx="3" cy="10" r="2"/><path d="M15 7.2L19 10l-4 2.8z"/>' +
    '<circle cx="13.2" cy="5.8" r="1.5"/><rect x="13" y="12.9" width="2.6" height="2.6"/>',
);

/** Stacked server rack. */
const CONTROL_ICON = svg(
  evenOdd(
    [1.8, 7.7, 13.6]
      .map(
        (y) =>
          `M2.5 ${y}h15a1 1 0 0 1 1 1v2.6a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-2.6a1 1 0 0 1 1-1z` +
          circle(15.2, y + 2.3, 1) +
          circle(12.3, y + 2.3, 1),
      )
      .join(""),
  ),
);

/** Ellipsis for the "more" rows. */
const MORE_ICON = svg('<circle cx="4" cy="10" r="2"/><circle cx="10" cy="10" r="2"/><circle cx="16" cy="10" r="2"/>');

const COLORS = {
  basic: "#1e90ff",
  input: "#d400d4",
  music: "#e63022",
  led: "#5c2d91",
  radio: "#e3008c",
  loops: "#00aa00",
  logic: "#00a4a6",
  variables: "#dc143c",
  math: "#9400d3",
  extensions: "#717171",
  advanced: "#00272b",
  functions: "#3455db",
  arrays: "#e65722",
  text: "#b8860b",
  game: "#007a4b",
  images: "#7600a8",
  pins: "#b22222",
  serial: "#002050",
  control: "#333333",
} as const;

function more(id: CategoryId, parent: keyof typeof COLORS & CategoryId, advanced = false): CategoryInfo {
  const info: CategoryInfo = { id, name: "more", color: COLORS[parent], icon: MORE_ICON, parent, kind: "blocks" };
  if (advanced) info.advanced = true;
  return info;
}

function advancedChild(id: keyof typeof COLORS & CategoryId, name: string, icon: string, kind: CategoryInfo["kind"] = "blocks"): CategoryInfo {
  return { id, name, color: COLORS[id], icon, parent: "advanced", advanced: true, kind };
}

/** Every toolbox row, in display order. "more" rows follow their parent. */
export const CATEGORIES: CategoryInfo[] = [
  { id: "basic", name: "Basic", color: COLORS.basic, icon: BASIC_ICON, kind: "blocks" },
  { id: "input", name: "Input", color: COLORS.input, icon: INPUT_ICON, kind: "blocks" },
  more("input_more", "input"),
  { id: "music", name: "Music", color: COLORS.music, icon: MUSIC_ICON, kind: "blocks" },
  { id: "led", name: "LED", color: COLORS.led, icon: LED_ICON, kind: "blocks" },
  more("led_more", "led"),
  { id: "radio", name: "Radio", color: COLORS.radio, icon: RADIO_ICON, kind: "blocks" },
  more("radio_more", "radio"),
  { id: "loops", name: "Loops", color: COLORS.loops, icon: LOOPS_ICON, kind: "blocks" },
  { id: "logic", name: "Logic", color: COLORS.logic, icon: LOGIC_ICON, kind: "blocks" },
  { id: "variables", name: "Variables", color: COLORS.variables, icon: VARIABLES_ICON, kind: "variables" },
  { id: "math", name: "Math", color: COLORS.math, icon: MATH_ICON, kind: "blocks" },
  { id: "extensions", name: "Extensions", color: COLORS.extensions, icon: EXTENSIONS_ICON, kind: "extensions" },
  { id: "advanced", name: "Advanced", color: COLORS.advanced, icon: ADVANCED_ICON, kind: "advanced" },
  advancedChild("functions", "Functions", FUNCTIONS_ICON, "functions"),
  advancedChild("arrays", "Arrays", ARRAYS_ICON),
  advancedChild("text", "Text", TEXT_ICON),
  advancedChild("game", "Game", GAME_ICON),
  more("game_more", "game", true),
  advancedChild("images", "Images", IMAGES_ICON),
  advancedChild("pins", "Pins", PINS_ICON),
  more("pins_more", "pins", true),
  advancedChild("serial", "Serial", SERIAL_ICON),
  more("serial_more", "serial", true),
  advancedChild("control", "Control", CONTROL_ICON),
  more("control_more", "control", true),
];

const BY_ID = new Map<CategoryId, CategoryInfo>(CATEGORIES.map((c) => [c.id, c]));

/** The category with this id. Every CategoryId has exactly one entry in CATEGORIES. */
export function getCategory(id: CategoryId): CategoryInfo {
  const info = BY_ID.get(id);
  if (!info) throw new Error(`Unknown toolbox category: ${id}`);
  return info;
}

/** The "more" row of a category, if it has one (e.g. "input" -> "input_more"). */
export function getMoreCategory(id: CategoryId): CategoryInfo | undefined {
  return CATEGORIES.find((c) => c.parent === id && c.name === "more");
}
