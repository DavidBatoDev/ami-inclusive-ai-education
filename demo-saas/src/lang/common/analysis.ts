/**
 * Whole-program analysis shared by the TypeScript and Python generators:
 * which top-level blocks are emitted and in what order, which variables are globals, which
 * globals are declared at the top ("hoisted") and which are declared by their first
 * "set" in on start, and the TypeScript type of every variable.
 */
import type { BlockNode, VarRef, WorkspaceModel } from "../model";
import { argOf, argsOf, isContainerType, outputCheckOf, statementInputsOf } from "./catalog";

export interface ProgramInfo {
  /** Enabled top-level containers (events, on start, functions), ordered by position (y, then x). */
  tops: BlockNode[];
  /** Global variables declared at the top of the program, in workspace order. */
  hoisted: VarRef[];
  /** Ids of global variables (hoisted or declared inline). */
  globalIds: Set<string>;
  /** Names of global variables. */
  globalNames: Set<string>;
  /** Ids of on start "set" blocks printed as the variable's declaration (`let x = 5`). */
  inlineDecls: Set<string>;
  /** TypeScript type of a variable ("number", "string", "number[]", "game.LedSprite", ...). */
  typeOf(v: VarRef): string;
  /** TypeScript type of the value a block produces, null when unknown. */
  valueType(block: BlockNode | null): string | null;
}

type RefKind = "get" | "set" | "change" | "bind";

interface Ref {
  varId: string;
  kind: RefKind;
  bound: boolean;
  block: BlockNode;
  /** The block is a direct statement of "on start". */
  onStartDirect: boolean;
  /** For binders: the field holding the variable. */
  field?: string;
  /** For "get": the type check of the input the getter is plugged into. */
  check?: string | null;
}

const STATEMENT_INPUT = /^(DO\d*|ELSE|STACK|HANDLER)$/;

/** True when `name` is a statement input of a block of `type`. */
export function isStatementInput(type: string, name: string): boolean {
  if (statementInputsOf(type).includes(name)) return true;
  return argsOf(type).length === 0 && STATEMENT_INPUT.test(name);
}

/** Enabled top-level containers ordered by position. */
export function orderedTops(model: WorkspaceModel): BlockNode[] {
  return model
    .topBlocks()
    .filter((b) => b.isEnabled && isContainerType(b.type))
    .sort((a, b) => a.y - b.y || a.x - b.x);
}

/** The TS type of a block output check. */
function checkToType(check: string | null | undefined): string | null {
  switch (check) {
    case "Number":
      return "number";
    case "String":
      return "string";
    case "Boolean":
      return "boolean";
    case "Array":
      return "number[]";
    case "Sprite":
      return "game.LedSprite";
    case "Image":
      return "Image";
    case "Playable":
      return "music.Playable";
    default:
      return null;
  }
}

/** Type check of a value input ("Number", "Array", ...); null when it accepts anything. */
function inputCheck(type: string, input: string): string | null {
  const check = argOf(type, input)?.check;
  if (check !== undefined) return check;
  return type === "controls_if" && /^IF\d+$/.test(input) ? "Boolean" : null;
}

/** Element type of an array type ("string[]" -> "string"), "number" when unknown. */
export function elementType(arrayType: string | null): string {
  return arrayType && arrayType.endsWith("[]") ? arrayType.slice(0, -2) : "number";
}

/** TypeScript type of a function parameter from its variable type or, failing that, its name. */
export function paramType(v: VarRef): string {
  const t = v.type.trim();
  switch (t.toLowerCase()) {
    case "number":
    case "num":
      return "number";
    case "string":
    case "text":
      return "string";
    case "boolean":
    case "bool":
      return "boolean";
    case "array":
      return "number[]";
    case "":
      break;
    default:
      return t;
  }
  if (/^text\d*$|^str/i.test(v.name)) return "string";
  if (/^bool\d*$/i.test(v.name)) return "boolean";
  if (/^list\d*$|^array/i.test(v.name)) return "number[]";
  return "number";
}

/** Default value of a TypeScript type, as TypeScript source. */
export function defaultValue(type: string): string {
  if (type === "number") return "0";
  if (type === "string") return "\"\"";
  if (type === "boolean") return "false";
  if (type.endsWith("[]")) return "[]";
  return "null";
}

function references(block: BlockNode | null, varId: string): boolean {
  if (!block) return false;
  for (const arg of argsOf(block.type)) {
    if (arg.kind === "variable" && block.variable(arg.name)?.id === varId) return true;
  }
  for (const name of block.inputNames()) {
    if (references(block.input(name), varId)) return true;
  }
  return references(block.next(), varId);
}

