/**
 * TypeScript -> blocks. Top-level statements that are not events or functions go into one
 * "on start" block placed where the first of them appears; event registrations become their
 * event blocks; anything without a block form becomes a grey code block holding its source.
 * Leading declarations with default values (`let count = 0`) are the declarations the block
 * editor writes for its variables, so they only declare the variable.
 */
import type * as A from "acorn";
import { SLIDER_TYPES } from "../../blocks/catalog";
import type { ShadowSpec } from "../../contracts";
import { NOTE_BY_FREQ } from "../../shared/microbit";
import { paramType } from "../common/analysis";
import { argOf, argsOf, hasNextConnection, inputShadows, outputCheckOf, shadowFields, shadowTypesSet } from "../common/catalog";
import { parseLedCells } from "../common/text";
import type { JsonVariableState, JsonWorkspaceState } from "../model";
import {
  type ParsedTs,
  annotationOf,
  jsText,
  lineRangeSource,
  lineSpan,
  statementSource,
  typeOnlyLineGroups,
} from "../ts/parse";
import { type DBlock, type DInput, asShadow, blockHeight, blockWidth, makeBlock, onlyShadowChildren, toJsonState } from "./ir";
import { type Bindings, type Template, candidateTemplates, fieldReporter, matchTemplate, valueText } from "./patterns";

export interface DecompileOptions {
  /** One "on start" block per run of consecutive top-level statements (keeps statement order). */
  splitOnStart?: boolean;
}

interface DStmt {
  block: DBlock;
  start: number;
  end: number;
  raw: boolean;
  node: A.Node | null;
}

type TopItem = { kind: "container"; block: DBlock; start: number } | { kind: "statement"; stmt: DStmt };

const SLIDER_TYPE_SET = new Set<string>(Object.values(SLIDER_TYPES));

/** The melody editor (field_melody) holds exactly 8 steps of these notes, "-" for a rest. */
const MELODY_STEPS = 8;
const MELODY_NOTES = new Set(["C", "D", "E", "F", "G", "A", "B", "C5", "-"]);

const COMPARE_OPS: Record<string, string> = {
  "==": "EQ",
  "===": "EQ",
  "!=": "NEQ",
  "!==": "NEQ",
  "<": "LT",
  "<=": "LTE",
  ">": "GT",
  ">=": "GTE",
};

const ARITHMETIC_OPS: Record<string, string> = { "+": "ADD", "-": "MINUS", "*": "MULTIPLY", "/": "DIVIDE", "**": "POWER" };

/** True when `node` contains a reference to the variable `name` (property names excluded). */
function mentions(node: unknown, name: string): boolean {
  if (!node || typeof node !== "object") return false;
  if (Array.isArray(node)) return node.some((child) => mentions(child, name));
  const n = node as A.Node & Record<string, unknown>;
  if (typeof n.type !== "string") return false;
  if (n.type === "Identifier") return (node as A.Identifier).name === name;
  if (n.type === "MemberExpression") {
    const m = node as A.MemberExpression;
    return mentions(m.object, name) || (m.computed && mentions(m.property, name));
  }
  if (n.type === "Property") {
    const p = node as A.Property;
    return (p.computed && mentions(p.key, name)) || mentions(p.value, name);
  }
  for (const key of Object.keys(n)) {
    if (key === "loc" || key === "start" || key === "end") continue;
    if (mentions(n[key], name)) return true;
  }
  return false;
}

/** Visits every AST node below `node` (including it). */
function walk(node: unknown, visit: (n: A.Node) => void): void {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit);
    return;
  }
  const n = node as A.Node & Record<string, unknown>;
  if (typeof n.type !== "string") return;
  visit(n);
  for (const key of Object.keys(n)) {
    if (key === "loc" || key === "start" || key === "end") continue;
    const child = n[key];
    if (child && typeof child === "object") walk(child, visit);
  }
}

function numericLiteral(node: A.Node): number | null {
  if (node.type === "Literal" && typeof (node as A.Literal).value === "number") return (node as A.Literal).value as number;
  if (node.type === "UnaryExpression") {
    const u = node as A.UnaryExpression;
    if (u.operator === "-" && u.argument.type === "Literal" && typeof u.argument.value === "number") return -u.argument.value;
  }
  return null;
}

function stringLiteral(node: A.Node): string | null {
  if (node.type === "Literal" && typeof (node as A.Literal).value === "string") return (node as A.Literal).value as string;
  if (node.type === "TemplateLiteral") {
    const t = node as A.TemplateLiteral;
    if (t.expressions.length === 0) return t.quasis.map((q) => q.value.cooked ?? "").join("");
  }
  return null;
}

function isDefaultInitializer(node: A.Expression | null | undefined): boolean {
  if (!node) return true;
  if (node.type === "Literal") return node.value === 0 || node.value === "" || node.value === false || node.value === null;
  if (node.type === "ArrayExpression") return node.elements.length === 0;
  return node.type === "Identifier" && node.name === "undefined";
}

