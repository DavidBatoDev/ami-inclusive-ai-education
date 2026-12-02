/**
 * Compiles a MakeCode-style TypeScript program into a cooperative async JavaScript function.
 *
 * Pipeline: sucrase strips the TypeScript syntax (keeping line numbers) -> acorn parses the JavaScript
 * (with locations) -> an AST pass makes every function async, awaits every call, injects a yield at the
 * top of every loop body and a statement hook (slice yield, slow motion, current line) before every
 * statement -> astring prints it while recording a generated-line -> source-line map used to map runtime
 * errors back to the program.
 */
import { transform } from "sucrase";
import { parse } from "acorn";
import { generate } from "astring";
import { ROUTED_METHODS } from "./methods";

export interface SyntaxProblem {
  /** 1-based line in the TypeScript source. */
  line: number;
  /** 1-based column. */
  column: number;
  message: string;
}

/** Minimal ESTree node shape used by the transform. */
export interface AstNode {
  type: string;
  loc?: { start: { line: number; column: number }; end?: { line: number; column: number } } | null;
  [key: string]: unknown;
}

export type ParseResult = { ok: true; ast: AstNode; js: string } | { ok: false; problem: SyntaxProblem };

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/** Strips TypeScript syntax and parses the result. Line numbers are preserved by sucrase. */
export function parseProgram(ts: string): ParseResult {
  let js: string;
  try {
    js = transform(ts, { transforms: ["typescript"], disableESTransforms: true }).code;
  } catch (e) {
    const loc = (e as { loc?: { line: number; column: number } }).loc;
    return {
      ok: false,
      problem: {
        line: loc?.line ?? 1,
        column: loc?.column ?? 1,
        message: errorMessage(e).replace(/\s*\(\d+:\d+\)\s*$/, ""),
      },
    };
  }
  try {
    const ast = parse(js, {
      ecmaVersion: "latest",
      sourceType: "script",
      locations: true,
      allowAwaitOutsideFunction: true,
      allowReturnOutsideFunction: false,
    }) as unknown as AstNode;
    return { ok: true, ast, js };
  } catch (e) {
    const loc = (e as { loc?: { line: number; column: number } }).loc;
    return {
      ok: false,
      problem: {
        line: loc?.line ?? 1,
        column: (loc?.column ?? 0) + 1,
        message: errorMessage(e).replace(/\s*\(\d+:\d+\)\s*$/, ""),
      },
    };
  }
}

/* ------------------------------------------------------------------ */
/* AST transform                                                        */
/* ------------------------------------------------------------------ */

interface Ctx {
  /** True where `await` is allowed (inside async functions and the program wrapper). */
  canAwait: boolean;
}

const ASYNC_CTX: Ctx = { canAwait: true };
const SYNC_CTX: Ctx = { canAwait: false };
const SKIP_KEYS = new Set(["type", "loc", "start", "end", "range"]);

function isNode(v: unknown): v is AstNode {
  return typeof v === "object" && v !== null && typeof (v as { type?: unknown }).type === "string";
}

function ident(name: string): AstNode {
  return { type: "Identifier", name };
}

function literal(value: number | string): AstNode {
  return { type: "Literal", value, raw: JSON.stringify(value) };
}

function call(callee: AstNode, args: AstNode[], loc?: AstNode["loc"]): AstNode {
  return { type: "CallExpression", callee, arguments: args, optional: false, loc: loc ?? null };
}

function awaitOf(argument: AstNode, loc?: AstNode["loc"]): AstNode {
  return { type: "AwaitExpression", argument, loc: loc ?? null };
}

/** `__at(await __tick(), line);` */
function statementHook(line: number): AstNode {
  return {
    type: "ExpressionStatement",
    expression: call(ident("__at"), [awaitOf(call(ident("__tick"), [])), literal(line)]),
  };
}

/** `await __yield();` */
function loopHook(): AstNode {
  return { type: "ExpressionStatement", expression: awaitOf(call(ident("__yield"), [])) };
}

function lineOf(node: AstNode): number {
  return node.loc?.start.line ?? 0;
}

function shouldHook(stmt: AstNode): boolean {
  switch (stmt.type) {
    case "FunctionDeclaration":
    case "EmptyStatement":
      return false;
    case "ExpressionStatement":
      return typeof stmt.directive !== "string";
    default:
      return true;
  }
}

function visitStatements(list: unknown, ctx: Ctx): AstNode[] {
  const out: AstNode[] = [];
  for (const s of list as AstNode[]) {
    const v = visit(s, ctx);
    if (ctx.canAwait && shouldHook(s)) out.push(statementHook(lineOf(s)));
    out.push(v);
  }
  return out;
}

