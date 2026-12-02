/**
 * Registers everything the blocks editor needs with Blockly, once:
 * messages, renderer, custom fields, every catalog block (coloured by its category) and the
 * micro:bit-editor-style replacements of Blockly's built-in blocks.
 */
import * as Blockly from "blockly";
import { getCategory } from "./categories";
import { BLOCK_TYPES, BLOCKLY_MSG_OVERRIDES } from "./catalog";
import { defineBuiltinOverrides, OVERRIDDEN_TYPES, recolourBuiltin } from "./builtins";
import { registerCustomFields } from "./fields";
import { registerRenderer } from "./renderer";

/** Messages the catalog does not cover but the editor relies on. */
const EXTRA_MESSAGES: Record<string, string> = {
  PROCEDURES_DEFNORETURN_COMMENT: "",
  PROCEDURES_DEFRETURN_COMMENT: "",
  PROCEDURES_ALLOW_STATEMENTS: "",
  CLEAN_UP: "Format Code",
  WORKSPACE_ARIA_LABEL: "Blocks workspace",
};

let registered = false;

/** Applies the micro:bit editor wording to Blockly.Msg. */
export function applyMessages(): void {
  for (const [key, value] of Object.entries({ ...BLOCKLY_MSG_OVERRIDES, ...EXTRA_MESSAGES })) {
    Blockly.Msg[key] = value;
  }
}

/** Registers blocks, fields and the renderer (idempotent). */
export function registerBlocks(): void {
  if (registered) return;
  registered = true;

  applyMessages();
  registerRenderer();
  registerCustomFields();
  defineBuiltinOverrides({
    logic: getCategory("logic").color,
    arrays: getCategory("arrays").color,
    text: getCategory("text").color,
    functions: getCategory("functions").color,
  });

  const definitions: Record<string, unknown>[] = [];
  for (const spec of BLOCK_TYPES) {
    const colour = getCategory(spec.category).color;
    if (spec.builtin) {
      if (!OVERRIDDEN_TYPES.has(spec.type)) recolourBuiltin(spec.type, colour);
      continue;
    }
    // Replace rather than overwrite so re-registration stays silent.
    delete Blockly.Blocks[spec.type];
    definitions.push({ ...spec.json, type: spec.type, colour });
  }
  Blockly.common.defineBlocksWithJsonArray(definitions);
}