/** Block output type check of a TypeScript type annotation. */
function typeToCheck(type: string | null): string | null {
  if (!type) return null;
  if (type === "number") return "Number";
  if (type === "string") return "String";
  if (type === "boolean") return "Boolean";
  if (type.endsWith("[]") || type.startsWith("Array<")) return "Array";
  if (type === "game.LedSprite") return "Sprite";
  if (type === "Image") return "Image";
  return null;
}

function compatible(check: string | null, output: string | null | undefined): boolean {
  if (output === undefined) return false;
  return !check || output === null || check === output;
}

class Decompiler {
  private readonly variables: JsonVariableState[] = [];
  private readonly varByName = new Map<string, JsonVariableState>();
  /** Known output type check of variables ("String", "Array", ...). */
  private readonly declTypes = new Map<string, string>();
  /** Top-level functions: name -> parameter names. */
  private readonly functions = new Map<string, string[]>();
  /** Every identifier the program declares or assigns. */
  private readonly knownNames = new Set<string>();
  private readonly idPrefix = Math.random().toString(36).slice(2, 8);
  private nextId = 0;

  constructor(
    private readonly src: ParsedTs,
    private readonly options: DecompileOptions,
  ) {}

  run(): JsonWorkspaceState {
    const program = this.src.program;
    this.prescan(program);
    const body = program.body as A.Statement[];
    let i = 0;
    while (i < body.length && this.isAutoDeclaration(body, i)) {
      this.declareAuto(body[i] as A.VariableDeclaration);
      i++;
    }

    const items: TopItem[] = [];
    for (; i < body.length; i++) {
      const node = body[i];
      if (!node) continue;
      const container = this.topContainer(node);
      if (container) items.push({ kind: "container", block: container, start: lineSpan(node)[0] });
      else for (const stmt of this.statement(node)) items.push({ kind: "statement", stmt });
    }
    for (const [a, b] of typeOnlyLineGroups(this.src, body.map(lineSpan))) {
      const stmt = this.rawRange(a, b);
      const at = items.findIndex((item) => (item.kind === "container" ? item.start : item.stmt.start) > a);
      items.splice(at < 0 ? items.length : at, 0, { kind: "statement", stmt });
    }

    const tops = this.assemble(items);
    this.layout(tops);
    return {
      blocks: { languageVersion: 0, blocks: tops.map(toJsonState) },
      variables: this.variables.map((v) => ({ ...v })),
    };
  }

  /* ---------------- program structure ---------------- */

  private assemble(items: TopItem[]): DBlock[] {
    const tops: DBlock[] = [];
    let onStart: { block: DBlock; stmts: DStmt[] } | null = null;
    const runs: { block: DBlock; stmts: DStmt[] }[] = [];
    for (const item of items) {
      if (item.kind === "container") {
        tops.push(item.block);
        if (this.options.splitOnStart) onStart = null;
        continue;
      }
      if (!onStart) {
        onStart = { block: makeBlock("basic_on_start"), stmts: [] };
        runs.push(onStart);
        tops.push(onStart.block);
      }
      onStart.stmts.push(item.stmt);
    }
    for (const run of runs) {
      const chain = this.chain(run.stmts);
      if (chain) run.block.inputs = { HANDLER: { block: chain } };
    }
    return tops;
  }

  private layout(tops: DBlock[]): void {
    let y = 20;
    for (let i = 0; i < tops.length; i++) {
      const block = tops[i];
      if (!block) continue;
      block.x = 20;
      block.y = y;
      let height = blockHeight(block);
      const next = tops[i + 1];
      if (block.type === "basic_on_start" && next?.type === "basic_forever") {
        next.x = 20 + blockWidth(block) + 40;
        next.y = y;
        height = Math.max(height, blockHeight(next));
        i++;
      }
      y += height + 30;
    }
  }

  private prescan(program: A.Program): void {
    for (const stmt of program.body) {
      if (stmt.type === "FunctionDeclaration") {
        this.functions.set(
          stmt.id.name,
          stmt.params.map((p) => (p.type === "Identifier" ? p.name : "")),
        );
      }
    }
    walk(program, (n) => {
      if (n.type === "VariableDeclarator") {
        const d = n as A.VariableDeclarator;
        if (d.id.type === "Identifier") this.knownNames.add(d.id.name);
      } else if (n.type === "FunctionDeclaration" || n.type === "FunctionExpression" || n.type === "ArrowFunctionExpression") {
        for (const p of (n as A.Function).params) if (p.type === "Identifier") this.knownNames.add(p.name);
      } else if (n.type === "AssignmentExpression") {
        const left = (n as A.AssignmentExpression).left;
        if (left.type === "Identifier") this.knownNames.add(left.name);
      } else if (n.type === "UpdateExpression") {
        const arg = (n as A.UpdateExpression).argument;
        if (arg.type === "Identifier") this.knownNames.add(arg.name);
      }
    });
  }

