/**
 * Python -> TypeScript (MakeCode dialect). Event handlers passed to a registration call are
 * written back inline (`def on_forever(): ...` + `basic.forever(on_forever)` becomes
 * `basic.forever(function () {...})`), snake_case APIs become camelCase, UPPER_SNAKE enum
 * members become their TypeScript names, globals get one `let` declaration.
 */
import { paramType } from "../common/analysis";
import { INDENT, indent, snakeToCamel } from "../common/text";
import { ORDER, type Side, wrap } from "../order";
import type { PyExpr, PyModule, PyParam, PyStmt } from "./ast";
import { pyEnumMap, pyFunctionMap } from "./names";
import { parsePython } from "./parser";
import { PySyntaxError } from "./tokenizer";

type Expr = [code: string, order: number];
type DefStmt = Extract<PyStmt, { kind: "def" }>;

interface Scope {
  /** Names visible as locals (parameters and declared variables). */
  declared: Set<string>;
  /** Names the function declared `global`. */
  globals: Set<string>;
}

const BINARY: Record<string, number> = {
  "+": ORDER.ADDITION,
  "-": ORDER.SUBTRACTION,
  "*": ORDER.MULTIPLICATION,
  "/": ORDER.DIVISION,
  "%": ORDER.MODULUS,
  "**": ORDER.EXPONENTIATION,
  "<<": ORDER.BITWISE_SHIFT,
  ">>": ORDER.BITWISE_SHIFT,
  "&": ORDER.BITWISE_AND,
  "|": ORDER.BITWISE_OR,
  "^": ORDER.BITWISE_XOR,
};

const COMPARE: Record<string, [string, number]> = {
  "==": ["==", ORDER.EQUALITY],
  "!=": ["!=", ORDER.EQUALITY],
  is: ["==", ORDER.EQUALITY],
  "is not": ["!=", ORDER.EQUALITY],
  "<": ["<", ORDER.RELATIONAL],
  "<=": ["<=", ORDER.RELATIONAL],
  ">": [">", ORDER.RELATIONAL],
  ">=": [">=", ORDER.RELATIONAL],
};

/* ------------------------------------------------------------------ */
/* Tree walking helpers                                                */
/* ------------------------------------------------------------------ */

function childExprs(e: PyExpr): PyExpr[] {
  switch (e.kind) {
    case "attr":
      return [e.value];
    case "call":
      return [e.func, ...e.args];
    case "subscript":
      return [e.value, e.index];
    case "binop":
    case "boolop":
      return [e.left, e.right];
    case "unary":
      return [e.operand];
    case "compare":
      return [e.left, ...e.comparators];
    case "list":
      return e.elts;
    case "lambda":
      return [e.body];
    case "ifexp":
      return [e.test, e.body, e.orelse];
    default:
      return [];
  }
}

function walkExpr(e: PyExpr, visit: (e: PyExpr, parent: PyExpr | null) => void, parent: PyExpr | null = null): void {
  visit(e, parent);
  for (const child of childExprs(e)) walkExpr(child, visit, e);
}

function stmtExprs(s: PyStmt): PyExpr[] {
  switch (s.kind) {
    case "expr":
      return [s.value];
    case "assign":
      return [s.target, s.value];
    case "augassign":
      return [s.target, s.value];
    case "if":
    case "while":
      return [s.test];
    case "for":
      return [s.iter];
    case "return":
      return s.value ? [s.value] : [];
    default:
      return [];
  }
}

function childBlocks(s: PyStmt): PyStmt[][] {
  switch (s.kind) {
    case "def":
      return [s.body];
    case "if":
      return [s.body, s.orelse];
    case "while":
    case "for":
      return [s.body];
    default:
      return [];
  }
}

/** Visits statements in source order; `intoDefs` decides whether nested functions are entered. */
function walkStmts(stmts: PyStmt[], visit: (s: PyStmt, direct: boolean) => void, intoDefs: boolean, direct = true): void {
  for (const s of stmts) {
    visit(s, direct);
    if (s.kind === "def" && !intoDefs) continue;
    for (const block of childBlocks(s)) walkStmts(block, visit, intoDefs, false);
  }
}

function mentionsName(stmts: PyStmt[], name: string): boolean {
  let found = false;
  walkStmts(
    stmts,
    (s) => {
      if (s.kind === "for" && s.target === name) found = true;
      for (const e of stmtExprs(s)) {
        walkExpr(e, (x) => {
          if (x.kind === "name" && x.id === name) found = true;
        });
      }
    },
    true,
  );
  return found;
}

