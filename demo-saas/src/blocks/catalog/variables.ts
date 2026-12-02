/**
 * Variables category (#dc143c). The flyout is dynamic: a "Make a Variable..." button, then
 * for every workspace variable a reporter, followed by "set" and "change" for the first
 * variable (see flyoutEntries in ./index.ts). All three blocks are Blockly built-ins.
 */
import type { CategoryId } from "../../contracts";
import { type CatalogBlockSpec, num } from "./helpers";

const C: CategoryId = "variables";

export const VARIABLES_BLOCKS: CatalogBlockSpec[] = [
  /* variables_get.  TS/Py: the variable name (ORDER.ATOMIC). */
  {
    type: "variables_get",
    category: C,
    builtin: true,
    json: {},
    ts: "custom",
    py: "custom",
    order: "ATOMIC",
    description: "Get the value of a variable.",
    snippet: "item",
    code: "item",
  },
  /*
   * variables_set ("set [item] to [0]").
   *   TS: item = <VALUE>.  Every variable assigned or read anywhere is declared once at the top
   *       of the program with its default ("let item = 0", "let list: number[] = []",
   *       "let sprite: game.LedSprite = null", "let text = \"\""); when the first assignment is
   *       a top-level "on start" statement, MakeCode prints it as the declaration itself:
   *       "let item = 0".
   *   Py: item = <VALUE>   (functions/handlers that assign a global add "global item").
   */
  {
    type: "variables_set",
    category: C,
    builtin: true,
    json: {},
    shadows: { VALUE: num(0) },
    ts: "custom",
    py: "custom",
    description: "Sets the value of a variable.",
    snippet: "set item to",
    code: "let item = 0",
  },
  /* math_change ("change [item] by [1]").  TS: item += <DELTA>     Py: item += <DELTA> */
  {
    type: "math_change",
    category: C,
    builtin: true,
    json: {},
    shadows: { DELTA: num(1) },
    ts: "custom",
    py: "custom",
    description: "Change the value of a variable by the given amount.",
    snippet: "change item by",
    code: "item += 1",
  },
];