  /**
   * True when the leading declaration `body[index]` only declares its variables (the hoisted
   * `let x = 0` of a global): it has a default initializer and printing the program again would
   * hoist it. A declaration whose variable is never used again, or is next assigned by a plain
   * top-level `x = ...`, is the first "set" of on start instead and stays a block.
   */
  private isAutoDeclaration(body: A.Statement[], index: number): boolean {
    const node = body[index];
    if (node?.type !== "VariableDeclaration") return false;
    return node.declarations.every((d) => {
      if (d.id.type !== "Identifier" || !isDefaultInitializer(d.init)) return false;
      const init = d.init;
      if (!init || (init.type === "Literal" && init.value === null) || (init.type === "Identifier" && init.name === "undefined")) return true;
      const name = d.id.name;
      const first = body.slice(index + 1).find((stmt) => mentions(stmt, name));
      if (!first) return false;
      if (first.type === "ExpressionStatement" && first.expression.type === "AssignmentExpression") {
        const assign = first.expression;
        if (assign.operator === "=" && assign.left.type === "Identifier" && assign.left.name === name && !mentions(assign.right, name)) return false;
      }
      return true;
    });
  }

  private declareAuto(node: A.VariableDeclaration): void {
    for (const d of node.declarations) {
      if (d.id.type !== "Identifier") continue;
      this.variable(d.id.name);
      this.noteDeclType(d.id.name, d, d.init ?? null);
    }
  }

  private topContainer(node: A.Statement): DBlock | null {
    if (node.type === "FunctionDeclaration") return this.functionDeclaration(node);
    if (node.type !== "ExpressionStatement") return null;
    const best = this.bestMatch(
      candidateTemplates(node).filter((t) => t.topLevel && !t.expression),
      node,
    );
    return best ? this.fromTemplate(best.template, best.bindings) : null;
  }

  private functionDeclaration(node: A.FunctionDeclaration): DBlock | null {
    if (node.generator || node.async || node.params.some((p) => p.type !== "Identifier")) return null;
    const headerEnd = node.body.loc?.start.line ?? node.loc?.start.line ?? 1;
    const header = this.src.tsLines.slice((node.loc?.start.line ?? 1) - 1, headerEnd).join(" ");
    const params = (node.params as A.Identifier[]).map((p) => {
      const v = this.variable(p.name);
      const type = annotationOf(header, p.name) ?? paramType({ id: v.id, name: v.name, type: "" });
      const check = typeToCheck(type);
      if (check) this.declTypes.set(p.name, check);
      return { name: v.name, id: v.id, type };
    });
    const block = makeBlock("procedures_defnoreturn", { NAME: node.id.name });
    if (params.length > 0) block.extraState = { params };
    const stack = this.chain(this.statements(node.body.body));
    if (stack) block.inputs = { STACK: { block: stack } };
    return block;
  }

  /* ---------------- variables ---------------- */

  private variable(name: string): JsonVariableState {
    let v = this.varByName.get(name);
    if (!v) {
      v = { name, id: `${this.idPrefix}-v${++this.nextId}` };
      this.variables.push(v);
      this.varByName.set(name, v);
      this.knownNames.add(name);
    }
    return v;
  }

  private varField(name: string): { id: string } {
    return { id: this.variable(name).id };
  }

  /** Forgets variables created after `mark` (when a statement falls back to source code). */
  private rollbackVariables(mark: number): void {
    while (this.variables.length > mark) {
      const v = this.variables.pop();
      if (v) this.varByName.delete(v.name);
    }
  }

  private isVariableName(name: string): boolean {
    return this.knownNames.has(name) || this.varByName.has(name);
  }

  private noteDeclType(name: string, at: A.Node, init: A.Expression | null): void {
    if (this.declTypes.has(name)) return;
    const line = this.src.tsLines[(at.loc?.start.line ?? 1) - 1] ?? "";
    const check = typeToCheck(annotationOf(line, name)) ?? (init ? this.exprType(init) : null);
    if (check) this.declTypes.set(name, check);
  }