function dottedName(e: PyExpr): string | null {
  if (e.kind === "name") return e.id;
  if (e.kind === "attr") {
    const head = dottedName(e.value);
    return head ? `${head}.${e.attr}` : null;
  }
  return null;
}

/** TypeScript type written in a Python annotation (int -> number, List[str] -> string[]). */
function annotationType(e: PyExpr | null): string | null {
  if (!e) return null;
  if (e.kind === "name") {
    switch (e.id) {
      case "int":
      case "float":
      case "number":
        return "number";
      case "str":
        return "string";
      case "bool":
        return "boolean";
      default:
        return e.id;
    }
  }
  if (e.kind === "subscript") {
    const head = dottedName(e.value);
    if (head === "List" || head === "list") return `${annotationType(e.index) ?? "number"}[]`;
  }
  if (e.kind === "const" && e.value === null) return "null";
  return dottedName(e);
}

/** Type of a value expression, as far as its shape tells. */
function valueType(e: PyExpr): string {
  switch (e.kind) {
    case "num":
      return "number";
    case "str":
      return "string";
    case "const":
      return e.value === null ? "any" : "boolean";
    case "list": {
      const first = e.elts[0];
      return `${first ? valueType(first) : "number"}[]`;
    }
    case "compare":
    case "boolop":
      return "boolean";
    case "unary":
      return e.op === "not" ? "boolean" : "number";
    case "binop":
      if (e.op === "+" && (valueType(e.left) === "string" || valueType(e.right) === "string")) return "string";
      return "number";
    case "call":
      if (e.func.kind === "name" && e.func.id === "str") return "string";
      return "number";
    default:
      return "number";
  }
}

function declarationOf(name: string, type: string): string {
  if (type === "number") return `let ${name} = 0`;
  if (type === "string") return `let ${name} = ""`;
  if (type === "boolean") return `let ${name} = false`;
  if (type.endsWith("[]")) return `let ${name}: ${type} = []`;
  return `let ${name}: ${type === "null" ? "any" : type} = null`;
}

/** Re-indents a triple-quoted LED/image pattern so its rows sit one level deeper than the call. */
function templateText(value: string): string {
  const lines = value.split("\n");
  if (lines.length >= 3 && lines[0]?.trim() === "" && lines[lines.length - 1]?.trim() === "") {
    const middle = lines.slice(1, -1);
    const widths = middle.filter((l) => l.trim() !== "").map((l) => /^\s*/.exec(l)?.[0].length ?? 0);
    const cut = widths.length ? Math.min(...widths) : 0;
    return ["", ...middle.map((l) => (l.trim() === "" ? "" : INDENT + l.slice(cut))), INDENT].join("\n");
  }
  return value;
}

/* ------------------------------------------------------------------ */
/* Converter                                                           */
/* ------------------------------------------------------------------ */

class PyToTs {
  private readonly inlined = new Map<string, DefStmt>();
  private readonly userFunctions = new Set<string>();
  private readonly moduleGlobals = new Set<string>();
  /** Assignment statements that declare their target (`let x = ...`). */
  private readonly declarePoints = new Set<PyStmt>();

  convert(module: PyModule): string {
    this.analyze(module);
    const { scope, preamble } = this.moduleScope(module.body);
    const lines = [...preamble, ...this.block(module.body, scope)];
    return lines.length > 0 ? `${lines.join("\n")}\n` : "";
  }

  /* ---------------- analysis ---------------- */

  private analyze(module: PyModule): void {
    const defs = new Map<string, DefStmt[]>();
    walkStmts(
      module.body,
      (s) => {
        if (s.kind === "def") {
          defs.set(s.name, [...(defs.get(s.name) ?? []), s]);
          this.userFunctions.add(s.name);
        }
      },
      true,
    );
    const refs = new Map<string, number>();
    const callbackRefs = new Map<string, number>();
    walkStmts(
      module.body,
      (s) => {
        for (const e of stmtExprs(s)) {
          walkExpr(e, (x, parent) => {
            if (x.kind !== "name") return;
            refs.set(x.id, (refs.get(x.id) ?? 0) + 1);
            if (parent?.kind === "call" && parent.func !== x) callbackRefs.set(x.id, (callbackRefs.get(x.id) ?? 0) + 1);
          });
        }
      },
      true,
    );
    for (const [name, list] of defs) {
      const only = list[0];
      if (list.length === 1 && only && refs.get(name) === 1 && callbackRefs.get(name) === 1) this.inlined.set(name, only);
    }
    walkStmts(
      module.body,
      (s) => {
        if ((s.kind === "assign" || s.kind === "augassign") && s.target.kind === "name") this.moduleGlobals.add(s.target.id);
      },
      false,
    );
    walkStmts(
      module.body,
      (s) => {
        if (s.kind === "global") for (const name of s.names) this.moduleGlobals.add(name);
      },
      true,
    );
  }

