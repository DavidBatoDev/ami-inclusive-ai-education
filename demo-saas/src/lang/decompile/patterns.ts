/**
 * Catalog templates compiled into acorn patterns, for turning TypeScript back into blocks.
 * Every "$NAME" of a template becomes a placeholder: a value input binds any expression, a
 * statement input binds a statement list, a field binds a literal/enum member it accepts and a
 * variable field binds an identifier. Patterns are matched structurally against the parsed
 * program (positions and parenthesisation are ignored).
 */
import { parse } from "acorn";
import type * as A from "acorn";
import { ARROW_NAMES, BEATS, ICON_NAMES, NOTE_BY_FREQ, noteFreq } from "../../shared/microbit";
import { type ArgInfo, allBlockTypes, argsOf, outputCheckOf } from "../common/catalog";

export type Binding =
  | { kind: "value"; node: A.Expression }
  | { kind: "statements"; body: A.Statement[] }
  | { kind: "field"; value: string }
  | { kind: "variable"; name: string };

export type Bindings = Map<string, Binding>;

export interface Template {
  type: string;
  /** A statement (statement templates) or an expression (reporter templates). */
  pattern: A.Node;
  expression: boolean;
  /** Event/container blocks: only matched at the top level of the program. */
  topLevel: boolean;
  /** Field values implied by the template (custom blocks with several APIs). */
  fixedFields: Record<string, string>;
  args: Map<string, ArgInfo>;
}

/** A reporter whose code is a single dropdown value (DigitalPin.P0, Math.PI, ...). */
export interface FieldReporter {
  type: string;
  field: string;
}

interface TemplateIndex {
  byKey: Map<string, Template[]>;
  fieldReporters: Map<string, FieldReporter>;
}

/** Templates for "custom" blocks whose code is still a plain call. */
const EXTRA_TEMPLATES: { type: string; ts: string; fixedFields: Record<string, string> }[] = [
  {
    type: "input_on_pin_pressed",
    ts: "input.onPinPressed($NAME, function () {\n$HANDLER\n})",
    fixedFields: { EVENT: "TouchButtonEvent.Pressed" },
  },
];

const SKIP_KEYS = new Set(["start", "end", "loc", "range", "raw", "kind", "optional", "generator", "async", "sourceType"]);

function placeholderName(node: unknown, args: Map<string, ArgInfo>): string | null {
  if (!node || typeof node !== "object") return null;
  const n = node as { type?: string; name?: string };
  if (n.type !== "Identifier" || typeof n.name !== "string" || !n.name.startsWith("$")) return null;
  const name = n.name.slice(1);
  return args.has(name) ? name : null;
}

function statementPlaceholder(node: unknown, args: Map<string, ArgInfo>): string | null {
  if (!node || typeof node !== "object") return null;
  const n = node as { type?: string; expression?: unknown };
  if (n.type !== "ExpressionStatement") return null;
  const name = placeholderName(n.expression, args);
  return name && args.get(name)?.kind === "statement" ? name : null;
}

/** "basic.showNumber" -> "showNumber"; placeholders -> "*". */
function calleeName(callee: A.Node, args: Map<string, ArgInfo> | null): string {
  if (callee.type === "Identifier") {
    const id = callee as A.Identifier;
    if (args && placeholderName(id, args)) return "*";
    return id.name;
  }
  if (callee.type === "MemberExpression") {
    const m = callee as A.MemberExpression;
    if (!m.computed && m.property.type === "Identifier") return m.property.name;
  }
  return "?";
}

/** Lookup key of a pattern or a target node. */
export function nodeKey(node: A.Node, args: Map<string, ArgInfo> | null = null): string {
  let n: A.Node = node;
  if (n.type === "ExpressionStatement") n = (n as A.ExpressionStatement).expression;
  if (n.type === "CallExpression") return `call:${calleeName((n as A.CallExpression).callee, args)}`;
  if (n.type === "MemberExpression") {
    const m = n as A.MemberExpression;
    if (!m.computed && m.property.type === "Identifier") return `member:${m.property.name}`;
    return "member:[]";
  }
  if (n.type === "AssignmentExpression") return `assign:${(n as A.AssignmentExpression).operator}`;
  return n.type;
}

