/**
 * Blocks -> TypeScript, in MakeCode's dialect: 4-space indentation, no semicolons,
 * `function () {}` callbacks, global declarations at the top, "on start" contents emitted as
 * top-level statements at the position of the on start block.
 */
import { analyzeProgram, defaultValue, type ProgramInfo } from "../common/analysis";
import { type ArgInfo, argOf, argsOf, outputCheckOf, specOf } from "../common/catalog";
import { type SlotKind, type TemplateHost, fillTemplate, slotSide } from "../common/template";
import { INDENT, formatNumber, indent, ledRows, tsIdentifier } from "../common/text";
import type { BlockNode, VarRef, WorkspaceModel } from "../model";
import { ORDER, type Side, orderByName, wrap } from "../order";

type Expr = [code: string, order: number];

const COMPARE: Record<string, [string, number]> = {
  EQ: ["==", ORDER.EQUALITY],
  NEQ: ["!=", ORDER.EQUALITY],
  LT: ["<", ORDER.RELATIONAL],
  LTE: ["<=", ORDER.RELATIONAL],
  GT: [">", ORDER.RELATIONAL],
  GTE: [">=", ORDER.RELATIONAL],
};

const ARITHMETIC: Record<string, [string, number]> = {
  ADD: ["+", ORDER.ADDITION],
  MINUS: ["-", ORDER.SUBTRACTION],
  MULTIPLY: ["*", ORDER.MULTIPLICATION],
  DIVIDE: ["/", ORDER.DIVISION],
  POWER: ["**", ORDER.EXPONENTIATION],
};

/** Code used for an empty value input, by the input's type check. */
export function emptyInputCode(type: string, input: string, lang: "ts" | "py"): string {
  const ts = lang === "ts";
  let check = argOf(type, input)?.check ?? null;
  if (/^IF\d+$/.test(input) || type === "logic_operation" || type === "logic_negate") check = "Boolean";
  else if (type === "text_join" || type === "text_length") check = "String";
  else if (type === "logic_compare" || type === "math_arithmetic" || type === "variables_set" || type === "math_change") check = "Number";
  switch (check) {
    case "Number":
      return "0";
    case "String":
      return "\"\"";
    case "Boolean":
      return ts ? "false" : "False";
    case "Array":
      return "[]";
    default:
      return ts ? "null" : "None";
  }
}

/** Generates the TypeScript program of a block workspace model. */
export function generateTypeScript(model: WorkspaceModel): string {
  return new TsGenerator(analyzeProgram(model)).program();
}

class TsGenerator {
  /** Names bound by enclosing loops, handlers and functions (for picking loop counter names). */
  private readonly scopes: string[][] = [];

  private readonly host: TemplateHost = {
    value: (block, input, slot) => this.slotValue(block, input, slot),
    body: (block, input) => this.body(block.input(input)),
    field: (block, arg) => this.fieldCode(block, arg),
  };

  constructor(private readonly info: ProgramInfo) {}

  program(): string {
    const lines: string[] = [];
    for (const v of this.info.hoisted) lines.push(this.declaration(v));
    for (const top of this.info.tops) {
      if (top.type === "basic_on_start") lines.push(...this.stack(top.input("HANDLER")));
      else lines.push(...this.statement(top));
    }
    return lines.length > 0 ? `${lines.join("\n")}\n` : "";
  }

  /* ---------------- declarations and names ---------------- */

  private declaration(v: VarRef): string {
    const type = this.info.typeOf(v);
    const name = tsIdentifier(v.name);
    const value = defaultValue(type);
    return type === "number" || type === "string" || type === "boolean" ? `let ${name} = ${value}` : `let ${name}: ${type} = ${value}`;
  }

  private varName(block: BlockNode, field = "VAR"): string {
    const v = block.variable(field);
    return tsIdentifier(v?.name ?? argOf(block.type, field)?.initial ?? "item");
  }