  /** First value assigned to `name` anywhere, for the type of a hoisted declaration. */
  private firstAssignment(stmts: PyStmt[], name: string): { value: PyExpr; annotation: PyExpr | null } | null {
    let found: { value: PyExpr; annotation: PyExpr | null } | null = null;
    walkStmts(
      stmts,
      (s) => {
        if (found) return;
        if (s.kind === "assign" && s.target.kind === "name" && s.target.id === name) found = { value: s.value, annotation: s.annotation };
        else if (s.kind === "augassign" && s.target.kind === "name" && s.target.id === name) found = { value: s.value, annotation: null };
      },
      true,
    );
    return found;
  }

  /** Declares `names`: at their first direct assignment when it comes first, otherwise at the top. */
  private declare(body: PyStmt[], names: string[], everything: PyStmt[]): string[] {
    const preamble: string[] = [];
    for (const name of names) {
      let first: PyStmt | null = null;
      let firstDirect = false;
      walkStmts(
        body,
        (s, direct) => {
          if (first) return;
          if ((s.kind === "assign" || s.kind === "augassign") && s.target.kind === "name" && s.target.id === name) {
            first = s;
            firstDirect = direct && s.kind === "assign";
          }
        },
        false,
      );
      if (first && firstDirect) {
        this.declarePoints.add(first);
        continue;
      }
      const assigned = this.firstAssignment(everything, name);
      const type = annotationType(assigned?.annotation ?? null) ?? (assigned ? valueType(assigned.value) : "number");
      preamble.push(declarationOf(name, type));
    }
    return preamble;
  }

  private moduleScope(body: PyStmt[]): { scope: Scope; preamble: string[] } {
    const preamble = this.declare(body, [...this.moduleGlobals], body);
    return { scope: { declared: new Set(this.moduleGlobals), globals: new Set() }, preamble };
  }

  private functionScope(def: DefStmt): { scope: Scope; preamble: string[] } {
    const params = def.params.map((p) => p.name);
    const globals = new Set<string>();
    const assigned: string[] = [];
    walkStmts(
      def.body,
      (s) => {
        if (s.kind === "global") for (const name of s.names) globals.add(name);
        if ((s.kind === "assign" || s.kind === "augassign") && s.target.kind === "name" && !assigned.includes(s.target.id)) {
          assigned.push(s.target.id);
        }
      },
      false,
    );
    const locals = assigned.filter((n) => !params.includes(n) && !globals.has(n) && !this.moduleGlobals.has(n));
    const preamble = this.declare(def.body, locals, def.body);
    return { scope: { declared: new Set([...params, ...locals]), globals }, preamble };
  }

  /* ---------------- statements ---------------- */

  private block(stmts: PyStmt[], scope: Scope): string[] {
    return stmts.flatMap((s) => this.statement(s, scope));
  }

  private body(stmts: PyStmt[], scope: Scope, preamble: string[] = []): string[] {
    const lines = [...preamble, ...this.block(stmts, scope)];
    return lines.length > 0 ? indent(lines) : [INDENT];
  }

