/**
 * Read-only views of the block catalog used by the code generators and the decompiler:
 * argument kinds per block type (including Blockly's built-in blocks), output types,
 * statement shapes, default field values and the shadow blocks each input may hold.
 */
import { BLOCKS, BLOCK_TYPES, getBlockSpec, splitPreset } from "../../blocks/catalog";
import type { BlockSpec, ShadowSpec } from "../../contracts";

export type ArgKind = "value" | "statement" | "dropdown" | "variable" | "custom" | "text" | "number" | "label";

export interface ArgInfo {
  name: string;
  kind: ArgKind;
  /** Blockly field type ("field_dropdown", "field_icon", ...), for fields. */
  fieldType?: string;
  /** Input type check ("Number", "String", ...), for value inputs. */
  check?: string | null;
  /** Dropdown options [label, value]. */
  options?: [string, string][];
  /** Initial value of custom/text/number fields, default name of variable fields. */
  initial?: string;
  /** Slider bounds. */
  min?: number;
  max?: number;
}

/* ------------------------------------------------------------------ */
/* Built-in Blockly blocks                                             */
/* ------------------------------------------------------------------ */

const COMPARE_OPS: [string, string][] = [
  ["=", "EQ"],
  ["≠", "NEQ"],
  ["<", "LT"],
  ["≤", "LTE"],
  [">", "GT"],
  ["≥", "GTE"],
];

const ARITHMETIC_OPS: [string, string][] = [
  ["+", "ADD"],
  ["-", "MINUS"],
  ["×", "MULTIPLY"],
  ["÷", "DIVIDE"],
  ["**", "POWER"],
];

/** Static arguments of Blockly's built-in blocks (dynamic inputs are handled by `inputNamesFor`). */
const BUILTIN_ARGS: Record<string, ArgInfo[]> = {
  logic_compare: [
    { name: "A", kind: "value", check: null },
    { name: "OP", kind: "dropdown", fieldType: "field_dropdown", options: COMPARE_OPS },
    { name: "B", kind: "value", check: null },
  ],
  logic_operation: [
    { name: "A", kind: "value", check: "Boolean" },
    {
      name: "OP",
      kind: "dropdown",
      fieldType: "field_dropdown",
      options: [
        ["and", "AND"],
        ["or", "OR"],
      ],
    },
    { name: "B", kind: "value", check: "Boolean" },
  ],
  logic_negate: [{ name: "BOOL", kind: "value", check: "Boolean" }],
  logic_boolean: [
    {
      name: "BOOL",
      kind: "dropdown",
      fieldType: "field_dropdown",
      options: [
        ["true", "TRUE"],
        ["false", "FALSE"],
      ],
    },
  ],
  math_number: [{ name: "NUM", kind: "number", fieldType: "field_number", initial: "0" }],
  math_arithmetic: [
    { name: "A", kind: "value", check: "Number" },
    { name: "OP", kind: "dropdown", fieldType: "field_dropdown", options: ARITHMETIC_OPS },
    { name: "B", kind: "value", check: "Number" },
  ],
  text: [{ name: "TEXT", kind: "text", fieldType: "field_input", initial: "" }],
  text_length: [{ name: "VALUE", kind: "value", check: "String" }],
  variables_get: [{ name: "VAR", kind: "variable", fieldType: "field_variable", initial: "item" }],
  variables_set: [
    { name: "VAR", kind: "variable", fieldType: "field_variable", initial: "item" },
    { name: "VALUE", kind: "value", check: null },
  ],
  math_change: [
    { name: "VAR", kind: "variable", fieldType: "field_variable", initial: "item" },
    { name: "DELTA", kind: "value", check: "Number" },
  ],
  procedures_defnoreturn: [
    { name: "NAME", kind: "text", fieldType: "field_input", initial: "doSomething" },
    { name: "STACK", kind: "statement" },
  ],
  procedures_defreturn: [
    { name: "NAME", kind: "text", fieldType: "field_input", initial: "doSomething" },
    { name: "STACK", kind: "statement" },
    { name: "RETURN", kind: "value", check: null },
  ],
  procedures_ifreturn: [
    { name: "CONDITION", kind: "value", check: "Boolean" },
    { name: "VALUE", kind: "value", check: null },
  ],
  procedures_callnoreturn: [],
  procedures_callreturn: [],
  controls_if: [],
  text_join: [],
  lists_create_with: [],
};