  /** Output check of an expression when it can be told from its shape. */
  private exprType(node: A.Node): string | null {
    switch (node.type) {
      case "Literal": {
        const v = (node as A.Literal).value;
        if (typeof v === "string") return "String";
        if (typeof v === "number") return "Number";
        if (typeof v === "boolean") return "Boolean";
        return null;
      }
      case "TemplateLiteral":
        return "String";
      case "ArrayExpression":
        return "Array";
      case "Identifier":
        return this.declTypes.get((node as A.Identifier).name) ?? null;
      case "UnaryExpression":
        return (node as A.UnaryExpression).operator === "!" ? "Boolean" : "Number";
      case "LogicalExpression":
        return "Boolean";
      case "BinaryExpression": {
        const b = node as A.BinaryExpression;
        if (b.operator in COMPARE_OPS) return "Boolean";
        if (b.operator === "+") {
          const left = this.exprType(b.left);
          const right = this.exprType(b.right);
          return left === "String" || right === "String" ? "String" : left === "Number" && right === "Number" ? "Number" : null;
        }
        return "Number";
      }
      case "MemberExpression": {
        const m = node as A.MemberExpression;
        if (!m.computed && m.property.type === "Identifier" && m.property.name === "length") return "Number";
        return null;
      }
      case "CallExpression": {
        const callee = (node as A.CallExpression).callee;
        if (callee.type === "MemberExpression" && !callee.computed && callee.property.type === "Identifier") {
          const method = callee.property.name;
          if (method === "split") return "Array";
          if (["charAt", "substr", "toString"].includes(method)) return "String";
        }
        return null;
      }
      default:
        return null;
    }
  }

  /* ---------------- statements ---------------- */

  private statements(nodes: A.Node[]): DStmt[] {
    return nodes.flatMap((n) => this.statement(n));
  }

  private raw(node: A.Node): DStmt[] {
    const [start, end] = lineSpan(node);
    return [{ block: makeBlock("typescript_statement", { CODE: statementSource(this.src, node) }), start, end, raw: true, node }];
  }

  private rawRange(start: number, end: number): DStmt {
    return { block: makeBlock("typescript_statement", { CODE: lineRangeSource(this.src, start, end) }), start, end, raw: true, node: null };
  }

  private statement(node: A.Node): DStmt[] {
    const [start, end] = lineSpan(node);
    const one = (block: DBlock | null): DStmt[] =>
      block ? [{ block, start, end, raw: block.type === "typescript_statement", node }] : this.raw(node);
    const s = node as A.Statement;
    switch (s.type) {
      case "EmptyStatement":
        return [];
      case "BlockStatement":
        return this.statements(s.body);
      case "VariableDeclaration":
        return this.declaration(s);
      case "ExpressionStatement":
        return one(this.expressionStatement(s));
      case "IfStatement":
        return one(this.ifStatement(s));
      case "ForStatement":
        return one(this.forStatement(s));
      case "ReturnStatement":
        return one(this.returnStatement(s));
      default:
        return one(this.templateStatement(s));
    }
  }

  /** Links statements into a stack, merging source-code statements that share lines. */
  private chain(stmts: DStmt[]): DBlock | null {
    const merged: DStmt[] = [];
    for (const s of stmts) {
      const prev = merged[merged.length - 1];
      if (prev && prev.raw && s.raw && s.start <= prev.end) {
        merged[merged.length - 1] = this.rawRange(prev.start, Math.max(prev.end, s.end));
        continue;
      }
      merged.push(s);
    }
    for (let i = 0; i < merged.length - 1; i++) {
      const cur = merged[i];
      if (cur && !hasNextConnection(cur.block.type)) {
        const replacement = cur.node ? this.raw(cur.node)[0] : undefined;
        if (replacement) merged[i] = replacement;
      }
    }
    for (let i = merged.length - 1; i > 0; i--) {
      const prev = merged[i - 1];
      const cur = merged[i];
      if (prev && cur) prev.block.next = cur.block;
    }
    return merged[0]?.block ?? null;
  }

  private body(node: A.Statement): DBlock | null {
    return this.chain(node.type === "BlockStatement" ? this.statements(node.body) : this.statement(node));
  }

  private declaration(node: A.VariableDeclaration): DStmt[] {
    if (node.declarations.some((d) => d.id.type !== "Identifier")) return this.raw(node);
    const mark = this.variables.length;
    const blocks: DBlock[] = [];
    for (const d of node.declarations) {
      const name = (d.id as A.Identifier).name;
      this.noteDeclType(name, d, d.init ?? null);
      const v = this.variable(name);
      if (!d.init) continue;
      const value = this.valueInput("variables_set", "VALUE", d.init);
      if (value.block?.type === "typescript_expression") {
        this.rollbackVariables(mark);
        return this.raw(node);
      }
      blocks.push(makeBlock("variables_set", { VAR: { id: v.id } }, { VALUE: value }));
    }
    const [start, end] = lineSpan(node);
    return blocks.map((block) => ({ block, start, end, raw: false, node }));
  }

