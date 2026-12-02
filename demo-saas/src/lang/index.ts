/**
 * Language tools: blocks <-> TypeScript <-> Python, in MakeCode's dialects.
 *
 *   blocksToTs(ws)   Blockly workspace -> TypeScript (what the simulator runs)
 *   blocksToPy(ws)   Blockly workspace -> Python
 *   tsToBlocks(ts)   TypeScript -> Blockly JSON state (code without a block form becomes grey code blocks)
 *   tsToPy(ts)       TypeScript -> Python
 *   pyToTs(py)       Python -> TypeScript
 */
import type * as Blockly from "blockly";
import { decompile } from "./decompile/decompiler";
import { type JsonWorkspaceState, fromState, fromWorkspace } from "./model";
import { generatePython } from "./py/generator";
import { pythonToTypeScript } from "./py/toTs";
import { generateTypeScript } from "./ts/generator";
import { parseTs } from "./ts/parse";
import { tsStatementsToPython } from "./ts/toPy";

export { ORDER, PY_ORDER } from "./order";
export type { JsonWorkspaceState } from "./model";

// The round-trip self-test installs itself as `window.__langSelfTest()`; it is loaded on its own,
// off the editor's startup path.
if (typeof window !== "undefined") {
  import("./selftest").catch((error: unknown) => {
    console.warn("The language self-test could not be loaded.", error);
  });
}

/** TypeScript for the blocks of a workspace (MakeCode formatting, trailing newline). */
export function blocksToTs(ws: Blockly.Workspace): string {
  return generateTypeScript(fromWorkspace(ws));
}

/** MakeCode Python for the blocks of a workspace. */
export function blocksToPy(ws: Blockly.Workspace): string {
  return generatePython(fromWorkspace(ws));
}

/** TypeScript for a Blockly JSON workspace state, without loading it into a workspace. */
export function stateToTs(state: unknown): string {
  return generateTypeScript(fromState(asState(state)));
}

/** Python for a Blockly JSON workspace state, without loading it into a workspace. */
export function stateToPy(state: unknown): string {
  return generatePython(fromState(asState(state)));
}

function asState(state: unknown): JsonWorkspaceState {
  return state && typeof state === "object" ? (state as JsonWorkspaceState) : {};
}

/**
 * Blockly JSON workspace state for a TypeScript program (load it with
 * Blockly.serialization.workspaces.load). Fails only on syntax errors.
 */
export function tsToBlocks(ts: string): { ok: true; state: unknown } | { ok: false; error: string } {
  const outcome = parseTs(ts);
  if (!outcome.ok) return { ok: false, error: `Line ${outcome.line}: ${outcome.error}` };
  return { ok: true, state: decompile(outcome.parsed) };
}

/**
 * Python for a TypeScript program. Code with a block form is converted through the block
 * model (MakeCode handler names, globals...); the rest is printed directly, or kept as comments
 * when it has no Python equivalent. A program with syntax errors is returned commented out.
 */
export function tsToPy(ts: string): string {
  const outcome = parseTs(ts);
  if (!outcome.ok) {
    const lines = ts.replace(/\s+$/, "").split("\n").map((line) => `# ${line}`);
    return `# Line ${outcome.line}: ${outcome.error}\n${lines.join("\n")}\n`;
  }
  const state = decompile(outcome.parsed, { splitOnStart: true });
  const py = generatePython(fromState(state));
  if (py.trim() || !ts.trim()) return py;
  const direct = tsStatementsToPython(ts);
  return direct ? `${direct.join("\n")}\n` : "";
}

/** TypeScript for a Python program, or the first error with its line. */
export function pyToTs(py: string): { ok: true; ts: string } | { ok: false; error: string; line?: number } {
  return pythonToTypeScript(py);
}