/** Output type of built-in blocks: a check string, null for untyped outputs. */
const BUILTIN_OUTPUT: Record<string, string | null> = {
  logic_compare: "Boolean",
  logic_operation: "Boolean",
  logic_negate: "Boolean",
  logic_boolean: "Boolean",
  math_number: "Number",
  math_arithmetic: "Number",
  text: "String",
  text_length: "Number",
  text_join: "String",
  lists_create_with: "Array",
  variables_get: null,
  procedures_callreturn: null,
};

/** Built-in statement blocks and whether they accept a following block. */
const BUILTIN_STATEMENTS: Record<string, boolean> = {
  controls_if: true,
  variables_set: true,
  math_change: true,
  procedures_callnoreturn: true,
  procedures_ifreturn: true,
};

/* ------------------------------------------------------------------ */
/* Arguments                                                           */
/* ------------------------------------------------------------------ */

function messageArgs(json: Record<string, unknown>): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  for (let i = 0; json[`message${i}`] !== undefined; i++) {
    const args = json[`args${i}`];
    if (Array.isArray(args)) out.push(...(args as Record<string, unknown>[]));
  }
  return out;
}

function toArgInfo(arg: Record<string, unknown>): ArgInfo | null {
  const name = typeof arg.name === "string" ? arg.name : "";
  const type = String(arg.type ?? "");
  if (!name) return null;
  switch (type) {
    case "input_value": {
      const check = arg.check;
      return { name, kind: "value", check: typeof check === "string" ? check : Array.isArray(check) ? String(check[0]) : null };
    }
    case "input_statement":
      return { name, kind: "statement" };
    case "input_dummy":
    case "input_end_row":
      return null;
    case "field_dropdown":
      return { name, kind: "dropdown", fieldType: type, options: (arg.options as [string, string][] | undefined) ?? [] };
    case "field_variable":
      return { name, kind: "variable", fieldType: type, initial: String(arg.variable ?? "item") };
    case "field_label":
    case "field_label_serializable":
      return { name, kind: "label", fieldType: type, initial: String(arg.text ?? "") };
    case "field_input":
      return { name, kind: "text", fieldType: type, initial: String(arg.text ?? "") };
    case "field_number":
      return { name, kind: "number", fieldType: type, initial: String(arg.value ?? 0) };
    default: {
      const info: ArgInfo = { name, kind: "custom", fieldType: type, initial: arg.value === undefined ? "" : String(arg.value) };
      if (typeof arg.min === "number") info.min = arg.min;
      if (typeof arg.max === "number") info.max = arg.max;
      return info;
    }
  }
}

const ARGS_CACHE = new Map<string, ArgInfo[]>();

/** Fields and inputs of a block type, in message order. Unknown types have none. */
export function argsOf(type: string): ArgInfo[] {
  const cached = ARGS_CACHE.get(type);
  if (cached) return cached;
  const builtin = BUILTIN_ARGS[type];
  let args: ArgInfo[];
  if (builtin) {
    args = builtin;
  } else {
    const spec = getBlockSpec(type);
    args = spec ? messageArgs(spec.json).map(toArgInfo).filter((a): a is ArgInfo => a !== null) : [];
  }
  ARGS_CACHE.set(type, args);
  return args;
}

/** One argument of a block type by name. */
export function argOf(type: string, name: string): ArgInfo | undefined {
  return argsOf(type).find((a) => a.name === name);
}

/** Names of the statement inputs of a block type. */
export function statementInputsOf(type: string): string[] {
  return argsOf(type)
    .filter((a) => a.kind === "statement")
    .map((a) => a.name);
}

/* ------------------------------------------------------------------ */
/* Shapes                                                              */
/* ------------------------------------------------------------------ */

export function specOf(type: string): BlockSpec | undefined {
  return getBlockSpec(type);
}

/** Event/container blocks that sit at the top level (on start, forever, on button..., functions). */
export function isContainerType(type: string): boolean {
  return getBlockSpec(type)?.topLevel === true;
}

/**
 * Output type of a block type: a check string ("Number", "String", "Boolean", "Array",
 * "Sprite", "Image", "Playable"), null for an untyped output, undefined for statement blocks.
 */
export function outputCheckOf(type: string): string | null | undefined {
  if (type in BUILTIN_OUTPUT) return BUILTIN_OUTPUT[type];
  const spec = getBlockSpec(type);
  if (!spec || spec.builtin) return undefined;
  if (!("output" in spec.json)) return undefined;
  const output = spec.json.output;
  if (typeof output === "string") return output;
  if (Array.isArray(output)) return output.length ? String(output[0]) : null;
  return null;
}

/** True for blocks that plug into a statement stack. */
export function isStatementType(type: string): boolean {
  if (type in BUILTIN_STATEMENTS) return true;
  const spec = getBlockSpec(type);
  if (!spec || spec.builtin) return false;
  return "previousStatement" in spec.json;
}

