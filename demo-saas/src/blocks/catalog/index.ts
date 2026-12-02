/**
 * Block catalog: every toolbox block, in flyout order, as pure data (no Blockly import).
 *
 * RULES for the blocks editor (registration, flyouts) and the language module (codegen)
 *
 * 1. Same type, several flyout entries. A flyout may list one block type more than once with
 *    different presets (math_arithmetic + - × ÷, logic_compare = / <, controls_if with and
 *    without else, music_play with a melody / tone / built-in melody / sound, variables_set
 *    presets in Arrays and Game). `BLOCKS` keeps every entry in toolbox order; registration
 *    uses the FIRST entry of each type (`BLOCK_TYPES`), which also gives the block its colour
 *    (e.g. variables_set is red everywhere because Variables comes before Arrays/Game).
 *    `flyoutEntries(category)` returns the entries of one flyout, duplicates included.
 *
 * 2. Presets. `spec.fields` holds preset field values for the flyout copy of the block.
 *    The key `__extraState` (EXTRA_STATE_KEY) is not a field: it is the Blockly extraState to
 *    load into that block (e.g. { hasElse: true }, { itemCount: 2 }, { name: "doSomething" }).
 *    The same applies to `ShadowSpec.fields`. Use `splitPreset()` to separate the two.
 *    Variable fields are given in Blockly's serialization form: { VAR: { name: "list" } }.
 *    `ShadowSpec.block === true` means a real block (e.g. the "list" variable reporter or an
 *    "array of" block), otherwise a shadow.
 *
 * 3. Custom fields (CustomFieldType in contracts.ts) carry their initial value in `value`:
 *    { type: "field_icon", name: "ICON", value: "IconNames.Heart" }; field_slider also has
 *    min, max, precision. Values: field_leds 25 chars and field_leds_big 50 chars of '#'/'.',
 *    rows top to bottom; field_icon "IconNames.X"; field_arrow "ArrowNames.X"; field_note a
 *    frequency string ("262"); field_melody space separated notes, "-" = rest (8 steps);
 *    field_beat "BeatFraction.X"; field_slider a number.
 *
 * 4. Templates (`ts` / `py`). "$NAME" is replaced by the code of input or field NAME:
 *    - value inputs: the generated expression; when a placeholder is immediately followed by
 *      "." or "[" it is a member receiver ("$LIST.length", "$TEXT.split(...)") and must be
 *      generated at ORDER.MEMBER (parenthesised if looser). Arguments inside call parentheses
 *      use ORDER.NONE. Blocks whose output is an operator expression are "custom".
 *    - fields: the raw field value. Dropdown values are already TypeScript expressions
 *      ("Button.A"); for Python convert them with `pyValue()` ("Gesture.LogoUp" ->
 *      "Gesture.LOGO_UP", "true" -> "True"). Variable fields give the variable name.
 *    - statement inputs ("$HANDLER", "$DO") always sit alone on their line: replace that
 *      line with the body indented one level (4 spaces); an empty Python body is "pass".
 *    - "custom": hand-written in src/lang; the exact TS and Python output is documented in
 *      a comment next to each such spec.
 *    - Python event templates with a fixed handler name ("def on_forever():") need a numeric
 *      suffix when the name is already taken (on_forever, on_forever2, ...). Events whose
 *      handler name depends on a dropdown are "custom" (see `pyEnumSuffix()`).
 *    - `order` names a src/lang ORDER constant (ATOMIC, MEMBER, FUNCTION_CALL, MODULUS, ...);
 *      default FUNCTION_CALL.
 *
 * 5. Hidden specs (`hidden: true`) are registered and decompilable but never shown in a
 *    flyout or search: shadow helpers (sliders, time picker, playables, serial delimiters,
 *    game_create_sprite), procedures_defreturn/callreturn/ifreturn and the grey
 *    typescript_statement / typescript_expression raw-code blocks.
 *
 * 6. Dynamic flyouts. "variables" starts with a "Make a Variable..." button, then
 *    variables_get / variables_set / math_change templates the editor instantiates per
 *    workspace variable (MakeCode shows one reporter per variable, then set/change for the
 *    first one; only the button while there are no variables). "functions" starts with a
 *    "Make a Function..." button, then procedures_defnoreturn / procedures_callnoreturn /
 *    functions_return templates ("call <name>" per defined function).
 */