  private withScope<T>(names: string[], run: () => T): T {
    this.scopes.push(names);
    try {
      return run();
    } finally {
      this.scopes.pop();
    }
  }

  private counterName(): string {
    const taken = new Set<string>([...this.info.globalNames].map(tsIdentifier));
    for (const scope of this.scopes) for (const name of scope) taken.add(name);
    let name = "index";
    for (let n = 2; taken.has(name); n++) name = `index${n}`;
    return name;
  }

  /* ---------------- statements ---------------- */

  private stack(first: BlockNode | null): string[] {
    const lines: string[] = [];
    for (let b = first; b; b = b.next()) {
      if (b.isEnabled) lines.push(...this.statement(b));
    }
    return lines;
  }

  private body(first: BlockNode | null): string[] {
    const lines = this.stack(first);
    return lines.length > 0 ? indent(lines) : [INDENT];
  }

  private statement(b: BlockNode): string[] {
    switch (b.type) {
      case "basic_on_start":
        return this.stack(b.input("HANDLER"));
      case "basic_show_leds":
        return ["basic.showLeds(`", ...ledRows(b.field("LEDS") ?? "", 5).map((r) => INDENT + r), `${INDENT}\`)`];
      case "input_on_pin_pressed": {
        const fn = b.field("EVENT") === "TouchButtonEvent.Released" ? "onPinReleased" : "onPinPressed";
        return [`input.${fn}(${b.field("NAME") ?? "TouchPin.P0"}, function () {`, ...this.body(b.input("HANDLER")), "})"];
      }
      case "variables_set":
        return [this.assignment(b)];
      case "math_change":
        return [`${this.varName(b)} += ${this.value(b, "DELTA", ORDER.ASSIGNMENT)}`];
      case "controls_if":
        return this.ifStatement(b);
      case "loops_repeat": {
        const i = this.counterName();
        const times = this.value(b, "TIMES", ORDER.RELATIONAL, "right");
        return [`for (let ${i} = 0; ${i} < ${times}; ${i}++) {`, ...this.withScope([i], () => this.body(b.input("DO"))), "}"];
      }
      case "procedures_defnoreturn":
      case "procedures_defreturn":
        return this.functionDeclaration(b);
      case "procedures_callnoreturn":
        return [this.call(b)];
      case "functions_return": {
        const value = b.input("RETURN_VALUE");
        return [value && value.isEnabled ? `return ${this.value(b, "RETURN_VALUE", ORDER.NONE)}` : "return"];
      }
      case "procedures_ifreturn": {
        const ret = b.inputNames().includes("VALUE") && b.input("VALUE") ? `return ${this.value(b, "VALUE", ORDER.NONE)}` : "return";
        return [`if (${this.value(b, "CONDITION", ORDER.NONE)}) {`, INDENT + ret, "}"];
      }
      case "typescript_statement": {
        const code = b.field("CODE") ?? "";
        return code.trim() ? code.split("\n") : [];
      }
      default:
        break;
    }
    const spec = specOf(b.type);
    if (!spec) return [];
    if (outputCheckOf(b.type) !== undefined) return this.expression(b)[0].split("\n");
    if (spec.ts === "custom") return [];
    return this.template(b, spec.ts);
  }

  private assignment(b: BlockNode): string {
    const name = this.varName(b);
    const value = this.value(b, "VALUE", ORDER.ASSIGNMENT);
    if (!this.info.inlineDecls.has(b.id)) return `${name} = ${value}`;
    const v = b.variable("VAR");
    if (value === "[]" && v) return `let ${name}: ${this.info.typeOf(v)} = []`;
    return `let ${name} = ${value}`;
  }

  private ifStatement(b: BlockNode): string[] {
    const names = b.inputNames();
    const branches = names.filter((n) => /^IF\d+$/.test(n));
    const lines: string[] = [];
    branches.forEach((cond, i) => {
      const n = cond.slice(2);
      const test = this.value(b, cond, ORDER.NONE);
      lines.push(i === 0 ? `if (${test}) {` : `} else if (${test}) {`);
      lines.push(...this.body(b.input(`DO${n}`)));
    });
    if (names.includes("ELSE")) lines.push("} else {", ...this.body(b.input("ELSE")));
    lines.push("}");
    return lines;
  }

