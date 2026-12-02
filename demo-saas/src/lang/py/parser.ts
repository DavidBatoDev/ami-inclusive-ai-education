/**
 * Recursive-descent parser for the Python subset: def, global, if/elif/else, while, for ... in,
 * break/continue/pass/return, assignments (plain, annotated, augmented), calls, attributes,
 * indexing, lists, lambda, conditional expressions and the usual operators.
 */
import type { PyExpr, PyModule, PyParam, PyStmt } from "./ast";
import { PySyntaxError, type Token, tokenize } from "./tokenizer";

const AUG_OPS = new Set(["+=", "-=", "*=", "/=", "//=", "%=", "**=", "&=", "|=", "^=", "<<=", ">>="]);
const COMPARE_OPS = new Set(["<", ">", "==", ">=", "<=", "!="]);
const KEYWORDS = new Set([
  "False", "None", "True", "and", "as", "assert", "async", "await", "break", "class", "continue", "def", "del",
  "elif", "else", "except", "finally", "for", "from", "global", "if", "import", "in", "is", "lambda", "nonlocal",
  "not", "or", "pass", "raise", "return", "try", "while", "with", "yield",
]);

class Parser {
  private pos = 0;

  constructor(private readonly tokens: Token[]) {}

  /* ---------------- token helpers ---------------- */

