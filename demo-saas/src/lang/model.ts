/**
 * A read-only view of a block program that the generators walk. Two adapters provide it:
 * a live Blockly workspace (`fromWorkspace`) and a Blockly JSON serialization (`fromState`),
 * so TypeScript and Python can be produced without a workspace (e.g. tsToPy).
 */
import type * as Blockly from "blockly";
import { defaultFieldValue, argOf, inputNamesFor } from "./common/catalog";

export interface VarRef {
  id: string;
  name: string;
  /** Blockly variable type; "" for ordinary variables, a TypeScript type for typed parameters. */
  type: string;
}

export interface BlockNode {
  readonly id: string;
  readonly type: string;
  readonly isShadow: boolean;
  readonly isEnabled: boolean;
  /** Workspace position (meaningful for top-level blocks). */
  readonly x: number;
  readonly y: number;
  /** A field's value as a string (dropdown value, text, number, custom field value); null if absent. */
  field(name: string): string | null;
  /** The variable a variable field points at. */
  variable(name: string): VarRef | null;
  /** The block in a value input, or the first block of a statement input. */
  input(name: string): BlockNode | null;
  next(): BlockNode | null;
  /** Input names in layout order (includes empty inputs). */
  inputNames(): string[];
  /** Function name of procedure definitions and calls. */
  procName(): string;
  /** Parameters of a procedure definition (variables), or argument names of a call. */
  procParams(): VarRef[];
}

export interface WorkspaceModel {
  topBlocks(): BlockNode[];
  /** Every workspace variable, in workspace order. */
  variables(): VarRef[];
}

/* ------------------------------------------------------------------ */
/* Blockly workspace adapter                                           */
/* ------------------------------------------------------------------ */

interface VariableLike {
  getId(): string;
  getName(): string;
  getType(): string;
}

function toVarRef(v: VariableLike): VarRef {
  return { id: v.getId(), name: v.getName(), type: v.getType() };
}

interface ProcedureLike {
  getProcedureCall?: () => string;
  saveExtraState?: (doFullSerialization?: boolean) => unknown;
  getVarModels?: () => VariableLike[];
}

class WorkspaceBlock implements BlockNode {
  constructor(
    private readonly block: Blockly.Block,
    private readonly ws: Blockly.Workspace,
  ) {}

  get id(): string {
    return this.block.id;
  }

  get type(): string {
    return this.block.type;
  }

  get isShadow(): boolean {
    return this.block.isShadow();
  }

  get isEnabled(): boolean {
    return this.block.isEnabled();
  }

  get x(): number {
    return this.block.getRelativeToSurfaceXY().x;
  }

  get y(): number {
    return this.block.getRelativeToSurfaceXY().y;
  }

  field(name: string): string | null {
    const field = this.block.getField(name);
    if (!field) return null;
    const value: unknown = field.getValue();
    return value === null || value === undefined ? null : String(value);
  }

  variable(name: string): VarRef | null {
    const field = this.block.getField(name) as unknown as { getVariable?: () => VariableLike | null } | null;
    if (!field || typeof field.getVariable !== "function") return null;
    const v = field.getVariable();
    return v ? toVarRef(v) : null;
  }

  input(name: string): BlockNode | null {
    const target = this.block.getInputTargetBlock(name);
    return target ? new WorkspaceBlock(target, this.ws) : null;
  }

  next(): BlockNode | null {
    const next = this.block.getNextBlock();
    return next ? new WorkspaceBlock(next, this.ws) : null;
  }

  inputNames(): string[] {
    return this.block.inputList.map((input) => input.name).filter((name) => name !== "");
  }

  private extraState(): Record<string, unknown> | null {
    const proc = this.block as unknown as ProcedureLike;
    if (typeof proc.saveExtraState !== "function") return null;
    const state = proc.saveExtraState();
    return state && typeof state === "object" ? (state as Record<string, unknown>) : null;
  }

  procName(): string {
    if (this.block.type.startsWith("procedures_def")) return String(this.block.getFieldValue("NAME") ?? "");
    const proc = this.block as unknown as ProcedureLike;
    if (typeof proc.getProcedureCall === "function") return proc.getProcedureCall();
    const name = this.extraState()?.name;
    return typeof name === "string" ? name : "";
  }

  procParams(): VarRef[] {
    const state = this.extraState();
    const params: unknown[] = Array.isArray(state?.params) ? (state?.params as unknown[]) : [];
    if (this.block.type.startsWith("procedures_def")) {
      const fromState = params
        .map((p) => {
          if (!p || typeof p !== "object") return null;
          const rec = p as Record<string, unknown>;
          const id = typeof rec.id === "string" ? rec.id : "";
          const type = typeof rec.type === "string" ? rec.type : "";
          const model = id ? this.ws.getVariableMap().getVariableById(id) : null;
          if (model) return { ...toVarRef(model), type: type || model.getType() };
          return typeof rec.name === "string" ? { id, name: rec.name, type } : null;
        })
        .filter((p): p is VarRef => p !== null);
      if (fromState.length > 0 || params.length > 0) return fromState;
      const proc = this.block as unknown as ProcedureLike;
      return typeof proc.getVarModels === "function" ? proc.getVarModels().map(toVarRef) : [];
    }
    return params.map((p) => ({ id: "", name: typeof p === "string" ? p : String((p as { name?: unknown })?.name ?? ""), type: "" }));
  }
}

/** A model of a live Blockly workspace. */
export function fromWorkspace(ws: Blockly.Workspace): WorkspaceModel {
  return {
    topBlocks: () => ws.getTopBlocks(false).map((b) => new WorkspaceBlock(b, ws)),
    variables: () => ws.getVariableMap().getAllVariables().map(toVarRef),
  };
}