  private functionDeclaration(b: BlockNode): string[] {
    const params = b.procParams();
    const signature = params.map((p) => `${tsIdentifier(p.name)}: ${this.info.typeOf(p)}`).join(", ");
    const returnType = this.returnType(b);
    const head = `function ${tsIdentifier(b.procName())} (${signature})${returnType ? `: ${returnType}` : ""} {`;
    const lines = this.withScope(
      params.map((p) => tsIdentifier(p.name)),
      () => {
        const body = this.stack(b.input("STACK"));
        if (b.type === "procedures_defreturn" && b.input("RETURN")) body.push(`return ${this.value(b, "RETURN", ORDER.NONE)}`);
        return body;
      },
    );
    return [head, ...(lines.length > 0 ? indent(lines) : [INDENT]), "}"];
  }

  /** Type of the value a function returns, or null when it returns nothing. */
  private returnType(def: BlockNode): string | null {
    if (def.type === "procedures_defreturn") {
      const ret = def.input("RETURN");
      if (ret) return this.info.valueType(ret) ?? "number";
    }
    let found: string | null = null;
    const visit = (b: BlockNode | null): void => {
      for (let s = b; s && found === null; s = s.next()) {
        if (!s.isEnabled) continue;
        if (s.type === "functions_return" || s.type === "procedures_ifreturn") {
          const value = s.input(s.type === "functions_return" ? "RETURN_VALUE" : "VALUE");
          if (value) {
            found = this.info.valueType(value) ?? "number";
            return;
          }
        }
        for (const name of s.inputNames()) {
          const child = s.input(name);
          if (child && outputCheckOf(child.type) === undefined) visit(child);
        }
      }
    };
    visit(def.input("STACK"));
    return found;
  }

  private call(b: BlockNode): string {
    const args = b
      .inputNames()
      .filter((n) => /^ARG\d+$/.test(n))
      .map((n) => this.value(b, n, ORDER.NONE));
    return `${tsIdentifier(b.procName())}(${args.join(", ")})`;
  }

  private template(b: BlockNode, template: string): string[] {
    const binders = argsOf(b.type)
      .filter((a) => a.kind === "variable")
      .map((a) => this.varName(b, a.name));
    return this.withScope(binders, () => fillTemplate(b, template, this.host));
  }

  /* ---------------- values ---------------- */

  private slotValue(b: BlockNode, input: string, slot: SlotKind): string {
    if (slot === "receiver") return this.value(b, input, ORDER.MEMBER, slotSide(slot));
    if (slot === "relationalRight") return this.value(b, input, ORDER.RELATIONAL, slotSide(slot));
    return this.value(b, input, ORDER.NONE);
  }

  private value(b: BlockNode, input: string, outer: number, side: Side = "none"): string {
    const child = b.input(input);
    if (!child || !child.isEnabled) return emptyInputCode(b.type, input, "ts");
    const [code, order] = this.expression(child);
    return wrap(code, order, outer, side);
  }

  private fieldCode(b: BlockNode, arg: ArgInfo): string {
    if (arg.kind === "variable") return this.varName(b, arg.name);
    const value = b.field(arg.name) ?? arg.initial ?? "";
    if (arg.fieldType === "field_slider" || arg.fieldType === "field_note" || arg.kind === "number") return formatNumber(value);
    return value;
  }

  private isStringValue(b: BlockNode | null): boolean {
    if (!b || !b.isEnabled) return true; // empty input -> ""
    return this.info.valueType(b) === "string";
  }