function visitChildren(node: AstNode, ctx: Ctx): AstNode {
  for (const key of Object.keys(node)) {
    if (SKIP_KEYS.has(key)) continue;
    const v = node[key];
    if (Array.isArray(v)) {
      node[key] = v.map((x) => (isNode(x) ? visit(x, ctx) : x));
    } else if (isNode(v)) {
      node[key] = visit(v, ctx);
    }
  }
  return node;
}

function visitFunction(fn: AstNode, forceSync: boolean): AstNode {
  if (!forceSync && !fn.generator) fn.async = true;
  const inner: Ctx = fn.async ? ASYNC_CTX : SYNC_CTX;
  fn.params = (fn.params as AstNode[]).map((p) => visit(p, SYNC_CTX));
  const body = fn.body as AstNode;
  if (body.type === "BlockStatement") {
    body.body = visitStatements(body.body, inner);
  } else {
    fn.body = visit(body, inner);
  }
  return fn;
}

function loopBody(body: AstNode, ctx: Ctx): AstNode {
  const visited = visit(body, ctx);
  if (!ctx.canAwait) return visited;
  const stmts = visited.type === "BlockStatement" ? (visited.body as AstNode[]) : [visited];
  return { type: "BlockStatement", body: [loopHook(), ...stmts], loc: visited.loc ?? null };
}

/** True when a chain spine contains an optional link (?.), which must not be split by an await. */
function spineHasOptional(n: AstNode): boolean {
  if (n.type === "CallExpression") return !!n.optional || spineHasOptional(n.callee as AstNode);
  if (n.type === "MemberExpression") return !!n.optional || spineHasOptional(n.object as AstNode);
  return false;
}

function visitChain(n: AstNode, ctx: Ctx): AstNode {
  if (!spineHasOptional(n)) return visit(n, ctx);
  if (n.type === "CallExpression") {
    n.callee = visitChain(n.callee as AstNode, ctx);
    n.arguments = (n.arguments as AstNode[]).map((a) => visit(a, ctx));
    return n;
  }
  if (n.type === "MemberExpression") {
    n.object = visitChain(n.object as AstNode, ctx);
    if (n.computed) n.property = visit(n.property as AstNode, ctx);
    return n;
  }
  return visit(n, ctx);
}

function visitCall(node: AstNode, ctx: Ctx): AstNode {
  const callee = visit(node.callee as AstNode, ctx);
  node.callee = callee;
  node.arguments = (node.arguments as AstNode[]).map((a) => visit(a, ctx));
  if (callee.type === "Super" || node.optional) return node;
  let result = node;
  if (
    callee.type === "MemberExpression" &&
    !callee.computed &&
    !callee.optional &&
    (callee.object as AstNode).type !== "Super" &&
    (callee.property as AstNode).type === "Identifier" &&
    ROUTED_METHODS.has((callee.property as AstNode).name as string)
  ) {
    const name = (callee.property as AstNode).name as string;
    result = call(ident("__m"), [callee.object as AstNode, literal(name), ...(node.arguments as AstNode[])], node.loc);
  }
  return ctx.canAwait ? awaitOf(result, node.loc) : result;
}

function visit(node: AstNode, ctx: Ctx): AstNode {
  switch (node.type) {
    case "FunctionDeclaration":
    case "FunctionExpression":
    case "ArrowFunctionExpression":
      return visitFunction(node, false);

    case "MethodDefinition": {
      const kind = node.kind as string;
      if (node.computed) node.key = visit(node.key as AstNode, ctx);
      node.value = visitFunction(node.value as AstNode, kind === "constructor" || kind === "get" || kind === "set");
      return node;
    }

    case "Property": {
      if (node.computed) node.key = visit(node.key as AstNode, ctx);
      const value = node.value as AstNode;
      if (node.kind === "get" || node.kind === "set") node.value = visitFunction(value, true);
      else node.value = visit(value, ctx);
      return node;
    }

    case "PropertyDefinition": {
      if (node.computed) node.key = visit(node.key as AstNode, ctx);
      if (isNode(node.value)) node.value = visit(node.value, SYNC_CTX);
      return node;
    }

    case "StaticBlock":
      node.body = (node.body as AstNode[]).map((s) => visit(s, SYNC_CTX));
      return node;

    case "CallExpression":
      return visitCall(node, ctx);

    case "ChainExpression": {
      const expr = visitChain(node.expression as AstNode, ctx);
      node.expression = expr;
      if (ctx.canAwait && expr.type === "CallExpression") return awaitOf(node, node.loc);
      return node;
    }

    case "BlockStatement":
      node.body = visitStatements(node.body, ctx);
      return node;

    case "SwitchCase":
      if (isNode(node.test)) node.test = visit(node.test, ctx);
      node.consequent = visitStatements(node.consequent, ctx);
      return node;

    case "WhileStatement":
    case "DoWhileStatement":
      node.test = visit(node.test as AstNode, ctx);
      node.body = loopBody(node.body as AstNode, ctx);
      return node;

    case "ForStatement":
      if (isNode(node.init)) node.init = visit(node.init, ctx);
      if (isNode(node.test)) node.test = visit(node.test, ctx);
      if (isNode(node.update)) node.update = visit(node.update, ctx);
      node.body = loopBody(node.body as AstNode, ctx);
      return node;

    case "ForInStatement":
    case "ForOfStatement":
      node.left = visit(node.left as AstNode, ctx);
      node.right = visit(node.right as AstNode, ctx);
      node.body = loopBody(node.body as AstNode, ctx);
      return node;

    default:
      return visitChildren(node, ctx);
  }
}

