/**
 * Intermediate block tree built by the decompiler, serialised to Blockly's JSON state, plus the
 * approximate block sizes used to lay out top-level blocks.
 */
import { blockText } from "../../blocks/catalog";
import { argsOf, isContainerType, specOf } from "../common/catalog";
import type { JsonBlockState, JsonConnection } from "../model";

export interface DInput {
  block?: DBlock;
  shadow?: DBlock;
}

export interface DBlock {
  type: string;
  shadow?: boolean;
  fields?: Record<string, unknown>;
  inputs?: Record<string, DInput>;
  extraState?: Record<string, unknown>;
  next?: DBlock;
  x?: number;
  y?: number;
}

export function makeBlock(type: string, fields?: Record<string, unknown>, inputs?: Record<string, DInput>): DBlock {
  const block: DBlock = { type };
  if (fields && Object.keys(fields).length > 0) block.fields = fields;
  if (inputs && Object.keys(inputs).length > 0) block.inputs = inputs;
  return block;
}

/** True when the block and everything plugged into it are shadows-to-be (no real child blocks). */
export function onlyShadowChildren(block: DBlock): boolean {
  return Object.values(block.inputs ?? {}).every((input) => !input.block);
}

/** Marks a block as a shadow. */
export function asShadow(block: DBlock): DBlock {
  block.shadow = true;
  return block;
}

function connection(input: DInput): JsonConnection {
  const out: JsonConnection = {};
  if (input.block) out.block = toJsonState(input.block);
  if (input.shadow) out.shadow = toJsonState(input.shadow);
  return out;
}

/** Blockly JSON state of a block tree. */
export function toJsonState(block: DBlock): JsonBlockState {
  const out: JsonBlockState = { type: block.type };
  if (block.x !== undefined && block.y !== undefined) {
    out.x = Math.round(block.x);
    out.y = Math.round(block.y);
  }
  if (block.extraState) out.extraState = block.extraState;
  if (block.fields) out.fields = { ...block.fields };
  if (block.inputs) {
    const inputs: Record<string, JsonConnection> = {};
    for (const [name, input] of Object.entries(block.inputs)) {
      if (input.block || input.shadow) inputs[name] = connection(input);
    }
    if (Object.keys(inputs).length > 0) out.inputs = inputs;
  }
  if (block.next) out.next = { block: toJsonState(block.next) };
  return out;
}

/* ------------------------------------------------------------------ */
/* Approximate sizes (workspace units at zoom 1)                       */
/* ------------------------------------------------------------------ */

const ROW = 40;
const EMPTY_ARM = 24;
const ARM_BOTTOM = 24;
const LED_GRID = 96;

function isStatementInputName(block: DBlock, name: string): boolean {
  const arg = argsOf(block.type).find((a) => a.name === name);
  if (arg) return arg.kind === "statement";
  return /^(DO\d*|ELSE|STACK|HANDLER)$/.test(name);
}

function stackHeight(first: DBlock | undefined): number {
  let h = 0;
  for (let b = first; b; b = b.next) h += blockHeight(b);
  return h;
}

/** Approximate height of a block including its statement inputs. */
export function blockHeight(block: DBlock): number {
  let h = isContainerType(block.type) ? ROW + 8 : ROW;
  if (block.fields && Object.values(block.fields).some((v) => typeof v === "string" && /^[#.]{25,}$/.test(v))) h += LED_GRID;
  for (const [name, input] of Object.entries(block.inputs ?? {})) {
    const child = input.block ?? input.shadow;
    if (isStatementInputName(block, name)) h += (stackHeight(input.block) || EMPTY_ARM) + ARM_BOTTOM;
    else if (child && /^images_create/.test(child.type)) h += LED_GRID;
  }
  if (block.type === "controls_if") {
    const elseIfs = Number(block.extraState?.elseIfCount ?? 0);
    h += elseIfs * ROW + (block.extraState?.hasElse ? ROW : 0);
  }
  return h;
}

/** Approximate width of a block including nested stacks. */
export function blockWidth(block: DBlock): number {
  const spec = specOf(block.type);
  const label = spec ? blockText(spec) : block.type;
  const valueInputs = Object.keys(block.inputs ?? {}).filter((n) => !isStatementInputName(block, n)).length;
  let width = 32 + label.length * 9 + valueInputs * 44;
  for (const [name, input] of Object.entries(block.inputs ?? {})) {
    if (!isStatementInputName(block, name)) continue;
    for (let b = input.block; b; b = b.next) width = Math.max(width, 16 + blockWidth(b));
  }
  return Math.max(width, 140);
}