import type { BlockSpec, CategoryId, ShadowSpec } from "../../contracts";
import { getCategory } from "../categories";
import { ARRAYS_BLOCKS } from "./arrays";
import { BASIC_BLOCKS } from "./basic";
import { CODE_BLOCKS } from "./code";
import { CONTROL_BLOCKS, CONTROL_MORE_BLOCKS } from "./control";
import { FUNCTIONS_BLOCKS } from "./functions";
import { GAME_BLOCKS, GAME_MORE_BLOCKS } from "./game";
import { type BlockArg, type CatalogBlockSpec, EXTRA_STATE_KEY, camelToWords } from "./helpers";
import { IMAGES_BLOCKS } from "./images";
import { INPUT_BLOCKS, INPUT_MORE_BLOCKS } from "./input";
import { LED_BLOCKS, LED_MORE_BLOCKS } from "./led";
import { LOGIC_BLOCKS } from "./logic";
import { LOOPS_BLOCKS } from "./loops";
import { MATH_BLOCKS } from "./math";
import { MUSIC_BLOCKS } from "./music";
import { PINS_BLOCKS, PINS_MORE_BLOCKS } from "./pins";
import { RADIO_BLOCKS, RADIO_MORE_BLOCKS } from "./radio";
import { SERIAL_BLOCKS, SERIAL_MORE_BLOCKS } from "./serial";
import { TEXT_BLOCKS } from "./text";
import { VARIABLES_BLOCKS } from "./variables";

export type { CatalogBlockSpec } from "./helpers";
export { EXTRA_STATE_KEY, SLIDER_TYPES } from "./helpers";

/** Every catalog entry in toolbox order, duplicates of a type included (see rule 1). */
export const BLOCKS: CatalogBlockSpec[] = [
  ...BASIC_BLOCKS,
  ...INPUT_BLOCKS,
  ...INPUT_MORE_BLOCKS,
  ...MUSIC_BLOCKS,
  ...LED_BLOCKS,
  ...LED_MORE_BLOCKS,
  ...RADIO_BLOCKS,
  ...RADIO_MORE_BLOCKS,
  ...LOOPS_BLOCKS,
  ...LOGIC_BLOCKS,
  ...VARIABLES_BLOCKS,
  ...MATH_BLOCKS,
  ...FUNCTIONS_BLOCKS,
  ...ARRAYS_BLOCKS,
  ...TEXT_BLOCKS,
  ...GAME_BLOCKS,
  ...GAME_MORE_BLOCKS,
  ...IMAGES_BLOCKS,
  ...PINS_BLOCKS,
  ...PINS_MORE_BLOCKS,
  ...SERIAL_BLOCKS,
  ...SERIAL_MORE_BLOCKS,
  ...CONTROL_BLOCKS,
  ...CONTROL_MORE_BLOCKS,
  ...CODE_BLOCKS,
];

/** One spec per block type (the first entry of each type): register these with Blockly. */
export const BLOCK_TYPES: BlockSpec[] = (() => {
  const seen = new Set<string>();
  return BLOCKS.filter((spec) => {
    if (seen.has(spec.type)) return false;
    seen.add(spec.type);
    return true;
  });
})();

const BY_TYPE = new Map<string, BlockSpec>(BLOCK_TYPES.map((spec) => [spec.type, spec]));

/** The registration spec of a block type, or undefined for unknown types. */
export function getBlockSpec(type: string): BlockSpec | undefined {
  return BY_TYPE.get(type);
}

/** Colour of a block type (its registration category's colour). */
export function getBlockColor(type: string): string | undefined {
  const spec = BY_TYPE.get(type);
  return spec ? getCategory(spec.category).color : undefined;
}

/* ------------------------------------------------------------------ */
/* Flyouts                                                             */
/* ------------------------------------------------------------------ */

export const MAKE_VARIABLE_LABEL = "Make a Variable...";
export const MAKE_FUNCTION_LABEL = "Make a Function...";

