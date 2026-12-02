/**
 * Builders shared by the catalog files. Pure data helpers: no Blockly import.
 *
 * Conventions used by every catalog file (also documented in ./index.ts):
 *  - Custom field args always carry their initial value under the `value` key
 *    (`{ type: "field_icon", name: "ICON", value: "IconNames.Heart" }`).
 *  - `fields.__extraState` (on a BlockSpec or a ShadowSpec) is not a field: it is the
 *    Blockly extraState to apply to that block (mutator presets such as an if/else or a
 *    two-item array).
 */
import type { BlockSpec, ShadowSpec } from "../../contracts";

/** A catalog entry. `code` is the TypeScript the JavaScript-mode snippet flyout inserts. */
export interface CatalogBlockSpec extends BlockSpec {
  /**
   * Source inserted when the snippet is clicked/dragged in JavaScript mode.
   * When omitted it is derived from `ts` and the flyout defaults (see `snippetCode` in ./index.ts).
   */
  code?: string;
}

/** Key inside `fields` that holds a Blockly extraState preset instead of a field value. */
export const EXTRA_STATE_KEY = "__extraState";

/** One entry of a Blockly JSON `argsN` array. */
export type BlockArg = Record<string, unknown>;

/** Dropdown options: [visible label, value]. Values are exact TypeScript expressions. */
export type DropdownOptions = [string, string][];

/* ------------------------------------------------------------------ */
/* Shadows                                                             */
/* ------------------------------------------------------------------ */

/** Number shadow (Blockly `math_number`, field NUM). */
export function num(value: number): ShadowSpec {
  return { type: "math_number", fields: { NUM: value } };
}

/** Text shadow (Blockly `text`, field TEXT). */
export function txt(value: string): ShadowSpec {
  return { type: "text", fields: { TEXT: value } };
}

/** Boolean shadow (Blockly `logic_boolean`, field BOOL = "TRUE" | "FALSE"). */
export function bool(value: boolean): ShadowSpec {
  return { type: "logic_boolean", fields: { BOOL: value ? "TRUE" : "FALSE" } };
}

/**
 * A real (non-shadow) variable reporter, e.g. the "list" in "length of array list".
 * The VAR value uses Blockly's variable-field serialization ({ name }).
 */
export function variable(name: string): ShadowSpec {
  return { type: "variables_get", fields: { VAR: { name } }, block: true };
}

/** Slider ranges with their own hidden shadow block type (see math.ts). */
export type SliderRange = "0..1" | "0..4" | "0..180" | "0..255" | "0..1023";

export const SLIDER_TYPES: Record<SliderRange, string> = {
  "0..1": "math_number_minmax_0_1",
  "0..4": "math_number_minmax",
  "0..180": "math_number_minmax_0_180",
  "0..255": "math_number_minmax_0_255",
  "0..1023": "math_number_minmax_0_1023",
};

/** Number shadow whose editor is a slider popup over `range` (field SLIDER). */
export function slider(value: number, range: SliderRange): ShadowSpec {
  return { type: SLIDER_TYPES[range], fields: { SLIDER: value } };
}

/** Millisecond picker shadow ("100 ▾") used by pause and every-interval (field MS). */
export function timePicker(ms: 100 | 200 | 500 | 1000 | 2000): ShadowSpec {
  return { type: "basic_time_picker", fields: { MS: String(ms) } };
}

/** A real `lists_create_with` block ("array of ...") holding the given shadows. */
export function arrayOf(items: ShadowSpec[]): ShadowSpec {
  const inputs: Record<string, ShadowSpec> = {};
  items.forEach((item, i) => {
    inputs[`ADD${i}`] = item;
  });
  return {
    type: "lists_create_with",
    block: true,
    fields: { [EXTRA_STATE_KEY]: { itemCount: items.length } },
    inputs,
  };
}

/* ------------------------------------------------------------------ */
/* JSON args                                                           */
/* ------------------------------------------------------------------ */

export function input(name: string, check?: string | string[]): BlockArg {
  return check === undefined ? { type: "input_value", name } : { type: "input_value", name, check };
}

export function statement(name: string): BlockArg {
  return { type: "input_statement", name };
}

export function dropdown(name: string, options: DropdownOptions): BlockArg {
  return { type: "field_dropdown", name, options };
}

export function variableField(name: string, defaultName: string): BlockArg {
  return { type: "field_variable", name, variable: defaultName };
}

/** A custom field (see CustomFieldType in contracts.ts) with its initial value. */
export function customField(type: string, name: string, value: string | number, extra: BlockArg = {}): BlockArg {
  return { type, name, value, ...extra };
}

/* ------------------------------------------------------------------ */
/* Block shapes (Blockly JSON without type/colour)                     */
/* ------------------------------------------------------------------ */

function withArgs(index: number, message: string, args: BlockArg[]): Record<string, unknown> {
  const out: Record<string, unknown> = { [`message${index}`]: message };
  if (args.length > 0) out[`args${index}`] = args;
  return out;
}

/** A stackable statement block on one line. */
export function statementJson(message: string, args: BlockArg[] = [], opts: { inline?: boolean; next?: boolean } = {}): Record<string, unknown> {
  const json: Record<string, unknown> = {
    ...withArgs(0, message, args),
    inputsInline: opts.inline ?? true,
    previousStatement: null,
  };
  if (opts.next !== false) json.nextStatement = null;
  return json;
}

/** A reporter (round), boolean (hexagon) or untyped output block. */
export function reporterJson(message: string, args: BlockArg[], output: string | null, opts: { inline?: boolean } = {}): Record<string, unknown> {
  return {
    ...withArgs(0, message, args),
    inputsInline: opts.inline ?? true,
    output,
  };
}

/** A top-level event block: title line, then a statement input (default HANDLER). */
export function eventJson(message: string, args: BlockArg[] = [], handler = "HANDLER"): Record<string, unknown> {
  return {
    ...withArgs(0, message, args),
    ...withArgs(1, "%1", [statement(handler)]),
    inputsInline: true,
  };
}

/**
 * A C-shaped statement block (loops, run in background): title line, then a statement
 * input preceded by `armLabel` (MakeCode prints "do" for loops).
 */
export function containerJson(message: string, args: BlockArg[], body: string, armLabel = ""): Record<string, unknown> {
  return {
    ...withArgs(0, message, args),
    ...withArgs(1, armLabel ? `${armLabel} %1` : "%1", [statement(body)]),
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  };
}

/** Finalises a spec: fills `json.tooltip` from `description` for non-builtin blocks. */
export function def(spec: CatalogBlockSpec): CatalogBlockSpec {
  if (!spec.builtin && spec.json.tooltip === undefined) {
    spec.json = { ...spec.json, tooltip: spec.description };
  }
  return spec;
}

/** Splits CamelCase into lowercase words: "LogoUp" -> "logo up". */
export function camelToWords(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
}