function compile(type: string, ts: string, fixedFields: Record<string, string>, topLevel: boolean): Template | null {
  const expression = outputCheckOf(type) !== undefined;
  const args = new Map(argsOf(type).map((a) => [a.name, a]));
  let program: A.Program;
  try {
    program = parse(expression ? `(${ts});` : `function __template__() {\nfor (;;) {\n${ts}\n}\n}`, {
      ecmaVersion: "latest",
      sourceType: "script",
    });
  } catch {
    return null;
  }
  let pattern: A.Node | undefined;
  if (expression) {
    const first = program.body[0];
    if (first?.type === "ExpressionStatement") pattern = first.expression;
  } else {
    const fn = program.body[0];
    if (fn?.type === "FunctionDeclaration") {
      const loop = fn.body.body[0];
      if (loop?.type === "ForStatement" && loop.body.type === "BlockStatement" && loop.body.body.length === 1) pattern = loop.body.body[0];
    }
  }
  if (!pattern) return null;
  return { type, pattern, expression, topLevel, fixedFields, args };
}

let index: TemplateIndex | null = null;

function buildIndex(): TemplateIndex {
  const byKey = new Map<string, Template[]>();
  const fieldReporters = new Map<string, FieldReporter>();
  const add = (template: Template): void => {
    const key = nodeKey(template.pattern, template.args);
    const list = byKey.get(key) ?? [];
    list.push(template);
    byKey.set(key, list);
  };
  for (const spec of allBlockTypes()) {
    if (spec.builtin || spec.ts === "custom") continue;
    const fieldOnly = /^\$([A-Z][A-Z0-9_]*)$/.exec(spec.ts.trim());
    if (fieldOnly) {
      const arg = argsOf(spec.type).find((a) => a.name === fieldOnly[1]);
      if (arg?.kind === "dropdown" && !spec.hidden) {
        for (const [, value] of arg.options ?? []) if (!fieldReporters.has(value)) fieldReporters.set(value, { type: spec.type, field: arg.name });
      }
      continue;
    }
    const template = compile(spec.type, spec.ts, {}, spec.topLevel === true);
    if (template) add(template);
  }
  for (const extra of EXTRA_TEMPLATES) {
    const template = compile(extra.type, extra.ts, extra.fixedFields, true);
    if (template) add(template);
  }
  return { byKey, fieldReporters };
}

function getIndex(): TemplateIndex {
  if (!index) index = buildIndex();
  return index;
}

/** Templates that could match `node` (same callee name / node shape), in catalog order. */
export function candidateTemplates(node: A.Node): Template[] {
  const { byKey } = getIndex();
  const key = nodeKey(node);
  const exact = byKey.get(key) ?? [];
  if (!key.startsWith("call:")) return exact;
  return [...exact, ...(byKey.get("call:*") ?? [])];
}

/** The reporter block whose dropdown value is exactly `value` ("DigitalPin.P0" -> pins_digital_pin). */
export function fieldReporter(value: string): FieldReporter | undefined {
  return getIndex().fieldReporters.get(value);
}

/* ------------------------------------------------------------------ */
/* Field values                                                        */
/* ------------------------------------------------------------------ */

/** Literal/enum text of an expression: "Button.A", "100", "-5", "true"; null for anything else. */
export function valueText(node: A.Node): string | null {
  switch (node.type) {
    case "Literal": {
      const v = (node as A.Literal).value;
      if (typeof v === "number" || typeof v === "boolean") return String(v);
      return v === null ? "null" : null;
    }
    case "UnaryExpression": {
      const u = node as A.UnaryExpression;
      if (u.operator === "-" && u.argument.type === "Literal" && typeof u.argument.value === "number") return `-${u.argument.value}`;
      return null;
    }
    case "Identifier":
      return (node as A.Identifier).name;
    case "MemberExpression": {
      const m = node as A.MemberExpression;
      if (m.computed || m.property.type !== "Identifier") return null;
      const head = valueText(m.object);
      return head ? `${head}.${m.property.name}` : null;
    }
    default:
      return null;
  }
}

function numericValue(node: A.Node): number | null {
  const text = valueText(node);
  if (text === null || !/^-?\d+(\.\d+)?(e[+-]?\d+)?$/i.test(text)) return null;
  return Number(text);
}