  private expressionStatement(node: A.ExpressionStatement): DBlock | null {
    const e = node.expression;
    if (e.type === "AssignmentExpression" && e.left.type === "Identifier") return this.assignment(e.left.name, e.operator, e.right);
    if (e.type === "UpdateExpression" && e.argument.type === "Identifier") {
      const v = this.varField(e.argument.name);
      return makeBlock("math_change", { VAR: v }, { DELTA: { shadow: asShadow(makeBlock("math_number", { NUM: e.operator === "++" ? 1 : -1 })) } });
    }
    if (e.type === "CallExpression") {
      const call = this.userCall(e, "procedures_callnoreturn");
      if (call) return call;
      if (valueText(e.callee) === "basic.showLeds" && e.arguments.length === 1) {
        const text = stringLiteral(e.arguments[0] as A.Node);
        const leds = text === null ? null : parseLedCells(text, 25);
        if (leds) return makeBlock("basic_show_leds", { LEDS: leds });
      }
    }
    return this.templateStatement(node);
  }

  private assignment(name: string, operator: string, right: A.Expression): DBlock | null {
    if (operator === "=") {
      const v = this.varField(name);
      if (!this.declTypes.has(name)) {
        const check = this.exprType(right);
        if (check) this.declTypes.set(name, check);
      }
      return makeBlock("variables_set", { VAR: v }, { VALUE: this.valueInput("variables_set", "VALUE", right) });
    }
    if (operator === "+=") {
      const v = this.varField(name);
      return makeBlock("math_change", { VAR: v }, { DELTA: this.valueInput("math_change", "DELTA", right) });
    }
    if (operator === "-=") {
      const n = numericLiteral(right);
      if (n !== null) {
        const v = this.varField(name);
        return makeBlock("math_change", { VAR: v }, { DELTA: { shadow: asShadow(makeBlock("math_number", { NUM: -n })) } });
      }
    }
    const op = operator.slice(0, -1);
    const v = this.varField(name);
    const current = makeBlock("variables_get", { VAR: v });
    let value: DBlock | null = null;
    if (ARITHMETIC_OPS[op]) {
      value = makeBlock("math_arithmetic", { OP: ARITHMETIC_OPS[op] }, { A: { block: current }, B: this.valueInput("math_arithmetic", "B", right) });
    } else if (op === "%") {
      value = makeBlock("math_modulo", {}, { DIVIDEND: { block: current }, DIVISOR: this.valueInput("math_modulo", "DIVISOR", right) });
    }
    return value ? makeBlock("variables_set", { VAR: v }, { VALUE: { block: value } }) : null;
  }

  private ifStatement(node: A.IfStatement): DBlock {
    const inputs: Record<string, DInput> = {};
    let branch = 0;
    let cur: A.Statement | null | undefined = node;
    while (cur && cur.type === "IfStatement") {
      inputs[`IF${branch}`] = this.valueInput("controls_if", `IF${branch}`, cur.test);
      const body = this.body(cur.consequent);
      if (body) inputs[`DO${branch}`] = { block: body };
      branch++;
      cur = cur.alternate;
    }
    const hasElse = !!cur;
    if (cur) {
      const body = this.body(cur);
      if (body) inputs.ELSE = { block: body };
    }
    const block = makeBlock("controls_if", {}, inputs);
    const extraState: Record<string, unknown> = {};
    if (branch > 1) extraState.elseIfCount = branch - 1;
    if (hasElse) extraState.hasElse = true;
    if (Object.keys(extraState).length > 0) block.extraState = extraState;
    return block;
  }

  /** `for (let i = 0; i < n; i++)`: repeat when the counter is unused, otherwise "for i from 0 to n - 1". */
  private forStatement(node: A.ForStatement): DBlock | null {
    const init = node.init;
    const decl = init?.type === "VariableDeclaration" && init.declarations.length === 1 ? init.declarations[0] : null;
    if (!decl || decl.id.type !== "Identifier" || !decl.init || numericLiteral(decl.init) !== 0) return this.templateStatement(node);
    const name = decl.id.name;
    const test = node.test;
    if (!test || test.type !== "BinaryExpression" || test.left.type !== "Identifier" || test.left.name !== name) return this.templateStatement(node);
    const update = node.update;
    const increments =
      (update?.type === "UpdateExpression" && update.operator === "++" && update.argument.type === "Identifier" && update.argument.name === name) ||
      (update?.type === "AssignmentExpression" &&
        update.operator === "+=" &&
        update.left.type === "Identifier" &&
        update.left.name === name &&
        numericLiteral(update.right) === 1);
    if (!increments) return this.templateStatement(node);
    const bound = test.right;
    if (test.operator === "<" && !mentions(node.body, name)) {
      const times = this.valueInput("loops_repeat", "TIMES", bound);
      const body = this.body(node.body);
      return makeBlock("loops_repeat", {}, { TIMES: times, ...(body ? { DO: { block: body } } : {}) });
    }
    if (test.operator !== "<" && test.operator !== "<=") return this.templateStatement(node);
    const v = this.varField(name);
    let to: DInput;
    if (test.operator === "<=") to = this.valueInput("loops_for", "TO", bound);
    else {
      const n = numericLiteral(bound);
      to =
        n !== null
          ? { shadow: asShadow(makeBlock("math_number", { NUM: n - 1 })) }
          : {
              block: makeBlock(
                "math_arithmetic",
                { OP: "MINUS" },
                { A: this.valueInput("math_arithmetic", "A", bound), B: { shadow: asShadow(makeBlock("math_number", { NUM: 1 })) } },
              ),
              shadow: asShadow(makeBlock("math_number", { NUM: 4 })),
            };
    }
    const body = this.body(node.body);
    return makeBlock("loops_for", { VAR: v }, { TO: to, ...(body ? { DO: { block: body } } : {}) });
  }

