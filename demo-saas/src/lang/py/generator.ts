/**
 * Blocks -> MakeCode Python: snake_case API names, UPPER_SNAKE enum members, event handlers
 * as `def on_forever():` + `basic.forever(on_forever)`, `global` declarations inside handlers
 * that assign globals, `pass` for empty bodies.
 */
import { pyEnumSuffix, pyValue } from "../../blocks/catalog";
import { analyzeProgram, elementType, type ProgramInfo } from "../common/analysis";
import { type ArgInfo, argOf, argsOf, outputCheckOf, specOf } from "../common/catalog";
import { type SlotKind, type TemplateHost, fillTemplate, slotSide } from "../common/template";
import { INDENT, formatNumber, indent, ledRows, pyIdentifier } from "../common/text";
import type { BlockNode, VarRef, WorkspaceModel } from "../model";
import { PY_ORDER, type Side, orderByName, pyOrderFor, pyWrap } from "../order";
import { emptyInputCode } from "../ts/generator";
import { tsExpressionToPython, tsStatementsToPython } from "../ts/toPy";

type Expr = [code: string, order: number];

const COMPARE: Record<string, string> = { EQ: "==", NEQ: "!=", LT: "<", LTE: "<=", GT: ">", GTE: ">=" };

const ARITHMETIC: Record<string, [string, number]> = {
  ADD: ["+", PY_ORDER.ADDITIVE],
  MINUS: ["-", PY_ORDER.ADDITIVE],
  MULTIPLY: ["*", PY_ORDER.MULTIPLICATIVE],
  DIVIDE: ["/", PY_ORDER.MULTIPLICATIVE],
  POWER: ["**", PY_ORDER.EXPONENTIATION],
};

/** Python type of a TypeScript type, for annotated declarations. */
function pyType(tsType: string): string {
  if (tsType.endsWith("[]")) {
    const element = elementType(tsType);
    return `List[${element === "string" ? "str" : element === "boolean" ? "bool" : element}]`;
  }
  return tsType;
}

interface FunctionScope {
  /** Globals assigned in this function (need a `global` statement). */
  globals: string[];
  /** Parameters (local names). */
  locals: Set<string>;
}

interface Chunk {
  lines: string[];
  /** Function definitions are separated from their neighbours by a blank line. */
  isDef: boolean;
}

/** Generates the Python program of a block workspace model. */
export function generatePython(model: WorkspaceModel): string {
  return new PyGenerator(analyzeProgram(model)).program();
}

class PyGenerator {
  private readonly usedNames = new Set<string>();
  private readonly functions: FunctionScope[] = [];
  private readonly scopes: string[][] = [];

  constructor(private readonly info: ProgramInfo) {}

  program(): string {
    const chunks: Chunk[] = [];
    for (const v of this.info.hoisted) chunks.push({ lines: [this.declaration(v)], isDef: false });
    for (const top of this.info.tops) {
      if (top.type === "basic_on_start") {
        for (let b = top.input("HANDLER"); b; b = b.next()) {
          if (!b.isEnabled) continue;
          const lines = this.statement(b);
          if (lines.length > 0) chunks.push({ lines, isDef: lines[0]?.startsWith("def ") ?? false });
        }
      } else {
        const lines = this.statement(top);
        if (lines.length > 0) chunks.push({ lines, isDef: true });
      }
    }
    const out: string[] = [];
    let previous: Chunk | null = null;
    for (const chunk of chunks) {
      if (previous && (previous.isDef || chunk.isDef)) out.push("");
      out.push(...chunk.lines);
      previous = chunk;
    }
    return out.length > 0 ? `${out.join("\n")}\n` : "";
  }

  /* ---------------- names and scopes ---------------- */

  private declaration(v: VarRef): string {
    const type = this.info.typeOf(v);
    const name = pyIdentifier(v.name);
    if (type === "number") return `${name} = 0`;
    if (type === "string") return `${name} = ""`;
    if (type === "boolean") return `${name} = False`;
    if (type.endsWith("[]")) return `${name}: ${pyType(type)} = []`;
    return `${name}: ${type} = None`;
  }