  private statement(s: PyStmt, scope: Scope): string[] {
    switch (s.kind) {
      case "comment":
        return [s.text ? `// ${s.text}` : "//"];
      case "def":
        return this.inlined.get(s.name) === s ? [] : this.functionDeclaration(s);
      case "expr":
        return this.expr(s.value).split("\n");
      case "assign": {
        const value = this.expr(s.value, ORDER.ASSIGNMENT);
        const target = this.expr(s.target, ORDER.ASSIGNMENT);
        if (s.target.kind === "name" && this.declarePoints.has(s)) {
          const type = annotationType(s.annotation);
          return `${type && type !== "null" ? `let ${target}: ${type}` : `let ${target}`} = ${value}`.split("\n");
        }
        return `${target} = ${value}`.split("\n");
      }
      case "augassign": {
        const target = this.expr(s.target, ORDER.ASSIGNMENT);
        if (s.op === "//=") return [`${target} = Math.idiv(${target}, ${this.expr(s.value)})`];
        return `${target} ${s.op} ${this.expr(s.value, ORDER.ASSIGNMENT)}`.split("\n");
      }
      case "if":
        return this.ifStatement(s, scope);
      case "while":
        return [`while (${this.expr(s.test)}) {`, ...this.body(s.body, scope), "}"];
      case "for":
        return [this.forHead(s), ...this.body(s.body, scope), "}"];
      case "break":
      case "continue":
        return [s.kind];
      case "pass":
      case "global":
        return [];
      case "return":
        return [s.value ? `return ${this.expr(s.value)}` : "return"];
    }
  }

  private ifStatement(s: Extract<PyStmt, { kind: "if" }>, scope: Scope): string[] {
    const lines = [`if (${this.expr(s.test)}) {`, ...this.body(s.body, scope)];
    let orelse = s.orelse;
    for (;;) {
      const only = orelse.length === 1 ? orelse[0] : undefined;
      if (!only || only.kind !== "if" || !only.elif) break;
      lines.push(`} else if (${this.expr(only.test)}) {`, ...this.body(only.body, scope));
      orelse = only.orelse;
    }
    if (orelse.length > 0) lines.push("} else {", ...this.body(orelse, scope));
    lines.push("}");
    return lines;
  }

  private forHead(s: Extract<PyStmt, { kind: "for" }>): string {
    const v = s.target;
    const iter = s.iter;
    if (iter.kind === "call" && iter.func.kind === "name" && iter.func.id === "range") {
      const args = iter.args;
      if (args.length < 1 || args.length > 3) throw new PySyntaxError("range() takes 1 to 3 numbers", iter.line);
      const [a0, a1, a2] = args;
      if (args.length === 3 && a0 && a1 && a2) {
        const negative = a2.kind === "unary" && a2.op === "-";
        return `for (let ${v} = ${this.expr(a0)}; ${v} ${negative ? ">" : "<"} ${this.expr(a1, ORDER.RELATIONAL, "right")}; ${v} += ${this.expr(a2, ORDER.ASSIGNMENT)}) {`;
      }
      if (args.length === 2 && a0 && a1) {
        return `for (let ${v} = ${this.expr(a0)}; ${v} < ${this.expr(a1, ORDER.RELATIONAL, "right")}; ${v}++) {`;
      }
      const stop = a0 as PyExpr;
      if (!mentionsName(s.body, v)) return `for (let ${v} = 0; ${v} < ${this.expr(stop, ORDER.RELATIONAL, "right")}; ${v}++) {`;
      return `for (let ${v} = 0; ${v} <= ${this.lastIndex(stop)}; ${v}++) {`;
    }
    return `for (let ${v} of ${this.expr(iter)}) {`;
  }

  /** `stop - 1`, folded for literals and `n + 1`. */
  private lastIndex(stop: PyExpr): string {
    if (stop.kind === "num" && /^\d+$/.test(stop.raw)) return String(Number(stop.raw) - 1);
    if (stop.kind === "binop" && stop.op === "+" && stop.right.kind === "num" && stop.right.raw === "1") {
      return this.expr(stop.left, ORDER.RELATIONAL, "right");
    }
    return `${this.expr(stop, ORDER.SUBTRACTION, "left")} - 1`;
  }

  private paramType(p: PyParam): string {
    return annotationType(p.annotation) ?? paramType({ id: "", name: p.name, type: "" });
  }

  private returnType(def: DefStmt): string | null {
    let type: string | null = null;
    walkStmts(
      def.body,
      (s) => {
        if (!type && s.kind === "return" && s.value) type = valueType(s.value);
      },
      false,
    );
    return annotationType(def.returns) ?? type;
  }

  private functionDeclaration(def: DefStmt): string[] {
    const { scope, preamble } = this.functionScope(def);
    const params = def.params.map((p) => `${p.name}: ${this.paramType(p)}`).join(", ");
    const ret = this.returnType(def);
    return [`function ${def.name} (${params})${ret && ret !== "any" ? `: ${ret}` : ""} {`, ...this.body(def.body, scope, preamble), "}"];
  }

