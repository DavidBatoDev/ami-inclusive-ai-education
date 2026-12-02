/**
 * Direct TypeScript -> Python printer for code that has no block form (the grey code blocks).
 * It covers statements and expressions that read naturally in Python; anything else makes the
 * conversion return null so the caller can keep the source as comments.
 */
import type * as A from "acorn";
import { pyValue } from "../../blocks/catalog";
import { camelToSnake, indent, pyIdentifier } from "../common/text";
import { PY_ORDER, type Side, pyWrap } from "../order";
import { parseTs } from "./parse";

type Expr = [code: string, order: number];

class Unsupported extends Error {}

const BINARY: Record<string, [string, number]> = {
  "==": ["==", PY_ORDER.RELATIONAL],
  "===": ["==", PY_ORDER.RELATIONAL],
  "!=": ["!=", PY_ORDER.RELATIONAL],
  "!==": ["!=", PY_ORDER.RELATIONAL],
  "<": ["<", PY_ORDER.RELATIONAL],
  "<=": ["<=", PY_ORDER.RELATIONAL],
  ">": [">", PY_ORDER.RELATIONAL],
  ">=": [">=", PY_ORDER.RELATIONAL],
  "+": ["+", PY_ORDER.ADDITIVE],
  "-": ["-", PY_ORDER.ADDITIVE],
  "*": ["*", PY_ORDER.MULTIPLICATIVE],
  "/": ["/", PY_ORDER.MULTIPLICATIVE],
  "%": ["%", PY_ORDER.MULTIPLICATIVE],
  "**": ["**", PY_ORDER.EXPONENTIATION],
  "<<": ["<<", PY_ORDER.BITWISE_SHIFT],
  ">>": [">>", PY_ORDER.BITWISE_SHIFT],
  "&": ["&", PY_ORDER.BITWISE_AND],
  "|": ["|", PY_ORDER.BITWISE_OR],
  "^": ["^", PY_ORDER.BITWISE_XOR],
};

const METHOD_RENAMES: Record<string, string> = {
  push: "append",
  removeAt: "pop",
  insertAt: "insert",
  indexOf: "index",
};

const GLOBAL_FUNCTIONS: Record<string, string> = {
  convertToText: "str",
  "Math.abs": "abs",
  "Math.min": "min",
  "Math.max": "max",
};

function isUpper(ch: string): boolean {
  return ch !== "" && ch === ch.toUpperCase() && ch !== ch.toLowerCase();
}

class Printer {
  statements(nodes: A.Node[]): string[] {
    return nodes.flatMap((n) => this.statement(n));
  }

  private block(node: A.Statement): string[] {
    const lines = node.type === "BlockStatement" ? this.statements(node.body) : this.statement(node);
    return indent(lines.length > 0 ? lines : ["pass"]);
  }

  private statement(node: A.Node): string[] {
    const n = node as A.Statement;
    switch (n.type) {
      case "ExpressionStatement":
        return [this.expressionStatement(n.expression)];
      case "VariableDeclaration":
        return n.declarations.map((d) => {
          if (d.id.type !== "Identifier") throw new Unsupported();
          return `${pyIdentifier(d.id.name)} = ${d.init ? this.expr(d.init, PY_ORDER.NONE) : "None"}`;
        });
      case "IfStatement": {
        const lines = [`if ${this.expr(n.test, PY_ORDER.NONE)}:`, ...this.block(n.consequent)];
        let alt = n.alternate;
        while (alt && alt.type === "IfStatement") {
          lines.push(`elif ${this.expr(alt.test, PY_ORDER.NONE)}:`, ...this.block(alt.consequent));
          alt = alt.alternate;
        }
        if (alt) lines.push("else:", ...this.block(alt));
        return lines;
      }
      case "WhileStatement":
        return [`while ${this.expr(n.test, PY_ORDER.NONE)}:`, ...this.block(n.body)];
      case "ForStatement":
        return [this.rangeFor(n), ...this.block(n.body)];
      case "ForOfStatement": {
        const left = n.left;
        const target = left.type === "VariableDeclaration" ? left.declarations[0]?.id : left;
        if (!target || target.type !== "Identifier") throw new Unsupported();
        return [`for ${pyIdentifier(target.name)} in ${this.expr(n.right, PY_ORDER.NONE)}:`, ...this.block(n.body)];
      }
      case "BreakStatement":
        return ["break"];
      case "ContinueStatement":
        return ["continue"];
      case "ReturnStatement":
        return [n.argument ? `return ${this.expr(n.argument, PY_ORDER.NONE)}` : "return"];
      case "BlockStatement":
        return this.statements(n.body);
      case "EmptyStatement":
        return [];
      case "FunctionDeclaration": {
        const params = n.params.map((p) => {
          if (p.type !== "Identifier") throw new Unsupported();
          return pyIdentifier(p.name);
        });
        return [`def ${pyIdentifier(n.id.name)}(${params.join(", ")}):`, ...this.block(n.body)];
      }
      default:
        throw new Unsupported();
    }
  }