  private returnStatement(node: A.ReturnStatement): DBlock {
    if (!node.argument) return makeBlock("functions_return");
    return makeBlock("functions_return", {}, { RETURN_VALUE: this.valueInput("functions_return", "RETURN_VALUE", node.argument) });
  }

  private templateStatement(node: A.Node): DBlock | null {
    const best = this.bestMatch(
      candidateTemplates(node).filter((t) => !t.expression && !t.topLevel),
      node,
    );
    return best ? this.fromTemplate(best.template, best.bindings) : null;
  }

  /* ---------------- templates ---------------- */

  private bestMatch(candidates: Template[], node: A.Node): { template: Template; bindings: Bindings } | null {
    let best: { template: Template; bindings: Bindings } | null = null;
    let bestScore = -Infinity;
    for (const template of candidates) {
      const bindings = matchTemplate(template, node, (n) => jsText(this.src, n));
      if (!bindings) continue;
      let score = 0;
      for (const [name, binding] of bindings) {
        if (binding.kind !== "value") continue;
        const check = template.args.get(name)?.check ?? null;
        const type = this.exprType(binding.node);
        if (check && type) score += check === type ? 1 : -5;
      }
      if (score > bestScore) {
        best = { template, bindings };
        bestScore = score;
      }
    }
    return best;
  }

  private fromTemplate(template: Template, bindings: Bindings): DBlock {
    const fields: Record<string, unknown> = { ...template.fixedFields };
    const inputs: Record<string, DInput> = {};
    for (const arg of argsOf(template.type)) {
      const binding = bindings.get(arg.name);
      if (!binding) {
        if (arg.kind === "value") {
          const fallback = this.defaultShadow(template.type, arg.name);
          if (fallback) inputs[arg.name] = { shadow: fallback };
        }
        continue;
      }
      switch (binding.kind) {
        case "field":
          fields[arg.name] = arg.fieldType === "field_slider" ? Number(binding.value) : binding.value;
          break;
        case "variable":
          fields[arg.name] = this.varField(binding.name);
          if (!this.declTypes.has(binding.name)) {
            this.declTypes.set(binding.name, arg.name === "RECEIVEDSTRING" || arg.name === "NAME" ? "String" : "Number");
          }
          break;
        case "value":
          inputs[arg.name] = this.valueInput(template.type, arg.name, binding.node);
          break;
        case "statements": {
          const chain = this.chain(this.statements(binding.body));
          if (chain) inputs[arg.name] = { block: chain };
          break;
        }
      }
    }
    return makeBlock(template.type, fields, inputs);
  }

  /* ---------------- values ---------------- */

  private inputCheck(type: string, input: string): string | null {
    const check = argOf(type, input)?.check;
    if (check !== undefined) return check;
    return /^IF\d+$/.test(input) && type === "controls_if" ? "Boolean" : null;
  }

  private shadowFromSpec(spec: ShadowSpec): DBlock {
    const { fields, extraState } = shadowFields(spec);
    const inputs: Record<string, DInput> = {};
    for (const [name, child] of Object.entries(spec.inputs ?? {})) {
      if (!child.block) inputs[name] = { shadow: this.shadowFromSpec(child) };
    }
    const block = asShadow(makeBlock(spec.type, fields, inputs));
    if (extraState) block.extraState = extraState;
    return block;
  }

  private defaultShadow(type: string, input: string): DBlock | null {
    const spec = inputShadows(type, input).find((s) => !s.block);
    return spec ? this.shadowFromSpec(spec) : null;
  }

  /** A literal as the shadow block the input expects (slider, time picker, note, number, text, boolean). */
  private literalShadow(node: A.Node, specs: ShadowSpec[]): DBlock | null {
    const n = numericLiteral(node);
    if (n !== null) {
      for (const spec of specs) {
        if (SLIDER_TYPE_SET.has(spec.type)) {
          const arg = argOf(spec.type, "SLIDER");
          if (Number.isInteger(n) && (arg?.min === undefined || n >= arg.min) && (arg?.max === undefined || n <= arg.max)) {
            return asShadow(makeBlock(spec.type, { SLIDER: n }));
          }
        } else if (spec.type === "basic_time_picker") {
          if ((argOf(spec.type, "MS")?.options ?? []).some(([, v]) => v === String(n))) return asShadow(makeBlock(spec.type, { MS: String(n) }));
        } else if (spec.type === "music_note") {
          if (NOTE_BY_FREQ[n]) return asShadow(makeBlock(spec.type, { NOTE: String(n) }));
        }
      }
      return asShadow(makeBlock("math_number", { NUM: n }));
    }
    const s = stringLiteral(node);
    if (s !== null) return asShadow(makeBlock("text", { TEXT: s }));
    if (node.type === "Literal" && typeof (node as A.Literal).value === "boolean") {
      return asShadow(makeBlock("logic_boolean", { BOOL: (node as A.Literal).value ? "TRUE" : "FALSE" }));
    }
    return null;
  }