/** Runs the program analysis. */
export function analyzeProgram(model: WorkspaceModel): ProgramInfo {
  const tops = orderedTops(model);
  const refs: Ref[] = [];
  const active = new Map<string, number>();
  /** Declared TypeScript type of every function parameter variable. */
  const procParamTypes = new Map<string, string>();

  const activate = (ids: string[], delta: number): void => {
    for (const id of ids) active.set(id, (active.get(id) ?? 0) + delta);
  };
  const isBound = (id: string): boolean => (active.get(id) ?? 0) > 0;

  const visitStack = (first: BlockNode | null, onStartDirect: boolean): void => {
    for (let b = first; b; b = b.next()) visitBlock(b, onStartDirect);
  };

  const visitBlock = (b: BlockNode, onStartDirect: boolean, check: string | null = null): void => {
    if (!b.isEnabled) return;
    const container = isContainerType(b.type);
    const wholeBlock: string[] = [];
    const bodyOnly: string[] = [];

    if (b.type === "procedures_defnoreturn" || b.type === "procedures_defreturn") {
      for (const p of b.procParams()) {
        if (!procParamTypes.has(p.id)) procParamTypes.set(p.id, paramType(p));
        refs.push({ varId: p.id, kind: "bind", bound: true, block: b, onStartDirect: false });
        wholeBlock.push(p.id);
      }
    }

    for (const arg of argsOf(b.type)) {
      if (arg.kind !== "variable") continue;
      const v = b.variable(arg.name);
      if (!v) continue;
      if (b.type === "variables_get" || b.type === "variables_set" || b.type === "math_change") {
        const kind: RefKind = b.type === "variables_get" ? "get" : b.type === "variables_set" ? "set" : "change";
        refs.push({ varId: v.id, kind, bound: isBound(v.id), block: b, onStartDirect, check });
      } else {
        refs.push({ varId: v.id, kind: "bind", bound: true, block: b, onStartDirect: false, field: arg.name });
        (container ? wholeBlock : bodyOnly).push(v.id);
      }
    }

    activate(wholeBlock, 1);
    for (const name of b.inputNames()) {
      const child = b.input(name);
      if (!child) continue;
      if (isStatementInput(b.type, name)) {
        activate(bodyOnly, 1);
        visitStack(child, b.type === "basic_on_start");
        activate(bodyOnly, -1);
      } else {
        visitBlock(child, false, inputCheck(b.type, name));
      }
    }
    activate(wholeBlock, -1);
  };

  for (const top of tops) visitBlock(top, false);

  const variables = model.variables();
  const globals = variables.filter((v) => {
    const own = refs.filter((r) => r.varId === v.id);
    return own.length === 0 || own.some((r) => !r.bound);
  });
  const globalIds = new Set(globals.map((v) => v.id));

  const inlineDecls = new Set<string>();
  for (const v of globals) {
    const first = refs.find((r) => r.varId === v.id);
    if (first && first.kind === "set" && first.onStartDirect && !references(first.block.input("VALUE"), v.id)) {
      inlineDecls.add(first.block.id);
    }
  }
  const inlineVarIds = new Set(refs.filter((r) => r.kind === "set" && inlineDecls.has(r.block.id)).map((r) => r.varId));

  const typeCache = new Map<string, string>();
  const inProgress = new Set<string>();

  const valueType = (block: BlockNode | null): string | null => {
    if (!block) return null;
    switch (block.type) {
      case "variables_get": {
        const v = block.variable("VAR");
        return v ? typeOf(v) : null;
      }
      case "lists_create_with": {
        for (const name of block.inputNames()) {
          const t = valueType(block.input(name));
          if (t) return `${t}[]`;
        }
        return "number[]";
      }
      case "arrays_get":
      case "arrays_pop":
      case "arrays_shift":
      case "arrays_remove_at":
      case "arrays_pick_random":
        return elementType(valueType(block.input("LIST")));
      case "text_split":
        return "string[]";
      case "typescript_expression":
        return null;
      default:
        return checkToType(outputCheckOf(block.type));
    }
  };

  const typeOf = (v: VarRef): string => {
    const cached = typeCache.get(v.id);
    if (cached) return cached;
    const declared = procParamTypes.get(v.id);
    if (declared) return declared;
    if (inProgress.has(v.id)) return "number";
    inProgress.add(v.id);
    let result: string | null = null;
    for (const r of refs) {
      if (r.varId !== v.id) continue;
      if (r.kind === "set") result = valueType(r.block.input("VALUE"));
      else if (r.kind === "change") result = "number";
      else if (r.kind === "bind") {
        if (r.block.type === "loops_for") result = "number";
        else if (r.block.type === "loops_for_of") result = elementType(valueType(r.block.input("LIST")));
        else if (r.field) result = r.field === "RECEIVEDSTRING" || r.field === "NAME" ? "string" : "number";
      }
      if (result) break;
    }
    // A variable that is only read takes the type of the inputs it is plugged into.
    if (!result) {
      for (const r of refs) {
        if (r.varId === v.id && r.kind === "get" && (result = checkToType(r.check))) break;
      }
    }
    inProgress.delete(v.id);
    const type = result ?? (v.type ? paramType(v) : "number");
    typeCache.set(v.id, type);
    return type;
  };

  return {
    tops,
    hoisted: globals.filter((v) => !inlineVarIds.has(v.id)),
    globalIds,
    globalNames: new Set(globals.map((v) => v.name)),
    inlineDecls,
    typeOf,
    valueType,
  };
}