/* ------------------------------------------------------------------ */
/* Code generation with a line map                                     */
/* ------------------------------------------------------------------ */

interface MappingArg {
  original: { line: number; column: number } | null;
  generated: { line: number; column: number };
}

/** Collects astring's source mappings: generated line -> [(generated column, source line)]. */
class LineMapRecorder {
  private readonly lines = new Map<number, [number, number][]>();

  addMapping(m: MappingArg): void {
    if (!m.original) return;
    let list = this.lines.get(m.generated.line);
    if (!list) {
      list = [];
      this.lines.set(m.generated.line, list);
    }
    list.push([m.generated.column, m.original.line]);
  }

  /** Source line for a generated position (column 0-based); searches upward when the line has no mapping. */
  lookup(line: number, column: number): number | null {
    for (let l = line; l >= 1; l--) {
      const list = this.lines.get(l);
      if (!list || list.length === 0) continue;
      if (l !== line) return list[list.length - 1][1];
      let best = list[0][1];
      for (const [col, src] of list) if (col <= column) best = src;
      return best;
    }
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Program                                                             */
/* ------------------------------------------------------------------ */

export type ProgramFactory = (...env: unknown[]) => Promise<unknown>;

export interface CompiledProgram {
  /** Names of the factory parameters, in order. */
  readonly envNames: readonly string[];
  readonly factory: ProgramFactory;
  /** Source line of a runtime error, from its stack trace; null when the stack has no program frame. */
  errorLine(error: unknown): number | null;
}

export type CompileResult = { ok: true; program: CompiledProgram } | { ok: false; problem: SyntaxProblem };

/** Hook names the transform injects; provided by the board at run time. */
export const HOOK_NAMES = ["__at", "__tick", "__yield", "__m"] as const;

let programCounter = 0;

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Lines of wrapper before the generated program body. */
const HEADER_LINES = 1;

/**
 * Compiles `ts` into a program factory taking the environment values named by `envNames` (followed by the
 * hook functions in HOOK_NAMES order).
 */
export function compileProgram(ts: string, envNames: readonly string[]): CompileResult {
  const parsed = parseProgram(ts);
  if (!parsed.ok) return parsed;
  const program = parsed.ast;
  program.body = visitStatements(program.body, ASYNC_CTX);

  const recorder = new LineMapRecorder();
  let body: string;
  try {
    body = generate(program, { sourceMap: recorder as never, indent: "  " });
  } catch (e) {
    return { ok: false, problem: { line: 1, column: 1, message: errorMessage(e) } };
  }

  const sourceUrl = `codebit-program-${++programCounter}.js`;
  const params = [...envNames, ...HOOK_NAMES].join(", ");
  const source = `(async function (${params}) {"use strict"; {\n${body}\n}})\n//# sourceURL=${sourceUrl}\n`;

  let factory: ProgramFactory;
  try {
    const globalEval = globalThis.eval;
    factory = globalEval(source) as ProgramFactory;
  } catch (e) {
    return { ok: false, problem: { line: 1, column: 1, message: errorMessage(e) } };
  }

  const frame = new RegExp(`${escapeRegExp(sourceUrl)}:(\\d+):(\\d+)`);
  return {
    ok: true,
    program: {
      envNames: [...envNames, ...HOOK_NAMES],
      factory,
      errorLine(error: unknown): number | null {
        const stack = error instanceof Error && typeof error.stack === "string" ? error.stack : "";
        const m = frame.exec(stack);
        if (!m) return null;
        return recorder.lookup(Number(m[1]) - HEADER_LINES, Number(m[2]) - 1);
      },
    },
  };
}

/** First syntax error of a program, if any. */
export function findSyntaxError(ts: string): SyntaxProblem | null {
  const parsed = parseProgram(ts);
  return parsed.ok ? null : parsed.problem;
}