export type FlyoutEntry =
  /** Group heading ("Melody", "micro:bit (V2)"): white bold text with a dotted underline. */
  | { kind: "label"; text: string }
  /** Flyout button; CREATE_VARIABLE opens "New variable name:", CREATE_FUNCTION the "Edit Function" dialog. */
  | { kind: "button"; text: string; callbackKey: "CREATE_VARIABLE" | "CREATE_FUNCTION" }
  | { kind: "block"; spec: CatalogBlockSpec };

/**
 * The flyout of one category, in order: group headings are emitted whenever the group
 * changes, the dynamic categories start with their button (rule 6), hidden specs are left out.
 * "extensions" and "advanced" have no flyout (empty list).
 */
export function flyoutEntries(categoryId: CategoryId): FlyoutEntry[] {
  const entries: FlyoutEntry[] = [];
  if (categoryId === "variables") {
    entries.push({ kind: "button", text: MAKE_VARIABLE_LABEL, callbackKey: "CREATE_VARIABLE" });
  } else if (categoryId === "functions") {
    entries.push({ kind: "button", text: MAKE_FUNCTION_LABEL, callbackKey: "CREATE_FUNCTION" });
  }
  let group: string | undefined;
  for (const spec of BLOCKS) {
    if (spec.category !== categoryId || spec.hidden) continue;
    if (spec.group && spec.group !== group) entries.push({ kind: "label", text: spec.group });
    group = spec.group;
    entries.push({ kind: "block", spec });
  }
  return entries;
}

/** Separates real field presets from the `__extraState` preset (rule 2). */
export function splitPreset(fields: Record<string, unknown> | undefined): {
  fields: Record<string, unknown>;
  extraState: Record<string, unknown> | undefined;
} {
  const out: Record<string, unknown> = {};
  let extraState: Record<string, unknown> | undefined;
  for (const [key, value] of Object.entries(fields ?? {})) {
    if (key === EXTRA_STATE_KEY) {
      if (value && typeof value === "object") extraState = value as Record<string, unknown>;
    } else {
      out[key] = value;
    }
  }
  return { fields: out, extraState };
}

/* ------------------------------------------------------------------ */
/* Blockly message overrides (MakeCode wording for built-in blocks)    */
/* ------------------------------------------------------------------ */

/**
 * Assign into Blockly.Msg before the workspace is created. Every key is a standard Blockly
 * message except PROCEDURES_CALL_PREFIX, the word the editor prints before a function name
 * on call blocks ("call doSomething").
 */