  private rangeFor(n: A.ForStatement): string {
    const init = n.init;
    const decl = init && init.type === "VariableDeclaration" ? init.declarations[0] : null;
    if (!decl || decl.id.type !== "Identifier" || !decl.init) throw new Unsupported();
    const name = decl.id.name;
    const test = n.test;
    if (!test || test.type !== "BinaryExpression" || test.left.type !== "Identifier" || test.left.name !== name) throw new Unsupported();
    const update = n.update;
    const increments =
      (update?.type === "UpdateExpression" && update.operator === "++" && update.argument.type === "Identifier" && update.argument.name === name) ||
      (update?.type === "AssignmentExpression" &&
        update.operator === "+=" &&
        update.left.type === "Identifier" &&
        update.left.name === name &&
        update.right.type === "Literal" &&
        update.right.value === 1);
    if (!increments) throw new Unsupported();
    let end: string;
    if (test.operator === "<") end = this.expr(test.right, PY_ORDER.NONE);
    else if (test.operator === "<=") {
      const right = test.right;
      end =
        right.type === "Literal" && typeof right.value === "number"
          ? String(right.value + 1)
          : `${this.expr(right, PY_ORDER.ADDITIVE, "left")} + 1`;
    } else throw new Unsupported();
    const start = decl.init;
    const startCode = start.type === "Literal" && start.value === 0 ? null : this.expr(start, PY_ORDER.NONE);
    return `for ${pyIdentifier(name)} in range(${startCode ? `${startCode}, ` : ""}${end}):`;
  }

  private expressionStatement(e: A.Expression): string {
    if (e.type === "AssignmentExpression") {
      const target = this.expr(e.left as A.Expression, PY_ORDER.NONE);
      const op = e.operator;
      if (!["=", "+=", "-=", "*=", "/=", "%="].includes(op)) throw new Unsupported();
      return `${target} ${op} ${this.expr(e.right, PY_ORDER.NONE)}`;
    }
    if (e.type === "UpdateExpression") {
      return `${this.expr(e.argument, PY_ORDER.NONE)} ${e.operator === "++" ? "+=" : "-="} 1`;
    }
    return this.expr(e, PY_ORDER.NONE);
  }

  expr(e: A.Node, outer: number, side: Side = "none"): string {
    const [code, order] = this.expression(e);
    return pyWrap(code, order, outer, side);
  }

  private dotted(e: A.Node): string | null {
    if (e.type === "Identifier") return (e as A.Identifier).name;
    if (e.type === "MemberExpression") {
      const m = e as A.MemberExpression;
      if (m.computed || m.property.type !== "Identifier") return null;
      const head = this.dotted(m.object);
      return head ? `${head}.${m.property.name}` : null;
    }
    return null;
  }

  private args(nodes: A.Node[]): string[] {
    return nodes.map((a) => {
      if (a.type === "SpreadElement") throw new Unsupported();
      return this.expr(a, PY_ORDER.NONE);
    });
  }