  private functionExpression(def: DefStmt): string {
    const { scope, preamble } = this.functionScope(def);
    return [`function (${def.params.map((p) => p.name).join(", ")}) {`, ...this.body(def.body, scope, preamble), "}"].join("\n");
  }

  /* ---------------- expressions ---------------- */

  private expr(e: PyExpr, outer: number = ORDER.NONE, side: Side = "none"): string {
    const [code, order] = this.expression(e);
    return wrap(code, order, outer, side);
  }

  private expression(e: PyExpr): Expr {
    switch (e.kind) {
      case "name": {
        const def = this.inlined.get(e.id);
        if (def) return [this.functionExpression(def), ORDER.ATOMIC];
        return [e.id, ORDER.ATOMIC];
      }
      case "num":
        return [e.raw, ORDER.ATOMIC];
      case "str":
        if (e.triple && e.value.includes("\n")) {
          const text = templateText(e.value).replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
          return [`\`${text}\``, ORDER.ATOMIC];
        }
        return [JSON.stringify(e.value), ORDER.ATOMIC];
      case "const":
        return [e.value === null ? "null" : e.value ? "true" : "false", ORDER.ATOMIC];
      case "attr": {
        const dotted = dottedName(e);
        const mapped = dotted ? pyEnumMap().get(dotted) : undefined;
        if (mapped) return [mapped, ORDER.MEMBER];
        const member = /^[A-Z0-9_]+$/.test(e.attr) ? e.attr : snakeToCamel(e.attr);
        return [`${this.expr(e.value, ORDER.MEMBER, "left")}.${member}`, ORDER.MEMBER];
      }
      case "call":
        return this.call(e);
      case "subscript":
        return [`${this.expr(e.value, ORDER.MEMBER, "left")}[${this.expr(e.index)}]`, ORDER.MEMBER];
      case "binop": {
        if (e.op === "//") return [`Math.idiv(${this.expr(e.left)}, ${this.expr(e.right)})`, ORDER.FUNCTION_CALL];
        const order = BINARY[e.op];
        if (order === undefined) throw new PySyntaxError(`The "${e.op}" operator is not supported`, e.line);
        return [`${this.expr(e.left, order, "left")} ${e.op} ${this.expr(e.right, order, "right")}`, order];
      }
      case "unary":
        if (e.op === "not") return [`!(${this.expr(e.operand)})`, ORDER.LOGICAL_NOT];
        return [`${e.op}${this.expr(e.operand, ORDER.UNARY_NEGATION)}`, e.op === "~" ? ORDER.BITWISE_NOT : ORDER.UNARY_NEGATION];
      case "boolop": {
        const and = e.op === "and";
        const order = and ? ORDER.LOGICAL_AND : ORDER.LOGICAL_OR;
        return [`${this.expr(e.left, order, "left")} ${and ? "&&" : "||"} ${this.expr(e.right, order, "right")}`, order];
      }
      case "compare":
        return this.compare(e);
      case "list":
        return [`[${e.elts.map((x) => this.expr(x)).join(", ")}]`, ORDER.ATOMIC];
      case "lambda":
        return [`(${e.params.join(", ")}) => ${this.expr(e.body, ORDER.ASSIGNMENT)}`, ORDER.ASSIGNMENT];
      case "ifexp":
        return [
          `${this.expr(e.test, ORDER.CONDITIONAL, "left")} ? ${this.expr(e.body, ORDER.ASSIGNMENT)} : ${this.expr(e.orelse, ORDER.ASSIGNMENT)}`,
          ORDER.CONDITIONAL,
        ];
    }
  }

  private compare(e: Extract<PyExpr, { kind: "compare" }>): Expr {
    const parts: Expr[] = [];
    let left = e.left;
    e.ops.forEach((op, i) => {
      const right = e.comparators[i] as PyExpr;
      if (op === "in" || op === "not in") {
        const includes = `${this.expr(right, ORDER.MEMBER, "left")}.includes(${this.expr(left)})`;
        parts.push(op === "in" ? [includes, ORDER.FUNCTION_CALL] : [`!(${includes})`, ORDER.LOGICAL_NOT]);
      } else {
        const [symbol, order] = COMPARE[op] ?? ["==", ORDER.EQUALITY];
        parts.push([`${this.expr(left, order, "left")} ${symbol} ${this.expr(right, order, "right")}`, order]);
      }
      left = right;
    });
    if (parts.length === 1) return parts[0] as Expr;
    return [parts.map(([code, order]) => wrap(code, order, ORDER.LOGICAL_AND, "right")).join(" && "), ORDER.LOGICAL_AND];
  }