export const BLOCKLY_MSG_OVERRIDES: Record<string, string> = {
  // Logic
  CONTROLS_IF_MSG_IF: "if",
  CONTROLS_IF_MSG_THEN: "then",
  CONTROLS_IF_MSG_ELSE: "else",
  CONTROLS_IF_MSG_ELSEIF: "else if",
  CONTROLS_IF_TOOLTIP_1: "Run code if a condition is true.",
  CONTROLS_IF_TOOLTIP_2: "Run code if a condition is true, otherwise run the code in else.",
  CONTROLS_IF_TOOLTIP_3: "Run the first branch whose condition is true.",
  CONTROLS_IF_TOOLTIP_4: "Run the first branch whose condition is true, otherwise run the code in else.",
  LOGIC_BOOLEAN_TRUE: "true",
  LOGIC_BOOLEAN_FALSE: "false",
  LOGIC_BOOLEAN_TOOLTIP: "Returns either true or false.",
  LOGIC_OPERATION_AND: "and",
  LOGIC_OPERATION_OR: "or",
  LOGIC_NEGATE_TITLE: "not %1",
  LOGIC_COMPARE_TOOLTIP_EQ: "Return true if both inputs equal each other.",
  // Variables
  VARIABLES_DEFAULT_NAME: "item",
  VARIABLES_SET: "set %1 to %2",
  VARIABLES_SET_TOOLTIP: "Sets the value of a variable.",
  VARIABLES_GET_TOOLTIP: "Get the value of a variable.",
  MATH_CHANGE_TITLE: "change %1 by %2",
  MATH_CHANGE_TOOLTIP: "Change the value of the variable by the given amount.",
  NEW_VARIABLE: MAKE_VARIABLE_LABEL,
  NEW_VARIABLE_TITLE: "New variable name:",
  RENAME_VARIABLE: "Rename variable...",
  RENAME_VARIABLE_TITLE: "Rename all '%1' variables to:",
  DELETE_VARIABLE: "Delete the \"%1\" variable",
  DELETE_VARIABLE_CONFIRMATION: "Delete %1 uses of the \"%2\" variable?",
  VARIABLE_ALREADY_EXISTS: "A variable named '%1' already exists.",
  // Math
  MATH_ADDITION_SYMBOL: "+",
  MATH_SUBTRACTION_SYMBOL: "-",
  MATH_MULTIPLICATION_SYMBOL: "×",
  MATH_DIVISION_SYMBOL: "÷",
  MATH_POWER_SYMBOL: "**",
  MATH_NUMBER_TOOLTIP: "A number.",
  // Text and arrays
  TEXT_TEXT_TOOLTIP: "A piece of text.",
  TEXT_JOIN_TITLE_CREATEWITH: "join",
  TEXT_JOIN_TOOLTIP: "Joins multiple pieces of text together.",
  TEXT_LENGTH_TITLE: "length of %1",
  TEXT_LENGTH_TOOLTIP: "Returns the number of letters (including spaces) in the text.",
  LISTS_CREATE_WITH_INPUT_WITH: "array of",
  LISTS_CREATE_WITH_TOOLTIP: "Creates an array with some values.",
  LISTS_CREATE_EMPTY_TITLE: "empty array",
  // Functions
  PROCEDURES_DEFNORETURN_TITLE: "function",
  PROCEDURES_DEFRETURN_TITLE: "function",
  PROCEDURES_DEFNORETURN_PROCEDURE: "doSomething",
  PROCEDURES_DEFRETURN_PROCEDURE: "doSomething",
  PROCEDURES_DEFNORETURN_DO: "",
  PROCEDURES_DEFRETURN_DO: "",
  PROCEDURES_DEFRETURN_RETURN: "return",
  PROCEDURES_BEFORE_PARAMS: "",
  PROCEDURES_CALL_BEFORE_PARAMS: "",
  PROCEDURES_DEFNORETURN_TOOLTIP: "Define a function that you can call from anywhere in your program.",
  PROCEDURES_CALLNORETURN_TOOLTIP: "Run the code in the function '%1'.",
  PROCEDURES_CREATE_DO: "Create 'call %1'",
  PROCEDURES_HIGHLIGHT_DEF: "Highlight Function Definition",
  PROCEDURES_CALL_PREFIX: "call",
  // Workspace and block context menus
  UNDO: "Undo",
  REDO: "Redo",
  ADD_COMMENT: "Add Comment",
  REMOVE_COMMENT: "Remove Comment",
  DUPLICATE_BLOCK: "Duplicate",
  DELETE_BLOCK: "Delete Block",
  DELETE_X_BLOCKS: "Delete %1 Blocks",
  DELETE_ALL_BLOCKS: "Delete all %1 blocks?",
  CLEAN_UP: "Format Code",
  COLLAPSE_BLOCK: "Collapse Block",
  COLLAPSE_ALL: "Collapse Blocks",
  EXPAND_BLOCK: "Expand Block",
  EXPAND_ALL: "Expand Blocks",
  DISABLE_BLOCK: "Disable Block",
  ENABLE_BLOCK: "Enable Block",
  HELP: "Help",
};

/* ------------------------------------------------------------------ */
/* Python value helpers                                                */
/* ------------------------------------------------------------------ */

function upperSnake(member: string): string {
  return member.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toUpperCase();
}

const ENUM_MEMBER = /^((?:[A-Za-z_$][\w$]*\.)*)([A-Z][\w$]*)\.([A-Z][\w$]*)$/;

/**
 * Converts a dropdown value (a TypeScript expression) to MakeCode Python:
 * enum members become UPPER_SNAKE ("IconNames.SmallHeart" -> "IconNames.SMALL_HEART",
 * "music.PlaybackMode.UntilDone" -> "music.PlaybackMode.UNTIL_DONE"), booleans are
 * capitalised; anything else ("Math.sqrt", "soundExpression.giggle", "100") is unchanged.
 */
