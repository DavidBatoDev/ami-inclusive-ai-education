/**
 * Round-trip self-test of the language tools. For every catalog block in its flyout
 * configuration, and for one program holding all of them, it checks that
 *   blocksToTs(load(tsToBlocks(blocksToTs(ws)))) === blocksToTs(ws),
 * that the JSON-state generator agrees with the workspace generator, and that the generated
 * Python converts back to TypeScript.
 *
 * Run it from the browser console with `window.__langSelfTest()` (installed when this module is
 * imported); it returns the list of failures (empty when everything round-trips).
 */
import * as Blockly from "blockly";
import { BLOCKS, type CatalogBlockSpec, splitPreset } from "../blocks/catalog";
import { registerBlocks } from "../blocks/register";
import type { ShadowSpec } from "../contracts";
import { hasNextConnection, isContainerType, outputCheckOf } from "./common/catalog";
import { blocksToPy, blocksToTs, pyToTs, stateToTs, tsToBlocks } from "./index";

type State = Record<string, unknown>;

/** Source kept by the grey code blocks in the test program. */
const RAW_STATEMENT = "const LIMITS = { low: 1, high: 9 }";
const RAW_EXPRESSION = "Math.random()";

function connectionOf(spec: ShadowSpec): State {
  const { fields, extraState } = splitPreset(spec.fields);
  const state: State = { type: spec.type };
  if (Object.keys(fields).length > 0) state.fields = fields;
  if (extraState) state.extraState = extraState;
  const inputs: State = {};
  for (const [name, child] of Object.entries(spec.inputs ?? {})) inputs[name] = connectionOf(child);
  if (Object.keys(inputs).length > 0) state.inputs = inputs;
  return spec.block ? { block: state } : { shadow: state };
}

/** The flyout configuration of a catalog entry as Blockly JSON. */
function entryState(entry: CatalogBlockSpec): State {
  const { fields, extraState } = splitPreset(entry.fields);
  const state: State = { type: entry.type };
  if (entry.type === "typescript_statement") fields.CODE = RAW_STATEMENT;
  if (entry.type === "typescript_expression") fields.CODE = RAW_EXPRESSION;
  if (entry.type === "procedures_defreturn") fields.NAME = "doSomethingElse";
  if (Object.keys(fields).length > 0) state.fields = fields;
  if (extraState) state.extraState = extraState;
  const inputs: State = {};
  for (const [name, shadow] of Object.entries(entry.shadows ?? {})) inputs[name] = connectionOf(shadow);
  if (Object.keys(inputs).length > 0) state.inputs = inputs;
  return state;
}

function chain(blocks: State[]): State | undefined {
  for (let i = blocks.length - 1; i > 0; i--) {
    const prev = blocks[i - 1];
    const cur = blocks[i];
    if (prev && cur) prev.next = { block: cur };
  }
  return blocks[0];
}

/** `state` as the only statement of an "if true" block. */
function insideIf(state: State): State {
  return { type: "controls_if", inputs: { IF0: { shadow: { type: "logic_boolean", fields: { BOOL: "TRUE" } } }, DO0: { block: state } } };
}

