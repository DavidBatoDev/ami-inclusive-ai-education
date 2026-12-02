/**
 * Functions category (#3455db, under Advanced). The flyout is dynamic: a "Make a Function..."
 * button (the "Edit Function" dialog creates a procedures_defnoreturn on the workspace), then a
 * "call <name>" block per defined function and "return". Procedure blocks are Blockly
 * built-ins (+/- parameters from @blockly/block-plus-minus); their wording comes from
 * BLOCKLY_MSG_OVERRIDES in ./index.ts.
 */
import type { CategoryId } from "../../contracts";
import { type CatalogBlockSpec, EXTRA_STATE_KEY, def, input, statementJson } from "./helpers";

const C: CategoryId = "functions";

export const FUNCTIONS_BLOCKS: CatalogBlockSpec[] = [
  /*
   * procedures_defnoreturn ("function doSomething").  Parameters are typed by how the
   * "Edit Function" dialog created them (Boolean, Text, Number, Array):
   *   TS: function doSomething (num: number, text: string, bool: boolean, list: number[]) {\n    <STACK>\n}
   *       (no parameters: "function doSomething () {")
   *   Py: def doSomething(num, text, bool, list):\n    <STACK>     (empty body -> "pass")
   */
  {
    type: "procedures_defnoreturn",
    category: C,
    builtin: true,
    json: {},
    fields: { NAME: "doSomething" },
    ts: "custom",
    py: "custom",
    description: "Define a function that you can call from anywhere in your program.",
    snippet: "function doSomething",
    topLevel: true,
    code: "function doSomething () {\n    \n}",
  },
  /*
   * procedures_callnoreturn ("call doSomething").  extraState { name, params? }.
   *   TS: doSomething(<ARG0>, <ARG1>)      Py: doSomething(<ARG0>, <ARG1>)
   */
  {
    type: "procedures_callnoreturn",
    category: C,
    builtin: true,
    json: {},
    fields: { [EXTRA_STATE_KEY]: { name: "doSomething" } },
    ts: "custom",
    py: "custom",
    description: "Run the code in a function.",
    snippet: "call doSomething",
    code: "doSomething()",
  },
  /*
   * custom: TS/Py: "return <RETURN_VALUE>", or a bare "return" when the input is empty.
   * A function containing a "return <value>" is printed with a return type in TS
   * ("function doSomething (): number {") and its calls may be used as reporters
   * (procedures_callreturn).
   */
  def({
    type: "functions_return",
    category: C,
    json: statementJson("return %1", [input("RETURN_VALUE")], { next: false }),
    ts: "custom",
    py: "custom",
    description: "Return a value from inside a function, and stop running the function.",
    snippet: "return value",
    code: "return 0",
  }),

  /* ---------------- hidden: registered so programs that use them load ---------------- */

  /*
   * procedures_defreturn: as procedures_defnoreturn, plus the RETURN input:
   *   TS: function doSomething () {\n    <STACK>\n    return <RETURN>\n}     Py: def ...:\n    return <RETURN>
   */
  {
    type: "procedures_defreturn",
    category: C,
    builtin: true,
    json: {},
    fields: { NAME: "doSomething" },
    ts: "custom",
    py: "custom",
    description: "Define a function that returns a value.",
    topLevel: true,
    hidden: true,
  },
  /* procedures_callreturn: TS/Py "doSomething(<ARGS>)" as an expression (ORDER.FUNCTION_CALL). */
  {
    type: "procedures_callreturn",
    category: C,
    builtin: true,
    json: {},
    fields: { [EXTRA_STATE_KEY]: { name: "doSomething" } },
    ts: "custom",
    py: "custom",
    description: "Run the code in a function and use the value it returns.",
    hidden: true,
  },
  /*
   * procedures_ifreturn: TS "if (<CONDITION>) {\n    return <VALUE>\n}"
   *                     Py "if <CONDITION>:\n    return <VALUE>"
   */
  {
    type: "procedures_ifreturn",
    category: C,
    builtin: true,
    json: {},
    ts: "custom",
    py: "custom",
    description: "If a value is true, then return a second value.",
    hidden: true,
  },
];