  /** What goes into value input `input` of a `type` block for the expression `node`. */
  private valueInput(type: string, input: string, node: A.Node): DInput {
    const check = this.inputCheck(type, input);
    const specs = inputShadows(type, input).filter((s) => !s.block);
    if (node.type === "Literal" && (node as A.Literal).value === null && specs.length === 0 && !check) return {};
    let candidate = this.literalShadow(node, specs) ?? this.expression(node);
    if (!compatible(check, outputCheckOf(candidate.type))) candidate = this.rawExpression(node);
    if (candidate.shadow) return { shadow: candidate };
    if (specs.some((s) => s.type === candidate.type) && shadowTypesSet().has(candidate.type) && onlyShadowChildren(candidate)) {
      return { shadow: asShadow(candidate) };
    }
    const fallback = specs[0] ? this.shadowFromSpec(specs[0]) : null;
    return fallback ? { block: candidate, shadow: fallback } : { block: candidate };
  }

  private rawExpression(node: A.Node): DBlock {
    return makeBlock("typescript_expression", { CODE: jsText(this.src, node) });
  }

  private expression(node: A.Node): DBlock {
    const e = node as A.Expression;
    switch (e.type) {
      case "Literal":
        if (typeof e.value === "number") return makeBlock("math_number", { NUM: e.value });
        if (typeof e.value === "string") return makeBlock("text", { TEXT: e.value });
        if (typeof e.value === "boolean") return makeBlock("logic_boolean", { BOOL: e.value ? "TRUE" : "FALSE" });
        return this.rawExpression(e);
      case "TemplateLiteral": {
        const s = stringLiteral(e);
        return s === null ? this.rawExpression(e) : makeBlock("text", { TEXT: s });
      }
      case "Identifier":
        return this.isVariableName(e.name) ? makeBlock("variables_get", { VAR: this.varField(e.name) }) : this.rawExpression(e);
      case "UnaryExpression": {
        const n = numericLiteral(e);
        if (n !== null) return makeBlock("math_number", { NUM: n });
        if (e.operator === "!") return makeBlock("logic_negate", {}, { BOOL: this.valueInput("logic_negate", "BOOL", e.argument) });
        if (e.operator === "-") {
          return makeBlock(
            "math_arithmetic",
            { OP: "MINUS" },
            { A: { shadow: asShadow(makeBlock("math_number", { NUM: 0 })) }, B: this.valueInput("math_arithmetic", "B", e.argument) },
          );
        }
        return this.rawExpression(e);
      }
      case "BinaryExpression":
        return this.binary(e);
      case "LogicalExpression":
        if (e.operator === "??") return this.rawExpression(e);
        return makeBlock(
          "logic_operation",
          { OP: e.operator === "&&" ? "AND" : "OR" },
          { A: this.valueInput("logic_operation", "A", e.left), B: this.valueInput("logic_operation", "B", e.right) },
        );
      case "ArrayExpression": {
        if (e.elements.some((el) => !el || el.type === "SpreadElement")) return this.rawExpression(e);
        const inputs: Record<string, DInput> = {};
        e.elements.forEach((el, i) => {
          if (el && el.type !== "SpreadElement") inputs[`ADD${i}`] = this.valueInput("lists_create_with", `ADD${i}`, el);
        });
        const block = makeBlock("lists_create_with", {}, inputs);
        block.extraState = { itemCount: e.elements.length };
        return block;
      }
      case "MemberExpression":
        if (!e.computed && e.property.type === "Identifier" && e.property.name === "length" && this.exprType(e.object) === "String") {
          return makeBlock("text_length", {}, { VALUE: this.valueInput("text_length", "VALUE", e.object) });
        }
        break;
      case "CallExpression": {
        const custom = this.customCall(e);
        if (custom) return custom;
        break;
      }
      default:
        break;
    }
    const best = this.bestMatch(
      candidateTemplates(e).filter((t) => t.expression),
      e,
    );
    if (best) return this.fromTemplate(best.template, best.bindings);
    const text = valueText(e);
    const reporter = text ? fieldReporter(text) : undefined;
    if (reporter && text) return makeBlock(reporter.type, { [reporter.field]: text });
    return this.rawExpression(e);
  }