/* ------------------------------------------------------------------ */
/* JSON serialization adapter                                          */
/* ------------------------------------------------------------------ */

/** The subset of Blockly's block JSON state this module reads and writes. */
export interface JsonBlockState {
  type: string;
  id?: string;
  x?: number;
  y?: number;
  enabled?: boolean;
  disabledReasons?: string[];
  extraState?: Record<string, unknown>;
  fields?: Record<string, unknown>;
  inputs?: Record<string, JsonConnection>;
  next?: JsonConnection;
}

export interface JsonConnection {
  block?: JsonBlockState;
  shadow?: JsonBlockState;
}

export interface JsonVariableState {
  name: string;
  id: string;
  type?: string;
}

export interface JsonWorkspaceState {
  blocks?: { languageVersion?: number; blocks?: JsonBlockState[] };
  variables?: JsonVariableState[];
}

class Vars {
  private readonly byId = new Map<string, VarRef>();
  private readonly byName = new Map<string, VarRef>();
  readonly list: VarRef[] = [];

  constructor(vars: JsonVariableState[]) {
    for (const v of vars) this.add({ id: v.id, name: v.name, type: v.type ?? "" });
  }

  private add(v: VarRef): VarRef {
    this.byId.set(v.id, v);
    if (!this.byName.has(v.name)) this.byName.set(v.name, v);
    this.list.push(v);
    return v;
  }

  resolve(state: unknown, fallbackName: string | undefined): VarRef | null {
    if (state && typeof state === "object") {
      const rec = state as Record<string, unknown>;
      if (typeof rec.id === "string") {
        const found = this.byId.get(rec.id);
        if (found) return found;
      }
      if (typeof rec.name === "string") return this.byName.get(rec.name) ?? this.add({ id: `name:${rec.name}`, name: rec.name, type: "" });
    }
    if (typeof state === "string") return this.byId.get(state) ?? null;
    if (fallbackName) return this.byName.get(fallbackName) ?? this.add({ id: `name:${fallbackName}`, name: fallbackName, type: "" });
    return null;
  }

  get(id: string): VarRef | undefined {
    return this.byId.get(id);
  }
}

class JsonBlock implements BlockNode {
  constructor(
    private readonly state: JsonBlockState,
    private readonly vars: Vars,
    readonly isShadow: boolean,
    private readonly path: string,
  ) {}

  get id(): string {
    return this.state.id ?? this.path;
  }

  get type(): string {
    return this.state.type;
  }

  get isEnabled(): boolean {
    return this.state.enabled !== false && !(this.state.disabledReasons && this.state.disabledReasons.length > 0);
  }

  get x(): number {
    return this.state.x ?? 0;
  }

  get y(): number {
    return this.state.y ?? 0;
  }

  field(name: string): string | null {
    const value = this.state.fields?.[name];
    if (value === undefined) return defaultFieldValue(this.state.type, name);
    if (value === null || typeof value === "object") return null;
    return String(value);
  }

  variable(name: string): VarRef | null {
    const value = this.state.fields?.[name];
    return this.vars.resolve(value, argOf(this.state.type, name)?.initial);
  }

  input(name: string): BlockNode | null {
    const conn = this.state.inputs?.[name];
    if (!conn) return null;
    if (conn.block) return new JsonBlock(conn.block, this.vars, false, `${this.path}/${name}`);
    if (conn.shadow) return new JsonBlock(conn.shadow, this.vars, true, `${this.path}/${name}`);
    return null;
  }

  next(): BlockNode | null {
    const block = this.state.next?.block;
    return block ? new JsonBlock(block, this.vars, false, `${this.path}+`) : null;
  }

  inputNames(): string[] {
    const names = inputNamesFor(this.state.type, this.state.extraState ?? null);
    // Inputs present in the state but unknown to the catalog are still visited.
    for (const key of Object.keys(this.state.inputs ?? {})) if (!names.includes(key)) names.push(key);
    return names;
  }

  procName(): string {
    if (this.state.type.startsWith("procedures_def")) return this.field("NAME") ?? "";
    const name = this.state.extraState?.name;
    return typeof name === "string" ? name : "";
  }

  procParams(): VarRef[] {
    const raw = this.state.extraState?.params;
    const params: unknown[] = Array.isArray(raw) ? raw : [];
    if (this.state.type.startsWith("procedures_def")) {
      return params
        .map((p) => {
          if (!p || typeof p !== "object") return null;
          const rec = p as Record<string, unknown>;
          const id = typeof rec.id === "string" ? rec.id : "";
          const type = typeof rec.type === "string" ? rec.type : "";
          const found = id ? this.vars.get(id) : undefined;
          if (found) return { ...found, type: type || found.type };
          return typeof rec.name === "string" ? { id: id || `name:${rec.name}`, name: rec.name, type } : null;
        })
        .filter((p): p is VarRef => p !== null);
    }
    return params.map((p) => ({ id: "", name: typeof p === "string" ? p : "", type: "" }));
  }
}

/** A model of a Blockly JSON workspace state (as produced by tsToBlocks or serialization.workspaces.save). */
export function fromState(state: JsonWorkspaceState): WorkspaceModel {
  const vars = new Vars(state.variables ?? []);
  const tops = (state.blocks?.blocks ?? []).map((b, i) => new JsonBlock(b, vars, false, `b${i}`));
  return {
    topBlocks: () => tops,
    variables: () => vars.list,
  };
}