/** The value a field takes when its placeholder holds `node`, or null when the field cannot hold it. */
export function fieldValue(arg: ArgInfo, node: A.Node): string | null {
  const text = valueText(node);
  if (text === null) return null;
  switch (arg.fieldType) {
    case "field_dropdown":
      return (arg.options ?? []).some(([, v]) => v === text) ? text : null;
    case "field_icon": {
      const m = /^IconNames\.(\w+)$/.exec(text);
      return m && ICON_NAMES.includes(m[1] ?? "") ? text : null;
    }
    case "field_arrow": {
      const m = /^ArrowNames\.(\w+)$/.exec(text);
      return m && ARROW_NAMES.includes(m[1] ?? "") ? text : null;
    }
    case "field_beat": {
      const m = /^BeatFraction\.(\w+)$/.exec(text);
      return m && BEATS.some((b) => b.name === m[1]) ? text : null;
    }
    case "field_note": {
      const n = numericValue(node);
      if (n !== null) return n > 0 && NOTE_BY_FREQ[n] ? String(n) : null;
      const freq = text.startsWith("Note.") ? noteFreq(text) : 0;
      return freq > 0 ? String(freq) : null;
    }
    case "field_slider": {
      const n = numericValue(node);
      if (n === null || !Number.isInteger(n)) return null;
      if (arg.min !== undefined && n < arg.min) return null;
      if (arg.max !== undefined && n > arg.max) return null;
      return String(n);
    }
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Matching                                                            */
/* ------------------------------------------------------------------ */

interface MatchContext {
  args: Map<string, ArgInfo>;
  bindings: Bindings;
  textOf(node: A.Node): string;
}

function bind(ctx: MatchContext, name: string, target: unknown): boolean {
  const arg = ctx.args.get(name);
  if (!arg || !target || typeof target !== "object") return false;
  const node = target as A.Node;
  const previous = ctx.bindings.get(name);
  let binding: Binding;
  switch (arg.kind) {
    case "value":
      if (!/Expression$|^Identifier$|^Literal$|^TemplateLiteral$/.test(node.type)) return false;
      binding = { kind: "value", node: node as A.Expression };
      break;
    case "variable":
      if (node.type !== "Identifier") return false;
      binding = { kind: "variable", name: (node as A.Identifier).name };
      break;
    case "statement":
      return false;
    default: {
      const value = fieldValue(arg, node);
      if (value === null) return false;
      binding = { kind: "field", value };
      break;
    }
  }
  if (previous) {
    if (previous.kind === "value" && binding.kind === "value") return ctx.textOf(previous.node) === ctx.textOf(binding.node);
    if (previous.kind === "variable" && binding.kind === "variable") return previous.name === binding.name;
    if (previous.kind === "field" && binding.kind === "field") return previous.value === binding.value;
    return false;
  }
  ctx.bindings.set(name, binding);
  return true;
}

function isStatementNode(node: unknown): node is A.Statement {
  if (!node || typeof node !== "object") return false;
  const type = (node as { type?: unknown }).type;
  return typeof type === "string" && (/Statement$|Declaration$/.test(type));
}

function matchNode(p: unknown, t: unknown, ctx: MatchContext): boolean {
  if (p === null || p === undefined) return t === null || t === undefined;
  if (Array.isArray(p)) {
    if (!Array.isArray(t)) return false;
    const single = p.length === 1 ? statementPlaceholder(p[0], ctx.args) : null;
    if (single) {
      if (ctx.bindings.has(single)) return false;
      ctx.bindings.set(single, { kind: "statements", body: t as A.Statement[] });
      return true;
    }
    if (p.length !== t.length) return false;
    return p.every((item, i) => matchNode(item, t[i], ctx));
  }
  if (typeof p !== "object") return p === t;
  if (!t || typeof t !== "object") return false;
  const pn = p as Record<string, unknown> & { type?: string };
  const tn = t as Record<string, unknown> & { type?: string };

  const placeholder = placeholderName(pn, ctx.args);
  if (placeholder) return bind(ctx, placeholder, tn);

  // A braced body pattern also accepts a single unbraced statement.
  if (pn.type === "BlockStatement" && tn.type !== "BlockStatement" && isStatementNode(tn)) {
    const body = pn.body as unknown[];
    const single = body.length === 1 ? statementPlaceholder(body[0], ctx.args) : null;
    if (!single || ctx.bindings.has(single)) return false;
    ctx.bindings.set(single, { kind: "statements", body: [tn] });
    return true;
  }

  // `function () {}` callbacks also accept arrow functions with a block body.
  if (pn.type === "FunctionExpression" && tn.type === "ArrowFunctionExpression") {
    if ((tn.body as A.Node).type !== "BlockStatement") return false;
    return matchNode(pn.params, tn.params, ctx) && matchNode(pn.body, tn.body, ctx);
  }

  if (pn.type !== tn.type) return false;
  if (pn.type === "Literal") return pn.value === tn.value;
  for (const key of Object.keys(pn)) {
    if (SKIP_KEYS.has(key)) continue;
    // Arrow functions flag expression bodies with a boolean `expression`; statements hold a node there.
    if (key === "expression" && typeof pn[key] === "boolean") continue;
    if (key === "id" && pn.type === "FunctionExpression") continue;
    if (!matchNode(pn[key], tn[key], ctx)) return false;
  }
  return true;
}

/** Matches `target` against a template; returns the placeholder bindings or null. */
export function matchTemplate(template: Template, target: A.Node, textOf: (node: A.Node) => string): Bindings | null {
  const ctx: MatchContext = { args: template.args, bindings: new Map(), textOf };
  return matchNode(template.pattern, target, ctx) ? ctx.bindings : null;
}