  private binary(e: A.BinaryExpression): DBlock {
    const left = e.left as A.Expression;
    if (e.operator === "+") return this.plus(e);
    if (e.operator === "/" && numericLiteral(e.right) === 180 && left.type === "BinaryExpression" && left.operator === "*" && valueText(left.right) === "Math.PI") {
      return makeBlock("math_degrees_to_radians", {}, { VALUE: this.valueInput("math_degrees_to_radians", "VALUE", left.left) });
    }
    const arithmetic = ARITHMETIC_OPS[e.operator];
    if (arithmetic) return this.arithmetic(arithmetic, left, e.right);
    if (e.operator === "%") {
      return makeBlock(
        "math_modulo",
        {},
        { DIVIDEND: this.valueInput("math_modulo", "DIVIDEND", left), DIVISOR: this.valueInput("math_modulo", "DIVISOR", e.right) },
      );
    }
    const compare = COMPARE_OPS[e.operator];
    if (compare) {
      return makeBlock("logic_compare", { OP: compare }, { A: this.valueInput("logic_compare", "A", left), B: this.valueInput("logic_compare", "B", e.right) });
    }
    return this.rawExpression(e);
  }

  private arithmetic(op: string, left: A.Node, right: A.Node): DBlock {
    return makeBlock(
      "math_arithmetic",
      { OP: op },
      { A: this.valueInput("math_arithmetic", "A", left), B: this.valueInput("math_arithmetic", "B", right) },
    );
  }

  /**
   * A `+` chain: a text join as soon as a string literal takes part (numbers added before the
   * first string stay one arithmetic item), otherwise arithmetic. A leading "" only forces
   * concatenation and is dropped.
   */
  private plus(e: A.BinaryExpression): DBlock {
    const ops: A.Expression[] = [];
    const nodes: A.BinaryExpression[] = [];
    let cur: A.Expression = e;
    while (cur.type === "BinaryExpression" && cur.operator === "+") {
      ops.unshift(cur.right);
      nodes.unshift(cur);
      cur = cur.left as A.Expression;
    }
    ops.unshift(cur);
    const k = ops.findIndex((op) => stringLiteral(op) !== null);
    if (k < 0) return this.arithmetic("ADD", e.left, e.right);
    let items: A.Expression[] = k <= 1 ? ops : [nodes[k - 2] as A.Expression, ...ops.slice(k)];
    if (items.length >= 2 && stringLiteral(items[0] as A.Node) === "") items = items.slice(1);
    const inputs: Record<string, DInput> = {};
    items.forEach((item, i) => {
      inputs[`ADD${i}`] = this.valueInput("text_join", `ADD${i}`, item);
    });
    const block = makeBlock("text_join", {}, inputs);
    block.extraState = { itemCount: items.length };
    return block;
  }

  private userCall(e: A.CallExpression, type: "procedures_callnoreturn" | "procedures_callreturn"): DBlock | null {
    if (e.callee.type !== "Identifier") return null;
    const params = this.functions.get(e.callee.name);
    if (!params || e.arguments.length > params.length || e.arguments.some((a) => a.type === "SpreadElement")) return null;
    const inputs: Record<string, DInput> = {};
    e.arguments.forEach((arg, i) => {
      inputs[`ARG${i}`] = this.valueInput(type, `ARG${i}`, arg as A.Expression);
    });
    const block = makeBlock(type, {}, inputs);
    block.extraState = { name: e.callee.name, params };
    return block;
  }

  private customCall(e: A.CallExpression): DBlock | null {
    const user = this.userCall(e, "procedures_callreturn");
    if (user) return user;
    const callee = valueText(e.callee);
    const first = e.arguments[0];
    if ((callee === "images.createImage" || callee === "images.createBigImage") && e.arguments.length === 1 && first) {
      const big = callee === "images.createBigImage";
      const text = stringLiteral(first);
      const leds = text === null ? null : parseLedCells(text, big ? 50 : 25);
      if (leds) return makeBlock(big ? "images_create_big_image" : "images_create_image", { LEDS: leds });
    }
    if (callee === "music.stringPlayable" && e.arguments.length === 2 && first) {
      const melody = stringLiteral(first);
      const tempo = e.arguments[1];
      const steps = melody?.trim().split(/\s+/) ?? [];
      if (melody !== null && steps.length === MELODY_STEPS && steps.every((s) => MELODY_NOTES.has(s)) && tempo && tempo.type !== "SpreadElement") {
        return makeBlock(
          "music_string_playable",
          { MELODY: melody.trim() },
          { TEMPO: this.valueInput("music_string_playable", "TEMPO", tempo) },
        );
      }
    }
    return null;
  }
}

/** Decompiles a parsed program into a Blockly JSON workspace state. */
export function decompile(parsed: ParsedTs, options: DecompileOptions = {}): JsonWorkspaceState {
  return new Decompiler(parsed, options).run();
}