export function pyValue(ts: string): string {
  if (ts === "true") return "True";
  if (ts === "false") return "False";
  const m = ENUM_MEMBER.exec(ts);
  if (!m) return ts;
  const [, ns = "", enumName = "", member = ""] = m;
  return `${ns}${enumName}.${upperSnake(member)}`;
}

/**
 * Lower snake-case suffix of an enum value, used to name Python event handlers the way
 * MakeCode does: "Button.AB" -> "ab", "Gesture.LogoUp" -> "logo_up", "TouchPin.P0" -> "p0".
 */
export function pyEnumSuffix(ts: string): string {
  const member = ts.slice(ts.lastIndexOf(".") + 1);
  return upperSnake(member).toLowerCase();
}

/* ------------------------------------------------------------------ */
/* Text, search and JavaScript-mode snippets                           */
/* ------------------------------------------------------------------ */

function jsonMessages(json: Record<string, unknown>): string[] {
  const out: string[] = [];
  for (let i = 0; typeof json[`message${i}`] === "string"; i++) out.push(json[`message${i}`] as string);
  return out;
}

function jsonArgs(json: Record<string, unknown>): BlockArg[] {
  const out: BlockArg[] = [];
  for (let i = 0; json[`message${i}`] !== undefined; i++) {
    const args = json[`args${i}`];
    if (Array.isArray(args)) out.push(...(args as BlockArg[]));
  }
  return out;
}

function optionLabel(arg: BlockArg, value: unknown): string | undefined {
  const options = arg.options as [string, string][] | undefined;
  if (!options || options.length === 0) return undefined;
  return (options.find((o) => o[1] === value) ?? options[0])?.[0];
}

/**
 * The block's visible words as shown in its flyout, value inputs left out and dropdowns at
 * their flyout value: "show number", "on button A pressed", "on shake", "square root".
 * Built-ins (no JSON messages) use their snippet ("if then", "set item to").
 */
export function blockText(spec: BlockSpec): string {
  const messages = jsonMessages(spec.json);
  if (messages.length === 0) return spec.snippet ?? spec.type;
  const presets = spec.fields ?? {};
  const parts = messages.map((message, i) => {
    const args = (spec.json[`args${i}`] as BlockArg[] | undefined) ?? [];
    return message.replace(/%(\d+)/g, (_whole, n: string) => {
      const arg = args[Number(n) - 1];
      if (arg?.type === "field_dropdown") return optionLabel(arg, presets[String(arg.name)]) ?? " ";
      return " ";
    });
  });
  const text = parts.join(" ").replace(/\s+/g, " ").trim();
  return text || (spec.snippet ?? spec.type);
}

/**
 * Visible flyout entries matching every word of `query` (block words, snippet, description
 * start and category name), best matches first: block text starting with the query, then
 * block text containing it, then the rest, each in toolbox order.
 */
export function searchBlocks(query: string): CatalogBlockSpec[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const words = q.split(/\s+/);
  const ranked: { spec: CatalogBlockSpec; rank: number; index: number }[] = [];
  BLOCKS.forEach((spec, index) => {
    if (spec.hidden) return;
    const text = blockText(spec).toLowerCase();
    const haystack = `${text} ${(spec.snippet ?? "").toLowerCase()} ${getCategory(spec.category).name.toLowerCase()} ${spec.type.replace(/_/g, " ")}`;
    if (!words.every((w) => haystack.includes(w))) return;
    const rank = text.startsWith(q) ? 0 : text.includes(q) ? 1 : 2;
    ranked.push({ spec, rank, index });
  });
  return ranked.sort((a, b) => a.rank - b.rank || a.index - b.index).map((r) => r.spec);
}

const KEYWORDS = new Set(["if", "for", "while", "function", "return", "switch"]);