  private varName(block: BlockNode, field = "VAR"): string {
    const v = block.variable(field);
    return pyIdentifier(v?.name ?? argOf(block.type, field)?.initial ?? "item");
  }

  private uniqueName(base: string): string {
    let name = base;
    for (let n = 2; this.usedNames.has(name); n++) name = `${base}${n}`;
    this.usedNames.add(name);
    return name;
  }

  /** Records an assignment to the variable in `block`'s `field` (for `global` statements). */
  private noteAssignment(block: BlockNode, field = "VAR"): void {
    const scope = this.functions[this.functions.length - 1];
    const v = block.variable(field);
    if (!scope || !v || !this.info.globalIds.has(v.id)) return;
    const name = pyIdentifier(v.name);
    if (!scope.locals.has(name) && !scope.globals.includes(name)) scope.globals.push(name);
  }

  /** Body of a `def`: a new function scope, `global` line first, "pass" when empty. */
  private functionBody(params: string[], build: () => string[]): string[] {
    const scope: FunctionScope = { globals: [], locals: new Set(params) };
    this.functions.push(scope);
    this.scopes.push(params);
    let lines: string[];
    try {
      lines = build();
    } finally {
      this.functions.pop();
      this.scopes.pop();
    }
    const body = lines.length > 0 ? lines : ["pass"];
    return indent(scope.globals.length > 0 ? [`global ${scope.globals.join(", ")}`, ...body] : body);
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
    const taken = new Set<string>([...this.info.globalNames].map(pyIdentifier));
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
    return indent(lines.length > 0 ? lines : ["pass"]);
  }

  private event(b: BlockNode, base: string, register: (handler: string) => string): string[] {
    const name = this.uniqueName(base);
    return [`def ${name}():`, ...this.functionBody([], () => this.stack(b.input("HANDLER"))), register(name)];
  }

  private enumField(b: BlockNode, field: string): string {
    return b.field(field) ?? argOf(b.type, field)?.options?.[0]?.[1] ?? "";
  }

