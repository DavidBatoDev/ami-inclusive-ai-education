/** Helpers shared by the custom block fields. */
import * as Blockly from "blockly/core";

/** Colour of a lit LED on a block or in a picker. */
export const LED_ON = "#ffffff";
/** Overlay used for unlit LEDs in previews (darkens whatever is behind it). */
export const LED_OFF_OVERLAY = "rgba(0, 0, 0, 0.28)";

/** Blends `colour` towards black by `amount` (0..1). Falls back to the input on parse errors. */
export function darken(colour: string, amount: number): string {
  return Blockly.utils.colour.blend("#000000", colour, amount) ?? colour;
}

/** Keeps only LED characters, mapping anything lit to '#', and pads/truncates to `length`. */
export function normalizeLeds(value: string, length: number): string {
  let out = "";
  for (const ch of value) {
    if (ch === "#" || ch === "1" || ch === "*") out += "#";
    else if (ch === "." || ch === "0") out += ".";
  }
  if (out.length < length) out += ".".repeat(length - out.length);
  return out.slice(0, length);
}

/**
 * An SVG data URI drawing an LED pattern ('#' on, '.' off) as rounded squares,
 * used for icon/arrow previews on blocks and in pickers.
 */
export function ledPatternDataUri(pattern: string, cols = 5, rows = 5): string {
  const cell = 4;
  const gap = 1.25;
  const size = (n: number) => n * cell + (n - 1) * gap;
  const width = size(cols);
  const height = size(rows);
  let rects = "";
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const on = pattern[y * cols + x] === "#";
      const fill = on ? LED_ON : LED_OFF_OVERLAY;
      rects += `<rect x="${(x * (cell + gap)).toFixed(2)}" y="${(y * (cell + gap)).toFixed(2)}" width="${cell}" height="${cell}" rx="0.8" fill="${fill}"/>`;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${rects}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Creates an SVG element with attributes, optionally appended to `parent`. */
export function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
  parent?: Element | null,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(Blockly.utils.dom.SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
  if (parent) parent.appendChild(el);
  return el;
}

/** Creates an HTML element with a class name and optional text. */
export function htmlEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  parent?: Element | null,
  text?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  if (parent) parent.appendChild(el);
  return el;
}

/** The block colour used for a field's popup: the parent's colour when the field sits on a shadow. */
export function popupColours(field: Blockly.Field): { primary: string; border: string } | null {
  const block = field.getSourceBlock();
  if (!(block instanceof Blockly.BlockSvg)) return null;
  const source = block.isShadow() ? block.getParent() ?? block : block;
  return { primary: source.getColour(), border: source.getColourTertiary() };
}

/** Pointer coordinates of an event, when it has any. */
export function eventPoint(e: Event | undefined): { x: number; y: number } | null {
  if (!e) return null;
  if (typeof PointerEvent !== "undefined" && e instanceof PointerEvent) return { x: e.clientX, y: e.clientY };
  if (e instanceof MouseEvent) return { x: e.clientX, y: e.clientY };
  return null;
}

/** Marks the DropDownDiv while one of our editors is open so CSS can restyle it. */
export function tagDropDown(className: string): void {
  const content = Blockly.DropDownDiv.getContentDiv();
  content.classList.add(className);
  content.parentElement?.classList.add(`${className}-host`);
}

/** Removes the classes added by `tagDropDown`. */
export function untagDropDown(className: string): void {
  const content = Blockly.DropDownDiv.getContentDiv();
  content.classList.remove(className);
  content.parentElement?.classList.remove(`${className}-host`);
}