function calledFunction(source: string): string | undefined {
  for (const m of source.matchAll(/([A-Za-z_][\w]*)\s*\(/g)) {
    if (!KEYWORDS.has(m[1] ?? "")) return m[1];
  }
  return undefined;
}

/**
 * Splits `spec.snippet` into the call name and its parameter words, for the coloured
 * signature button of the JavaScript-mode flyout ("show number" + ["value"]). The name is
 * the called function in words; snippets that do not start with it are all name.
 */
export function snippetParts(spec: CatalogBlockSpec): { name: string; params: string[] } {
  const snippet = spec.snippet ?? blockText(spec);
  const words = snippet.split(" ");
  const source = spec.builtin ? "" : spec.ts !== "custom" ? spec.ts : spec.code ?? "";
  const fn = calledFunction(source);
  if (fn) {
    const fnWords = camelToWords(fn).split(" ");
    const head = words.slice(0, fnWords.length).map((w) => w.toLowerCase());
    if (fnWords.length < words.length && fnWords.every((w, i) => w === head[i])) {
      return { name: words.slice(0, fnWords.length).join(" "), params: words.slice(fnWords.length) };
    }
  }
  return { name: snippet, params: [] };
}

function fieldDefault(spec: BlockSpec, name: string, fields: Record<string, unknown>): string | undefined {
  const preset = fields[name];
  if (preset !== undefined) {
    if (preset && typeof preset === "object" && "name" in preset) return String((preset as { name: unknown }).name);
    return String(preset);
  }
  const arg = jsonArgs(spec.json).find((a) => a.name === name);
  if (!arg) return undefined;
  switch (arg.type) {
    case "field_dropdown": {
      const options = arg.options as [string, string][] | undefined;
      return options?.[0]?.[1];
    }
    case "field_variable":
      return String(arg.variable ?? "item");
    case "input_value": {
      const check = arg.check;
      if (check === "Number") return "0";
      if (check === "String") return "\"\"";
      if (check === "Boolean") return "false";
      if (check === "Array") return "[]";
      return "null";
    }
    default:
      return arg.value !== undefined ? String(arg.value) : undefined;
  }
}

function shadowCode(shadow: ShadowSpec): string {
  const fields = shadow.fields ?? {};
  switch (shadow.type) {
    case "math_number":
      return String(fields.NUM ?? 0);
    case "text":
      return JSON.stringify(String(fields.TEXT ?? ""));
    case "logic_boolean":
      return fields.BOOL === "TRUE" ? "true" : "false";
    case "variables_get": {
      const v = fields.VAR;
      return v && typeof v === "object" && "name" in v ? String((v as { name: unknown }).name) : "item";
    }
    case "lists_create_with":
      return `[${Object.values(shadow.inputs ?? {}).map(shadowCode).join(", ")}]`;
    default: {
      const spec = BY_TYPE.get(shadow.type) as CatalogBlockSpec | undefined;
      if (!spec) return "null";
      return fillTemplate(spec, spec.ts === "custom" ? spec.code ?? "null" : spec.ts, fields, shadow.inputs ?? {});
    }
  }
}

function fillTemplate(
  spec: BlockSpec,
  template: string,
  fields: Record<string, unknown>,
  shadows: Record<string, ShadowSpec>,
): string {
  const statements = new Set(
    jsonArgs(spec.json)
      .filter((a) => a.type === "input_statement")
      .map((a) => `$${String(a.name)}`),
  );
  return template
    .split("\n")
    .map((line) => (statements.has(line) ? "    " : line))
    .join("\n")
    .replace(/\$([A-Z][A-Z_0-9]*)/g, (whole, name: string) => {
      const shadow = shadows[name];
      if (shadow) return shadowCode(shadow);
      return fieldDefault(spec, name, fields) ?? whole;
    });
}

/**
 * The TypeScript the JavaScript-mode flyout inserts for an entry: `spec.code` when given,
 * otherwise `ts` filled with the flyout defaults ("basic.showNumber(0)",
 * "basic.forever(function () {\n    \n})").
 */
export function snippetCode(spec: CatalogBlockSpec): string {
  if (spec.code !== undefined) return spec.code;
  if (spec.ts === "custom") return "";
  return fillTemplate(spec, spec.ts, splitPreset(spec.fields).fields, spec.shadows ?? {});
}