  private expression(b: BlockNode): Expr {
    switch (b.type) {
      case "variables_get":
        return [this.varName(b), ORDER.ATOMIC];
      case "math_number": {
        const n = formatNumber(b.field("NUM"));
        return [n, n.startsWith("-") ? ORDER.UNARY_NEGATION : ORDER.ATOMIC];
      }
      case "text":
        return [JSON.stringify(b.field("TEXT") ?? ""), ORDER.ATOMIC];
      case "logic_boolean":
        return [b.field("BOOL") === "FALSE" ? "false" : "true", ORDER.ATOMIC];
      case "logic_compare": {
        const [op, order] = COMPARE[b.field("OP") ?? "EQ"] ?? COMPARE.EQ!;
        return [`${this.value(b, "A", order, "left")} ${op} ${this.value(b, "B", order, "right")}`, order];
      }
      case "logic_operation": {
        const and = b.field("OP") !== "OR";
        const order = and ? ORDER.LOGICAL_AND : ORDER.LOGICAL_OR;
        return [`${this.value(b, "A", order, "left")} ${and ? "&&" : "||"} ${this.value(b, "B", order, "right")}`, order];
      }
      case "logic_negate":
        return [`!(${this.value(b, "BOOL", ORDER.NONE)})`, ORDER.LOGICAL_NOT];
      case "math_arithmetic": {
        const [op, order] = ARITHMETIC[b.field("OP") ?? "ADD"] ?? ARITHMETIC.ADD!;
        return [`${this.value(b, "A", order, "left")} ${op} ${this.value(b, "B", order, "right")}`, order];
      }
      case "math_modulo":
        return [`${this.value(b, "DIVIDEND", ORDER.MODULUS, "left")} % ${this.value(b, "DIVISOR", ORDER.MODULUS, "right")}`, ORDER.MODULUS];
      case "math_degrees_to_radians":
        return [`${this.value(b, "VALUE", ORDER.MULTIPLICATION, "left")} * Math.PI / 180`, ORDER.DIVISION];
      case "text_length":
        return [`${this.value(b, "VALUE", ORDER.MEMBER, "left")}.length`, ORDER.MEMBER];
      case "text_join":
        return this.join(b);
      case "lists_create_with": {
        const items = b
          .inputNames()
          .filter((n) => /^ADD\d+$/.test(n))
          .map((n) => this.value(b, n, ORDER.NONE));
        return [`[${items.join(", ")}]`, ORDER.ATOMIC];
      }
      case "procedures_callreturn":
        return [this.call(b), ORDER.FUNCTION_CALL];
      case "images_create_image":
      case "images_create_big_image": {
        const big = b.type === "images_create_big_image";
        const rows = ledRows(b.field("LEDS") ?? "", big ? 10 : 5).map((r) => INDENT + r);
        const fn = big ? "createBigImage" : "createImage";
        return [[`images.${fn}(\``, ...rows, `${INDENT}\`)`].join("\n"), ORDER.FUNCTION_CALL];
      }
      case "music_string_playable": {
        const melody = `${(b.field("MELODY") ?? "").trimEnd()} `;
        return [`music.stringPlayable(${JSON.stringify(melody)}, ${this.value(b, "TEMPO", ORDER.NONE)})`, ORDER.FUNCTION_CALL];
      }
      case "typescript_expression":
        return [b.field("CODE") || "null", ORDER.NONE];
      default:
        break;
    }
    const spec = specOf(b.type);
    if (!spec || spec.ts === "custom") return ["null", ORDER.ATOMIC];
    return [this.template(b, spec.ts).join("\n"), orderByName(spec.order)];
  }

  private join(b: BlockNode): Expr {
    const names = b.inputNames().filter((n) => /^ADD\d+$/.test(n));
    if (names.length === 0) return ["\"\"", ORDER.ATOMIC];
    const firstIsString = names.length > 1 && this.isStringValue(b.input(names[0] ?? ""));
    const parts = names.map((n, i) => this.value(b, n, ORDER.ADDITION, i === 0 && firstIsString ? "left" : "right"));
    return [(firstIsString ? parts : ["\"\"", ...parts]).join(" + "), ORDER.ADDITION];
  }
}