  private peek(offset = 0): Token {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)] as Token;
  }

  private next(): Token {
    const t = this.peek();
    if (this.pos < this.tokens.length - 1) this.pos++;
    return t;
  }

  private isOp(value: string, offset = 0): boolean {
    const t = this.peek(offset);
    return t.kind === "op" && t.value === value;
  }

  private isKeyword(value: string): boolean {
    const t = this.peek();
    return t.kind === "name" && t.value === value;
  }

  private describe(t: Token): string {
    switch (t.kind) {
      case "newline":
        return "end of line";
      case "eof":
        return "end of program";
      case "indent":
        return "indentation";
      case "dedent":
        return "end of block";
      case "string":
        return "text";
      default:
        return `"${t.value}"`;
    }
  }

  private fail(message: string, t: Token = this.peek()): never {
    throw new PySyntaxError(message, t.line);
  }

  private expectOp(value: string): Token {
    if (!this.isOp(value)) this.fail(`Expected "${value}" but found ${this.describe(this.peek())}`);
    return this.next();
  }

  private expectName(): string {
    const t = this.peek();
    if (t.kind !== "name" || KEYWORDS.has(t.value)) this.fail(`Expected a name but found ${this.describe(t)}`);
    this.next();
    return t.value;
  }

  private expectNewline(): void {
    const t = this.peek();
    if (t.kind === "newline") {
      this.next();
      return;
    }
    if (t.kind === "eof" || t.kind === "dedent") return;
    this.fail(`Unexpected ${this.describe(t)}`);
  }

  /* ---------------- statements ---------------- */

  module(): PyModule {
    const body: PyStmt[] = [];
    while (this.peek().kind !== "eof") {
      const t = this.peek();
      if (t.kind === "newline") {
        this.next();
        continue;
      }
      if (t.kind === "indent") this.fail("Unexpected indentation");
      if (t.kind === "dedent") {
        this.next();
        continue;
      }
      body.push(...this.statement());
    }
    return { body };
  }

  private statement(): PyStmt[] {
    const t = this.peek();
    if (t.kind === "comment") {
      this.next();
      return [{ kind: "comment", text: t.value, line: t.line }];
    }
    if (t.kind === "name") {
      switch (t.value) {
        case "def":
          return [this.def()];
        case "if":
          return [this.ifStatement()];
        case "while": {
          this.next();
          const test = this.test();
          return [{ kind: "while", test, body: this.block(), line: t.line }];
        }
        case "for": {
          this.next();
          const target = this.expectName();
          if (!this.isKeyword("in")) this.fail(`Expected "in" after "for ${target}"`);
          this.next();
          const iter = this.test();
          return [{ kind: "for", target, iter, body: this.block(), line: t.line }];
        }
        case "class":
          this.fail("Classes are not supported");
          break;
        case "try":
        case "with":
        case "async":
          this.fail(`"${t.value}" blocks are not supported`);
          break;
        case "else":
        case "elif":
          this.fail(`"${t.value}" without a matching "if"`);
          break;
        default:
          break;
      }
    }
    const stmts: PyStmt[] = [];
    for (;;) {
      const stmt = this.simpleStatement();
      if (stmt) stmts.push(stmt);
      if (!this.isOp(";")) break;
      this.next();
      if (this.peek().kind === "newline") break;
    }
    this.expectNewline();
    return stmts;
  }

  private block(): PyStmt[] {
    this.expectOp(":");
    if (this.peek().kind !== "newline") {
      const stmts: PyStmt[] = [];
      for (;;) {
        const stmt = this.simpleStatement();
        if (stmt) stmts.push(stmt);
        if (!this.isOp(";")) break;
        this.next();
      }
      this.expectNewline();
      return stmts;
    }
    this.next();
    const comments: PyStmt[] = [];
    while (this.peek().kind === "comment") {
      const c = this.next();
      comments.push({ kind: "comment", text: c.value, line: c.line });
    }
    if (this.peek().kind !== "indent") this.fail("Expected an indented block");
    this.next();
    const body: PyStmt[] = [...comments];
    while (this.peek().kind !== "dedent" && this.peek().kind !== "eof") {
      if (this.peek().kind === "newline") {
        this.next();
        continue;
      }
      body.push(...this.statement());
    }
    if (this.peek().kind === "dedent") this.next();
    return body;
  }

  private def(): PyStmt {
    const line = this.next().line;
    const name = this.expectName();
    this.expectOp("(");
    const params: PyParam[] = [];
    while (!this.isOp(")")) {
      if (this.isOp("*") || this.isOp("**")) this.fail("Variable arguments are not supported");
      const param = this.expectName();
      let annotation: PyExpr | null = null;
      if (this.isOp(":")) {
        this.next();
        annotation = this.test();
      }
      if (this.isOp("=")) this.fail("Default parameter values are not supported");
      params.push({ name: param, annotation });
      if (!this.isOp(",")) break;
      this.next();
    }
    this.expectOp(")");
    let returns: PyExpr | null = null;
    if (this.isOp("->")) {
      this.next();
      returns = this.test();
    }
    return { kind: "def", name, params, returns, body: this.block(), line };
  }

  private ifStatement(): PyStmt {
    const line = this.next().line;
    const test = this.test();
    const body = this.block();
    let orelse: PyStmt[] = [];
    this.skipCommentsBefore(["elif", "else"]);
    if (this.isKeyword("elif")) {
      const elif = this.ifStatement();
      if (elif.kind === "if") elif.elif = true;
      orelse = [elif];
    } else if (this.isKeyword("else")) {
      this.next();
      orelse = this.block();
    }
    return { kind: "if", test, body, orelse, elif: false, line };
  }

  /** Comments between a block and its elif/else are dropped (they have no place in the output). */
  private skipCommentsBefore(keywords: string[]): void {
    let k = 0;
    while (this.peek(k).kind === "comment") k++;
    const t = this.peek(k);
    if (k > 0 && t.kind === "name" && keywords.includes(t.value)) this.pos += k;
  }

  private simpleStatement(): PyStmt | null {
    const t = this.peek();
    if (t.kind === "name") {
      switch (t.value) {
        case "pass":
          this.next();
          return { kind: "pass", line: t.line };
        case "break":
          this.next();
          return { kind: "break", line: t.line };
        case "continue":
          this.next();
          return { kind: "continue", line: t.line };
        case "return": {
          this.next();
          const end = this.peek();
          const value = end.kind === "newline" || end.kind === "eof" || end.kind === "dedent" || this.isOp(";") ? null : this.test();
          return { kind: "return", value, line: t.line };
        }
        case "global":
        case "nonlocal": {
          this.next();
          const names = [this.expectName()];
          while (this.isOp(",")) {
            this.next();
            names.push(this.expectName());
          }
          return { kind: "global", names, line: t.line };
        }
        case "import":
        case "from":
          // The micro:bit APIs are always available; import lines are not needed.
          while (this.peek().kind !== "newline" && this.peek().kind !== "eof" && !this.isOp(";")) this.next();
          return null;
        case "del":
        case "raise":
        case "assert":
        case "yield":
          this.fail(`"${t.value}" is not supported`);
          break;
        default:
          break;
      }
    }
    const first = this.test();
    if (this.isOp(",")) this.fail("Tuples are not supported");
    if (this.isOp(":")) {
      this.next();
      const annotation = this.test();
      this.checkTarget(first);
      if (!this.isOp("=")) this.fail("A variable declaration needs a value");
      this.next();
      return { kind: "assign", target: first, value: this.test(), annotation, line: t.line };
    }
    if (this.isOp("=")) {
      this.next();
      this.checkTarget(first);
      const value = this.test();
      if (this.isOp("=")) this.fail("Chained assignments are not supported");
      return { kind: "assign", target: first, value, annotation: null, line: t.line };
    }
    const op = this.peek();
    if (op.kind === "op" && AUG_OPS.has(op.value)) {
      this.next();
      this.checkTarget(first);
      return { kind: "augassign", target: first, op: op.value, value: this.test(), line: t.line };
    }
    return { kind: "expr", value: first, line: t.line };
  }

  private checkTarget(e: PyExpr): void {
    if (e.kind !== "name" && e.kind !== "attr" && e.kind !== "subscript") throw new PySyntaxError("Cannot assign to this expression", e.line);
  }

  /* ---------------- expressions ---------------- */

  private test(): PyExpr {
    if (this.isKeyword("lambda")) return this.lambda();
    const body = this.orTest();
    if (this.isKeyword("if")) {
      this.next();
      const test = this.orTest();
      if (!this.isKeyword("else")) this.fail("Expected \"else\" in conditional expression");
      this.next();
      const orelse = this.test();
      return { kind: "ifexp", test, body, orelse, line: body.line };
    }
    return body;
  }

  private lambda(): PyExpr {
    const line = this.next().line;
    const params: string[] = [];
    while (!this.isOp(":")) {
      params.push(this.expectName());
      if (!this.isOp(",")) break;
      this.next();
    }
    this.expectOp(":");
    return { kind: "lambda", params, body: this.test(), line };
  }

  private orTest(): PyExpr {
    let left = this.andTest();
    while (this.isKeyword("or")) {
      this.next();
      left = { kind: "boolop", op: "or", left, right: this.andTest(), line: left.line };
    }
    return left;
  }

  private andTest(): PyExpr {
    let left = this.notTest();
    while (this.isKeyword("and")) {
      this.next();
      left = { kind: "boolop", op: "and", left, right: this.notTest(), line: left.line };
    }
    return left;
  }

  private notTest(): PyExpr {
    if (this.isKeyword("not")) {
      const line = this.next().line;
      return { kind: "unary", op: "not", operand: this.notTest(), line };
    }
    return this.comparison();
  }

  private comparison(): PyExpr {
    const left = this.bitOr();
    const ops: string[] = [];
    const comparators: PyExpr[] = [];
    for (;;) {
      const t = this.peek();
      let op: string | null = null;
      if (t.kind === "op" && COMPARE_OPS.has(t.value)) {
        op = t.value;
        this.next();
      } else if (this.isKeyword("in")) {
        op = "in";
        this.next();
      } else if (this.isKeyword("not") && this.peek(1).kind === "name" && this.peek(1).value === "in") {
        op = "not in";
        this.next();
        this.next();
      } else if (this.isKeyword("is")) {
        this.next();
        op = "is";
        if (this.isKeyword("not")) {
          this.next();
          op = "is not";
        }
      }
      if (!op) break;
      ops.push(op);
      comparators.push(this.bitOr());
    }
    return ops.length > 0 ? { kind: "compare", left, ops, comparators, line: left.line } : left;
  }

  private binaryLevel(operators: string[], operand: () => PyExpr): PyExpr {
    let left = operand();
    for (;;) {
      const t = this.peek();
      if (t.kind !== "op" || !operators.includes(t.value)) return left;
      this.next();
      left = { kind: "binop", op: t.value, left, right: operand(), line: left.line };
    }
  }

  private bitOr(): PyExpr {
    return this.binaryLevel(["|"], () => this.bitXor());
  }

  private bitXor(): PyExpr {
    return this.binaryLevel(["^"], () => this.bitAnd());
  }

  private bitAnd(): PyExpr {
    return this.binaryLevel(["&"], () => this.shift());
  }

  private shift(): PyExpr {
    return this.binaryLevel(["<<", ">>"], () => this.arith());
  }

  private arith(): PyExpr {
    return this.binaryLevel(["+", "-"], () => this.term());
  }

  private term(): PyExpr {
    return this.binaryLevel(["*", "/", "//", "%", "@"], () => this.factor());
  }

  private factor(): PyExpr {
    const t = this.peek();
    if (t.kind === "op" && (t.value === "-" || t.value === "+" || t.value === "~")) {
      this.next();
      return { kind: "unary", op: t.value, operand: this.factor(), line: t.line };
    }
    return this.power();
  }

  private power(): PyExpr {
    const base = this.atomExpr();
    if (this.isOp("**")) {
      this.next();
      return { kind: "binop", op: "**", left: base, right: this.factor(), line: base.line };
    }
    return base;
  }

  private atomExpr(): PyExpr {
    let e = this.atom();
    for (;;) {
      if (this.isOp("(")) {
        this.next();
        const args: PyExpr[] = [];
        while (!this.isOp(")")) {
          if (this.peek().kind === "name" && this.isOp("=", 1)) this.fail("Keyword arguments are not supported");
          if (this.isOp("*") || this.isOp("**")) this.fail("Argument unpacking is not supported");
          args.push(this.test());
          if (!this.isOp(",")) break;
          this.next();
        }
        this.expectOp(")");
        e = { kind: "call", func: e, args, line: e.line };
      } else if (this.isOp("[")) {
        this.next();
        const index = this.test();
        if (this.isOp(":")) this.fail("Slices are not supported");
        this.expectOp("]");
        e = { kind: "subscript", value: e, index, line: e.line };
      } else if (this.isOp(".")) {
        this.next();
        const t = this.peek();
        if (t.kind !== "name") this.fail(`Expected a name after "." but found ${this.describe(t)}`);
        this.next();
        e = { kind: "attr", value: e, attr: t.value, line: e.line };
      } else {
        return e;
      }
    }
  }

  private atom(): PyExpr {
    const t = this.peek();
    switch (t.kind) {
      case "number":
        this.next();
        return { kind: "num", raw: t.value, line: t.line };
      case "string": {
        this.next();
        let value = t.value;
        let triple = t.triple === true;
        while (this.peek().kind === "string") {
          const more = this.next();
          value += more.value;
          triple = triple || more.triple === true;
        }
        return { kind: "str", value, triple, line: t.line };
      }
      case "name": {
        if (t.value === "True" || t.value === "False" || t.value === "None") {
          this.next();
          return { kind: "const", value: t.value === "None" ? null : t.value === "True", line: t.line };
        }
        if (KEYWORDS.has(t.value)) this.fail(`Unexpected "${t.value}"`);
        this.next();
        return { kind: "name", id: t.value, line: t.line };
      }
      case "op": {
        if (t.value === "(") {
          this.next();
          if (this.isOp(")")) this.fail("Tuples are not supported");
          const inner = this.test();
          if (this.isOp(",")) this.fail("Tuples are not supported");
          this.expectOp(")");
          return inner;
        }
        if (t.value === "[") {
          this.next();
          const elts: PyExpr[] = [];
          while (!this.isOp("]")) {
            elts.push(this.test());
            if (this.isKeyword("for")) this.fail("List comprehensions are not supported");
            if (!this.isOp(",")) break;
            this.next();
          }
          this.expectOp("]");
          return { kind: "list", elts, line: t.line };
        }
        if (t.value === "{") this.fail("Dictionaries and sets are not supported");
        break;
      }
      default:
        break;
    }
    return this.fail(`Unexpected ${this.describe(t)}`);
  }
}

/** Parses Python source. Throws PySyntaxError with the offending line. */
export function parsePython(source: string): PyModule {
  return new Parser(tokenize(source)).module();
}