  private statement(b: BlockNode): string[] {
    switch (b.type) {
      case "basic_on_start":
        return this.stack(b.input("HANDLER"));
      case "basic_show_leds":
        return ["basic.show_leds(\"\"\"", ...ledRows(b.field("LEDS") ?? "", 5).map((r) => INDENT + r), `${INDENT}""")`];
      case "input_on_button_pressed": {
        const button = this.enumField(b, "BUTTON");
        return this.event(b, `on_button_pressed_${pyEnumSuffix(button)}`, (h) => `input.on_button_pressed(${pyValue(button)}, ${h})`);
      }
      case "input_on_gesture": {
        const gesture = this.enumField(b, "GESTURE");
        return this.event(b, `on_gesture_${pyEnumSuffix(gesture)}`, (h) => `input.on_gesture(${pyValue(gesture)}, ${h})`);
      }
      case "input_on_pin_pressed":
      case "input_on_pin_released": {
        const pin = this.enumField(b, "NAME");
        const released = b.type === "input_on_pin_released" || b.field("EVENT") === "TouchButtonEvent.Released";
        const kind = released ? "released" : "pressed";
        return this.event(b, `on_pin_${kind}_${pyEnumSuffix(pin)}`, (h) => `input.on_pin_${kind}(${pyValue(pin)}, ${h})`);
      }
      case "input_on_sound": {
        const sound = this.enumField(b, "SOUND");
        return this.event(b, `on_sound_${pyEnumSuffix(sound)}`, (h) => `input.on_sound(${pyValue(sound)}, ${h})`);
      }
      case "input_on_logo_event": {
        const action = this.enumField(b, "ACTION");
        return this.event(b, `on_logo_${pyEnumSuffix(action)}`, (h) => `input.on_logo_event(${pyValue(action)}, ${h})`);
      }
      case "music_on_event": {
        const value = this.enumField(b, "VALUE");
        return this.event(b, `on_${pyEnumSuffix(value)}`, (h) => `music.on_event(${pyValue(value)}, ${h})`);
      }
      case "pins_on_pulsed": {
        const pin = this.enumField(b, "NAME");
        const pulse = this.enumField(b, "PULSE");
        return this.event(
          b,
          `on_pulsed_${pyEnumSuffix(pin)}_${pyEnumSuffix(pulse)}`,
          (h) => `pins.on_pulsed(${pyValue(pin)}, ${pyValue(pulse)}, ${h})`,
        );
      }
      case "variables_set": {
        this.noteAssignment(b);
        const name = this.varName(b);
        const value = this.value(b, "VALUE", PY_ORDER.NONE);
        const v = b.variable("VAR");
        if (this.info.inlineDecls.has(b.id) && value === "[]" && v) return [`${name}: ${pyType(this.info.typeOf(v))} = []`];
        return [`${name} = ${value}`];
      }
      case "math_change":
        this.noteAssignment(b);
        return [`${this.varName(b)} += ${this.value(b, "DELTA", PY_ORDER.NONE)}`];
      case "controls_if":
        return this.ifStatement(b);
      case "loops_repeat": {
        const i = this.counterName();
        return [`for ${i} in range(${this.value(b, "TIMES", PY_ORDER.NONE)}):`, ...this.withScope([i], () => this.body(b.input("DO")))];
      }
      case "loops_for": {
        this.noteAssignment(b);
        const name = this.varName(b);
        const to = b.input("TO");
        let end: string;
        if (to && to.isEnabled && (to.type === "math_number" || /^math_number_minmax/.test(to.type))) {
          end = formatNumber(String(Number(to.field(to.type === "math_number" ? "NUM" : "SLIDER") ?? 0) + 1));
        } else {
          end = `${this.value(b, "TO", PY_ORDER.ADDITIVE, "left")} + 1`;
        }
        return [`for ${name} in range(${end}):`, ...this.withScope([name], () => this.body(b.input("DO")))];
      }
      case "procedures_defnoreturn":
      case "procedures_defreturn": {
        const params = b.procParams().map((p) => pyIdentifier(p.name));
        const head = `def ${pyIdentifier(b.procName())}(${params.join(", ")}):`;
        return [
          head,
          ...this.functionBody(params, () => {
            const lines = this.stack(b.input("STACK"));
            if (b.type === "procedures_defreturn" && b.input("RETURN")) lines.push(`return ${this.value(b, "RETURN", PY_ORDER.NONE)}`);
            return lines;
          }),
        ];
      }
      case "procedures_callnoreturn":
        return [this.call(b)];
      case "functions_return": {
        const value = b.input("RETURN_VALUE");
        return [value && value.isEnabled ? `return ${this.value(b, "RETURN_VALUE", PY_ORDER.NONE)}` : "return"];
      }
      case "procedures_ifreturn": {
        const ret = b.inputNames().includes("VALUE") && b.input("VALUE") ? `return ${this.value(b, "VALUE", PY_ORDER.NONE)}` : "return";
        return [`if ${this.value(b, "CONDITION", PY_ORDER.NONE)}:`, INDENT + ret];
      }
      case "typescript_statement": {
        const code = b.field("CODE") ?? "";
        if (!code.trim()) return [];
        return tsStatementsToPython(code) ?? code.split("\n").map((line) => `# ${line}`);
      }
      default:
        break;
    }
    const spec = specOf(b.type);
    if (!spec) return [];
    if (outputCheckOf(b.type) !== undefined) return this.expression(b)[0].split("\n");
    if (spec.py === "custom") return [];
    return this.template(b, spec.py);
  }

  private ifStatement(b: BlockNode): string[] {
    const names = b.inputNames();
    const lines: string[] = [];
    names
      .filter((n) => /^IF\d+$/.test(n))
      .forEach((cond, i) => {
        lines.push(`${i === 0 ? "if" : "elif"} ${this.value(b, cond, PY_ORDER.NONE)}:`);
        lines.push(...this.body(b.input(`DO${cond.slice(2)}`)));
      });
    if (names.includes("ELSE")) lines.push("else:", ...this.body(b.input("ELSE")));
    return lines;
  }