  private args(args: PyExpr[]): string {
    return args.map((a) => this.expr(a)).join(", ");
  }

  private call(e: Extract<PyExpr, { kind: "call" }>): Expr {
    const f = e.func;
    const args = e.args;
    const [a0, a1] = args;
    if (f.kind === "name") {
      const one = (fn: string): Expr => {
        if (args.length !== 1 || !a0) throw new PySyntaxError(`${f.id}() takes one value`, e.line);
        return [`${fn}(${this.expr(a0)})`, ORDER.FUNCTION_CALL];
      };
      switch (f.id) {
        case "len":
          if (args.length !== 1 || !a0) throw new PySyntaxError("len() takes one value", e.line);
          return [`${this.expr(a0, ORDER.MEMBER, "left")}.length`, ORDER.MEMBER];
        case "str":
          return one("convertToText");
        case "int":
          return one("Math.trunc");
        case "float":
          return one("parseFloat");
        case "abs":
          return one("Math.abs");
        case "min":
        case "max":
          return [`Math.${f.id}(${this.args(args)})`, ORDER.FUNCTION_CALL];
        case "print":
          return [`serial.writeLine(${args.length === 1 && a0?.kind === "str" ? this.expr(a0) : `"" + ${args.map((a) => this.expr(a, ORDER.ADDITION, "right")).join(" + \" \" + ")}`})`, ORDER.FUNCTION_CALL];
        case "range":
          throw new PySyntaxError("range() can only be used in a for loop", e.line);
        default:
          break;
      }
      if (this.userFunctions.has(f.id) && !this.inlined.has(f.id)) return [`${f.id}(${this.args(args)})`, ORDER.FUNCTION_CALL];
      const mapped = pyFunctionMap().get(f.id) ?? snakeToCamel(f.id);
      return [`${mapped}(${this.args(args)})`, ORDER.FUNCTION_CALL];
    }
    if (f.kind === "attr") {
      const receiver = this.expr(f.value, ORDER.MEMBER, "left");
      switch (f.attr) {
        case "append":
          return [`${receiver}.push(${this.args(args)})`, ORDER.FUNCTION_CALL];
        case "pop":
          if (args.length === 0) return [`${receiver}.pop()`, ORDER.FUNCTION_CALL];
          if (a0?.kind === "num" && Number(a0.raw) === 0) return [`${receiver}.shift()`, ORDER.FUNCTION_CALL];
          return [`${receiver}.removeAt(${this.args(args)})`, ORDER.FUNCTION_CALL];
        case "insert":
          if (args.length === 2 && a0?.kind === "num" && Number(a0.raw) === 0 && a1) return [`${receiver}.unshift(${this.expr(a1)})`, ORDER.FUNCTION_CALL];
          return [`${receiver}.insertAt(${this.args(args)})`, ORDER.FUNCTION_CALL];
        case "index":
        case "find":
          return [`${receiver}.indexOf(${this.args(args)})`, ORDER.FUNCTION_CALL];
        case "upper":
          return [`${receiver}.toUpperCase()`, ORDER.FUNCTION_CALL];
        case "lower":
          return [`${receiver}.toLowerCase()`, ORDER.FUNCTION_CALL];
        case "remove":
          return [`${receiver}.removeElement(${this.args(args)})`, ORDER.FUNCTION_CALL];
        default:
          break;
      }
      const dotted = dottedName(f);
      const mapped = dotted ? pyFunctionMap().get(dotted) : undefined;
      if (mapped) return [`${mapped}(${this.args(args)})`, ORDER.FUNCTION_CALL];
      return [`${receiver}.${snakeToCamel(f.attr)}(${this.args(args)})`, ORDER.FUNCTION_CALL];
    }
    return [`${this.expr(f, ORDER.MEMBER, "left")}(${this.args(args)})`, ORDER.FUNCTION_CALL];
  }
}

export type PyToTsResult = { ok: true; ts: string } | { ok: false; error: string; line?: number };

/** Converts Python source to MakeCode TypeScript. */
export function pythonToTypeScript(source: string): PyToTsResult {
  try {
    return { ok: true, ts: new PyToTs().convert(parsePython(source)) };
  } catch (e) {
    if (e instanceof PySyntaxError) return { ok: false, error: e.message, line: e.line };
    throw e;
  }
}