/** True when a statement block accepts a block after it (break, continue, return, reset do not). */
export function hasNextConnection(type: string): boolean {
  if (type in BUILTIN_STATEMENTS) return BUILTIN_STATEMENTS[type] ?? false;
  const spec = getBlockSpec(type);
  if (!spec || spec.builtin) return false;
  return "nextStatement" in spec.json;
}

/** The registration default of a field (dropdown: first option value). */
export function defaultFieldValue(type: string, name: string): string | null {
  const arg = argOf(type, name);
  if (!arg) return null;
  if (arg.kind === "dropdown") return arg.options?.[0]?.[1] ?? null;
  return arg.initial ?? null;
}

/**
 * Input names a block of `type` has given its mutation state (Blockly extraState), in the
 * order Blockly lays them out.
 */
export function inputNamesFor(type: string, extraState: Record<string, unknown> | null): string[] {
  const state = extraState ?? {};
  switch (type) {
    case "controls_if": {
      const elseIfs = typeof state.elseIfCount === "number" ? state.elseIfCount : 0;
      const names: string[] = [];
      for (let i = 0; i <= elseIfs; i++) names.push(`IF${i}`, `DO${i}`);
      if (state.hasElse === true) names.push("ELSE");
      return names;
    }
    case "text_join":
    case "lists_create_with": {
      const count = typeof state.itemCount === "number" ? state.itemCount : type === "text_join" ? 2 : 3;
      return Array.from({ length: count }, (_, i) => `ADD${i}`);
    }
    case "procedures_callnoreturn":
    case "procedures_callreturn": {
      const params = Array.isArray(state.params) ? state.params : [];
      return params.map((_, i) => `ARG${i}`);
    }
    case "procedures_defnoreturn":
      return state.hasStatements === false ? [] : ["STACK"];
    case "procedures_defreturn":
      return state.hasStatements === false ? ["RETURN"] : ["STACK", "RETURN"];
    default:
      return argsOf(type)
        .filter((a) => a.kind === "value" || a.kind === "statement")
        .map((a) => a.name);
  }
}

/* ------------------------------------------------------------------ */
/* Shadows                                                             */
/* ------------------------------------------------------------------ */

function collectShadowTypes(shadow: ShadowSpec, into: Set<string>): void {
  if (!shadow.block) into.add(shadow.type);
  for (const child of Object.values(shadow.inputs ?? {})) collectShadowTypes(child, into);
}

let shadowTypes: Set<string> | null = null;

/** Every block type the catalog ever uses as a shadow (math_number, text, sliders, playables, ...). */
export function shadowTypesSet(): Set<string> {
  if (shadowTypes) return shadowTypes;
  const set = new Set<string>(["math_number", "text", "logic_boolean"]);
  for (const spec of BLOCKS) {
    for (const shadow of Object.values(spec.shadows ?? {})) collectShadowTypes(shadow, set);
  }
  shadowTypes = set;
  return set;
}

const INPUT_SHADOWS = new Map<string, ShadowSpec[]>();

/**
 * Default blocks of an input across every catalog entry of the type (first = the
 * registration entry), without duplicates of one block type.
 */
export function inputShadows(type: string, input: string): ShadowSpec[] {
  const key = `${type}\u0000${input}`;
  const cached = INPUT_SHADOWS.get(key);
  if (cached) return cached;
  const out: ShadowSpec[] = [];
  const add = (shadow: ShadowSpec | undefined) => {
    if (shadow && !out.some((s) => s.type === shadow.type)) out.push(shadow);
  };
  for (const spec of BLOCKS) {
    if (spec.type === type) add(spec.shadows?.[input]);
  }
  // Hidden helper blocks (e.g. the playables inside "play") only carry their defaults as
  // shadows nested in their parent's spec.
  const visit = (shadow: ShadowSpec) => {
    if (!shadow.inputs) return;
    if (shadow.type === type) add(shadow.inputs[input]);
    for (const child of Object.values(shadow.inputs)) visit(child);
  };
  for (const spec of BLOCKS) {
    for (const shadow of Object.values(spec.shadows ?? {})) visit(shadow);
  }
  INPUT_SHADOWS.set(key, out);
  return out;
}

/** Preset field values of a shadow spec without the extraState preset. */
export function shadowFields(shadow: ShadowSpec): { fields: Record<string, unknown>; extraState: Record<string, unknown> | undefined } {
  return splitPreset(shadow.fields);
}

/** Every registered block type (one spec per type). */
export function allBlockTypes(): BlockSpec[] {
  return BLOCK_TYPES;
}
