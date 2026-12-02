/**
 * Python <-> TypeScript name tables built from the block catalog: API functions whose names
 * do not follow the plain snake_case <-> camelCase rule (serial.redirect_to_usb, abs, str ...)
 * and enum members (IconNames.SMALL_HEART -> IconNames.SmallHeart).
 */
import { BLOCKS, pyValue } from "../../blocks/catalog";
import { ARROW_NAMES, BEATS, ICON_NAMES, NOTES } from "../../shared/microbit";
import { snakeToCamel } from "../common/text";

/** Called names in a template that start with an identifier ("basic.showNumber", "randint"). */
function calledNames(template: string, keyword: string): string[] {
  const out: string[] = [];
  for (const m of template.matchAll(/(^|[^\w$.])([A-Za-z_][\w]*(?:\.[A-Za-z_][\w]*)*)\s*\(/g)) {
    const name = m[2] ?? "";
    const before = template.slice(0, m.index + (m[1]?.length ?? 0));
    if (name === keyword || /\b(def|function)\s*$/.test(before)) continue;
    out.push(name);
  }
  return out;
}

let functionMap: Map<string, string> | null = null;
let enumMap: Map<string, string> | null = null;

/** Python function name -> TypeScript name, for names the generic rule gets wrong. */
export function pyFunctionMap(): Map<string, string> {
  if (functionMap) return functionMap;
  const map = new Map<string, string>();
  for (const spec of BLOCKS) {
    if (spec.ts === "custom" || spec.py === "custom") continue;
    const ts = calledNames(spec.ts, "function");
    const py = calledNames(spec.py, "def");
    if (ts.length !== py.length) continue;
    py.forEach((p, i) => {
      const t = ts[i];
      if (t && snakeToCamel(p) !== t && !map.has(p)) map.set(p, t);
    });
  }
  functionMap = map;
  return map;
}

/** Python enum member ("Gesture.LOGO_UP") -> TypeScript member ("Gesture.LogoUp"). */
export function pyEnumMap(): Map<string, string> {
  if (enumMap) return enumMap;
  const map = new Map<string, string>();
  const add = (ts: string): void => {
    const py = pyValue(ts);
    if (py !== ts && !map.has(py)) map.set(py, ts);
  };
  for (const spec of BLOCKS) {
    for (let i = 0; spec.json[`message${i}`] !== undefined; i++) {
      const args = spec.json[`args${i}`];
      if (!Array.isArray(args)) continue;
      for (const arg of args as Record<string, unknown>[]) {
        if (arg.type === "field_dropdown" && Array.isArray(arg.options)) {
          for (const option of arg.options as [string, string][]) add(option[1]);
        }
      }
    }
  }
  for (const name of ICON_NAMES) add(`IconNames.${name}`);
  for (const name of ARROW_NAMES) add(`ArrowNames.${name}`);
  for (const beat of BEATS) add(`BeatFraction.${beat.name}`);
  for (const note of NOTES) add(`Note.${note.name}`);
  enumMap = map;
  return map;
}