/** A workspace state holding `entries`, each placed where it can run. */
function programFor(entries: CatalogBlockSpec[]): State {
  const onStart: State[] = [];
  const functionBody: State[] = [];
  const tops: State[] = [];
  let needsFunction = false;

  for (const entry of entries) {
    const state = entryState(entry);
    if (entry.type === "basic_on_start" || entry.type === "procedures_defnoreturn") {
      needsFunction ||= entry.type === "procedures_defnoreturn";
      continue;
    }
    if (isContainerType(entry.type)) {
      tops.push(state);
    } else if (entry.type === "functions_return" || entry.type === "procedures_ifreturn") {
      // A block that ends a stack (return) sits alone inside an "if" of the function body.
      functionBody.push(hasNextConnection(entry.type) ? state : insideIf(state));
      needsFunction = true;
    } else if (outputCheckOf(entry.type) !== undefined) {
      if (entry.type === "procedures_callreturn") needsFunction = true;
      onStart.push({ type: "variables_set", inputs: { VALUE: { block: state } } });
    } else if (entry.type === "loops_break" || entry.type === "loops_continue") {
      onStart.push({ type: "loops_repeat", inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 4 } } }, DO: { block: state } } });
    } else if (!hasNextConnection(entry.type)) {
      // Blocks that end a stack (reset) sit alone inside an "if".
      onStart.push(insideIf(state));
    } else {
      if (entry.type === "procedures_callnoreturn") needsFunction = true;
      onStart.push(state);
    }
  }

  const blocks: State[] = [];
  const body = chain(onStart);
  blocks.push({ type: "basic_on_start", x: 0, y: 0, ...(body ? { inputs: { HANDLER: { block: body } } } : {}) });
  tops.forEach((top, i) => blocks.push({ ...top, x: 0, y: 400 + i * 200 }));
  if (needsFunction) {
    const stack = chain(functionBody);
    blocks.push({
      type: "procedures_defnoreturn",
      x: 0,
      y: 400 + tops.length * 200,
      fields: { NAME: "doSomething" },
      ...(stack ? { inputs: { STACK: { block: stack } } } : {}),
    });
  }
  return { blocks: { languageVersion: 0, blocks }, variables: [] };
}

function firstDifference(a: string, b: string): string {
  const left = a.split("\n");
  const right = b.split("\n");
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    if (left[i] !== right[i]) return `line ${i + 1}: expected ${JSON.stringify(left[i] ?? "")}, got ${JSON.stringify(right[i] ?? "")}`;
  }
  return "texts differ";
}

function message(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/** Round-trips one workspace state; returns failure descriptions. */
function roundTrip(label: string, state: State): string[] {
  const failures: string[] = [];
  const first = new Blockly.Workspace();
  const second = new Blockly.Workspace();
  try {
    Blockly.serialization.workspaces.load(state, first, { recordUndo: false });
    const ts = blocksToTs(first);
    const decompiled = tsToBlocks(ts);
    if (!decompiled.ok) return [`${label}: tsToBlocks failed (${decompiled.error}) on:\n${ts}`];
    const fromJson = stateToTs(decompiled.state);
    Blockly.serialization.workspaces.load(decompiled.state as State, second, { recordUndo: false });
    const again = blocksToTs(second);
    if (again !== ts) failures.push(`${label}: TypeScript changed after a round trip (${firstDifference(ts, again)})\n--- before\n${ts}--- after\n${again}`);
    if (fromJson !== again) failures.push(`${label}: JSON-state TypeScript differs from the workspace (${firstDifference(again, fromJson)})`);
    const py = blocksToPy(first);
    const back = pyToTs(py);
    if (!back.ok) failures.push(`${label}: generated Python does not convert back (line ${back.line ?? "?"}: ${back.error})\n${py}`);
  } catch (e) {
    failures.push(`${label}: ${message(e)}`);
  } finally {
    first.dispose();
    second.dispose();
  }
  return failures;
}

/** Runs the self-test. Returns the failures (empty = every block round-trips). */
export function runLangSelfTest(): string[] {
  registerBlocks();
  const eventsWereEnabled = Blockly.Events.isEnabled();
  Blockly.Events.disable();
  try {
    const failures: string[] = [];
    BLOCKS.forEach((entry, i) => {
      failures.push(...roundTrip(`${entry.type} (catalog entry ${i})`, programFor([entry])));
    });
    failures.push(...roundTrip("all blocks in one program", programFor(BLOCKS)));
    return failures;
  } finally {
    if (eventsWereEnabled) Blockly.Events.enable();
  }
}

declare global {
  interface Window {
    __langSelfTest?: () => string[];
  }
}

/** Exposes the self-test as `window.__langSelfTest()`. */
export function installLangSelfTest(): void {
  if (typeof window !== "undefined") window.__langSelfTest = runLangSelfTest;
}

installLangSelfTest();