  private call(b: BlockNode): string {
    const args = b
      .inputNames()
      .filter((n) => /^ARG\d+$/.test(n))
      .map((n) => this.value(b, n, PY_ORDER.NONE));
    return `${pyIdentifier(b.procName())}(${args.join(", ")})`;
  }

  private template(b: BlockNode, source: string): string[] {
    let template = source;
    const def = /^def ([A-Za-z_][A-Za-z0-9_]*)\(/.exec(template);
    const binders = argsOf(b.type)
      .filter((a) => a.kind === "variable")
      .map((a) => this.varName(b, a.name));
    if (def?.[1]) {
      const base = def[1];
      const name = this.uniqueName(base);
      if (name !== base) template = template.replace(new RegExp(`(?<![\\w.])${base}(?!\\w)`, "g"), name);
    } else if (b.type === "loops_for_of") {
      this.noteAssignment(b);
    }
    const host: TemplateHost = {
      value: (block, input, slot) => this.slotValue(block, input, slot),
      body: (block, input) => (def ? this.functionBody(binders, () => this.stack(block.input(input))) : this.body(block.input(input))),
      field: (block, arg) => this.fieldCode(block, arg),
    };
    return this.withScope(binders, () => fillTemplate(b, template, host));
  }

  /* ---------------- values ---------------- */

  private slotValue(b: BlockNode, input: string, slot: SlotKind): string {
    if (slot === "receiver") return this.value(b, input, PY_ORDER.MEMBER, slotSide(slot));
    if (slot === "relationalRight") return this.value(b, input, PY_ORDER.RELATIONAL, slotSide(slot));
    return this.value(b, input, PY_ORDER.NONE);
  }

  private value(b: BlockNode, input: string, outer: number, side: Side = "none"): string {
    const child = b.input(input);
    if (!child || !child.isEnabled) return emptyInputCode(b.type, input, "py");
    const [code, order] = this.expression(child);
    return pyWrap(code, order, outer, side);
  }

  private fieldCode(b: BlockNode, arg: ArgInfo): string {
    if (arg.kind === "variable") return this.varName(b, arg.name);
    const value = b.field(arg.name) ?? arg.initial ?? "";
    if (arg.fieldType === "field_slider" || arg.fieldType === "field_note" || arg.kind === "number") return formatNumber(value);
    return pyValue(value);
  }

  private isStringValue(b: BlockNode | null): boolean {
    if (!b || !b.isEnabled) return true;
    return this.info.valueType(b) === "string";
  }

  private expression(b: BlockNode): Expr {
    switch (b.type) {
      case "variables_get":
        return [this.varName(b), PY_ORDER.ATOMIC];
      case "math_number": {
        const n = formatNumber(b.field("NUM"));
        return [n, n.startsWith("-") ? PY_ORDER.UNARY_SIGN : PY_ORDER.ATOMIC];
      }
      case "text":
        return [JSON.stringify(b.field("TEXT") ?? ""), PY_ORDER.ATOMIC];
      case "logic_boolean":
        return [b.field("BOOL") === "FALSE" ? "False" : "True", PY_ORDER.ATOMIC];
      case "logic_compare": {
        const op = COMPARE[b.field("OP") ?? "EQ"] ?? "==";
        const o = PY_ORDER.RELATIONAL;
        return [`${this.value(b, "A", o, "left")} ${op} ${this.value(b, "B", o, "right")}`, o];
      }
      case "logic_operation": {
        const and = b.field("OP") !== "OR";
        const o = and ? PY_ORDER.LOGICAL_AND : PY_ORDER.LOGICAL_OR;
        return [`${this.value(b, "A", o, "left")} ${and ? "and" : "or"} ${this.value(b, "B", o, "right")}`, o];
      }
      case "logic_negate":
        return [`not (${this.value(b, "BOOL", PY_ORDER.NONE)})`, PY_ORDER.LOGICAL_NOT];
      case "math_arithmetic": {
        const [op, o] = ARITHMETIC[b.field("OP") ?? "ADD"] ?? ARITHMETIC.ADD!;
        return [`${this.value(b, "A", o, "left")} ${op} ${this.value(b, "B", o, "right")}`, o];
      }
      case "math_modulo": {
        const o = PY_ORDER.MULTIPLICATIVE;
        return [`${this.value(b, "DIVIDEND", o, "left")} % ${this.value(b, "DIVISOR", o, "right")}`, o];
      }
      case "math_degrees_to_radians":
        return [`${this.value(b, "VALUE", PY_ORDER.MULTIPLICATIVE, "left")} * Math.PI / 180`, PY_ORDER.MULTIPLICATIVE];
      case "math_min_max": {
        const fn = b.field("OP") === "Math.max" ? "max" : "min";
        return [`${fn}(${this.value(b, "A", PY_ORDER.NONE)}, ${this.value(b, "B", PY_ORDER.NONE)})`, PY_ORDER.FUNCTION_CALL];
      }
      case "text_length":
        return [`len(${this.value(b, "VALUE", PY_ORDER.NONE)})`, PY_ORDER.FUNCTION_CALL];
      case "text_includes": {
        const o = PY_ORDER.RELATIONAL;
        return [`${this.value(b, "SEARCH", o, "left")} in ${this.value(b, "TEXT", o, "right")}`, o];
      }
      case "text_join":
        return this.join(b);
      case "lists_create_with": {
        const items = b
          .inputNames()
          .filter((n) => /^ADD\d+$/.test(n))
          .map((n) => this.value(b, n, PY_ORDER.NONE));
        return [`[${items.join(", ")}]`, PY_ORDER.ATOMIC];
      }
      case "procedures_callreturn":
        return [this.call(b), PY_ORDER.FUNCTION_CALL];
      case "images_create_image":
      case "images_create_big_image": {
        const big = b.type === "images_create_big_image";
        const rows = ledRows(b.field("LEDS") ?? "", big ? 10 : 5).map((r) => INDENT + r);
        const fn = big ? "create_big_image" : "create_image";
        return [[`images.${fn}("""`, ...rows, `${INDENT}""")`].join("\n"), PY_ORDER.FUNCTION_CALL];
      }
      case "music_string_playable": {
        const melody = `${(b.field("MELODY") ?? "").trimEnd()} `;
        return [`music.string_playable(${JSON.stringify(melody)}, ${this.value(b, "TEMPO", PY_ORDER.NONE)})`, PY_ORDER.FUNCTION_CALL];
      }
      case "typescript_expression": {
        const code = b.field("CODE") || "None";
        return [tsExpressionToPython(code) ?? code, PY_ORDER.NONE];
      }
      default:
        break;
    }
    const spec = specOf(b.type);
    if (!spec || spec.py === "custom") return ["None", PY_ORDER.ATOMIC];
    return [this.template(b, spec.py).join("\n"), pyOrderFor(orderByName(spec.order))];
  }

  private join(b: BlockNode): Expr {
    const names = b.inputNames().filter((n) => /^ADD\d+$/.test(n));
    if (names.length === 0) return ["\"\"", PY_ORDER.ATOMIC];
    const parts = names.map((n, i) => {
      const child = b.input(n);
      if (this.isStringValue(child)) return this.value(b, n, PY_ORDER.ADDITIVE, i === 0 ? "left" : "right");
      return `str(${this.value(b, n, PY_ORDER.NONE)})`;
    });
    if (parts.length === 1) return [parts[0] ?? "\"\"", this.isStringValue(b.input(names[0] ?? "")) ? PY_ORDER.ADDITIVE : PY_ORDER.FUNCTION_CALL];
    return [parts.join(" + "), PY_ORDER.ADDITIVE];
  }
}