  private expression(node: A.Node): Expr {
    const e = node as A.Expression;
    switch (e.type) {
      case "Literal": {
        if (typeof e.value === "string") return [JSON.stringify(e.value), PY_ORDER.ATOMIC];
        if (typeof e.value === "number") return [String(e.value), PY_ORDER.ATOMIC];
        if (typeof e.value === "boolean") return [e.value ? "True" : "False", PY_ORDER.ATOMIC];
        if (e.value === null) return ["None", PY_ORDER.ATOMIC];
        throw new Unsupported();
      }
      case "Identifier":
        return [e.name === "undefined" ? "None" : pyIdentifier(e.name), PY_ORDER.ATOMIC];
      case "TemplateLiteral":
        if (e.expressions.length > 0) throw new Unsupported();
        return [JSON.stringify(e.quasis.map((q) => q.value.cooked ?? "").join("")), PY_ORDER.ATOMIC];
      case "ArrayExpression":
        return [
          `[${e.elements
            .map((el) => {
              if (!el || el.type === "SpreadElement") throw new Unsupported();
              return this.expr(el, PY_ORDER.NONE);
            })
            .join(", ")}]`,
          PY_ORDER.ATOMIC,
        ];
      case "UnaryExpression": {
        if (e.operator === "!") return [`not ${this.expr(e.argument, PY_ORDER.LOGICAL_NOT)}`, PY_ORDER.LOGICAL_NOT];
        if (e.operator === "-" || e.operator === "+" || e.operator === "~") {
          return [`${e.operator}${this.expr(e.argument, PY_ORDER.UNARY_SIGN)}`, PY_ORDER.UNARY_SIGN];
        }
        throw new Unsupported();
      }
      case "BinaryExpression": {
        const op = BINARY[e.operator];
        if (!op) throw new Unsupported();
        const [symbol, order] = op;
        return [`${this.expr(e.left, order, "left")} ${symbol} ${this.expr(e.right, order, "right")}`, order];
      }
      case "LogicalExpression": {
        if (e.operator === "??") throw new Unsupported();
        const and = e.operator === "&&";
        const order = and ? PY_ORDER.LOGICAL_AND : PY_ORDER.LOGICAL_OR;
        return [`${this.expr(e.left, order, "left")} ${and ? "and" : "or"} ${this.expr(e.right, order, "right")}`, order];
      }
      case "ConditionalExpression":
        return [
          `${this.expr(e.consequent, PY_ORDER.CONDITIONAL, "left")} if ${this.expr(e.test, PY_ORDER.CONDITIONAL)} else ${this.expr(e.alternate, PY_ORDER.CONDITIONAL, "right")}`,
          PY_ORDER.CONDITIONAL,
        ];
      case "MemberExpression": {
        if (e.computed) return [`${this.expr(e.object, PY_ORDER.MEMBER, "left")}[${this.expr(e.property, PY_ORDER.NONE)}]`, PY_ORDER.MEMBER];
        if (e.property.type !== "Identifier") throw new Unsupported();
        const prop = e.property.name;
        if (prop === "length") return [`len(${this.expr(e.object, PY_ORDER.NONE)})`, PY_ORDER.FUNCTION_CALL];
        const dotted = this.dotted(e);
        const owner = dotted?.slice(0, dotted.lastIndexOf(".")) ?? "";
        const ownerLast = owner.slice(owner.lastIndexOf(".") + 1);
        if (dotted && isUpper(prop.charAt(0)) && isUpper(ownerLast.charAt(0))) return [pyValue(dotted), PY_ORDER.MEMBER];
        return [`${this.expr(e.object, PY_ORDER.MEMBER, "left")}.${camelToSnake(prop)}`, PY_ORDER.MEMBER];
      }
      case "CallExpression":
        return [this.call(e), PY_ORDER.FUNCTION_CALL];
      case "ArrowFunctionExpression": {
        if (e.body.type === "BlockStatement") throw new Unsupported();
        const params = e.params.map((p) => {
          if (p.type !== "Identifier") throw new Unsupported();
          return pyIdentifier(p.name);
        });
        return [`lambda${params.length ? ` ${params.join(", ")}` : ""}: ${this.expr(e.body, PY_ORDER.LAMBDA)}`, PY_ORDER.LAMBDA];
      }
      default:
        throw new Unsupported();
    }
  }

  private call(e: A.CallExpression): string {
    const callee = e.callee;
    const name = this.dotted(callee);
    if (name && GLOBAL_FUNCTIONS[name]) return `${GLOBAL_FUNCTIONS[name]}(${this.args(e.arguments).join(", ")})`;
    if (callee.type === "MemberExpression" && !callee.computed && callee.property.type === "Identifier") {
      const method = callee.property.name;
      const receiver = this.expr(callee.object, PY_ORDER.MEMBER, "left");
      const args = this.args(e.arguments);
      if (method === "shift" && args.length === 0) return `${receiver}.pop(0)`;
      if (method === "unshift" && args.length === 1) return `${receiver}.insert(0, ${args[0]})`;
      if (method === "includes" && args.length === 1) {
        return `${pyWrap(args[0] ?? "", PY_ORDER.NONE, PY_ORDER.RELATIONAL, "left")} in ${pyWrap(receiver, PY_ORDER.MEMBER, PY_ORDER.RELATIONAL, "right")}`;
      }
      const renamed = METHOD_RENAMES[method] ?? camelToSnake(method);
      return `${receiver}.${renamed}(${args.join(", ")})`;
    }
    if (callee.type === "Identifier") return `${camelToSnake(callee.name)}(${this.args(e.arguments).join(", ")})`;
    throw new Unsupported();
  }
}

/** Python lines for TypeScript statements, or null when they cannot be expressed in Python. */
export function tsStatementsToPython(code: string): string[] | null {
  const outcome = parseTs(code);
  if (!outcome.ok) return null;
  try {
    return new Printer().statements(outcome.parsed.program.body);
  } catch (e) {
    if (e instanceof Unsupported) return null;
    throw e;
  }
}

/** Python code for a TypeScript expression, or null when it cannot be expressed in Python. */
export function tsExpressionToPython(code: string): string | null {
  const outcome = parseTs(`(${code}\n)`);
  if (!outcome.ok) return null;
  const first = outcome.parsed.program.body[0];
  if (!first || first.type !== "ExpressionStatement" || outcome.parsed.program.body.length !== 1) return null;
  try {
    return new Printer().expr(first.expression, PY_ORDER.NONE);
  } catch (e) {
    if (e instanceof Unsupported) return null;
    throw e;
  }
}
