/**
 * Logic category (#00a4a6). Every block here is a Blockly built-in (wording comes from
 * BLOCKLY_MSG_OVERRIDES in ./index.ts), so `ts`/`py` are "custom".
 */
import type { CategoryId } from "../../contracts";
import { type CatalogBlockSpec, EXTRA_STATE_KEY, bool, num, txt } from "./helpers";

const C: CategoryId = "logic";
const CONDITIONALS = "Conditionals";
const COMPARISON = "Comparison";
const BOOLEAN = "Boolean";

export const LOGIC_BLOCKS: CatalogBlockSpec[] = [
  /*
   * controls_if (+/- mutator from @blockly/block-plus-minus; extraState { elseIfCount?, hasElse? }).
   *   TS: if (<IF0>) {\n    <DO0>\n} else if (<IF1>) {\n    <DO1>\n} else {\n    <ELSE>\n}
   *   Py: if <IF0>:\n    <DO0>\nelif <IF1>:\n    <DO1>\nelse:\n    <ELSE>     (empty branch -> "pass")
   */
  {
    type: "controls_if",
    category: C,
    group: CONDITIONALS,
    builtin: true,
    json: {},
    shadows: { IF0: bool(true) },
    ts: "custom",
    py: "custom",
    description: "Run code if a condition is true.",
    snippet: "if then",
    code: "if (true) {\n    \n}",
  },
  /* Same type, flyout preset with the else branch (extraState { hasElse: true }). */
  {
    type: "controls_if",
    category: C,
    group: CONDITIONALS,
    builtin: true,
    json: {},
    shadows: { IF0: bool(true) },
    fields: { [EXTRA_STATE_KEY]: { hasElse: true } },
    ts: "custom",
    py: "custom",
    description: "Run code if a condition is true, otherwise run the code in else.",
    snippet: "if then else",
    code: "if (true) {\n    \n} else {\n    \n}",
  },
  /*
   * logic_compare, OP = EQ | NEQ | LT | LTE | GT | GTE.
   *   TS: A == B, A != B, A < B, A <= B, A > B, A >= B      (ORDER.EQUALITY / RELATIONAL)
   *   Py: same operators.
   */
  {
    type: "logic_compare",
    category: C,
    group: COMPARISON,
    builtin: true,
    json: {},
    fields: { OP: "EQ" },
    shadows: { A: num(0), B: num(0) },
    ts: "custom",
    py: "custom",
    description: "Compare two numbers.",
    snippet: "0 = 0",
    code: "0 == 0",
  },
  {
    type: "logic_compare",
    category: C,
    group: COMPARISON,
    builtin: true,
    json: {},
    fields: { OP: "LT" },
    shadows: { A: num(0), B: num(0) },
    ts: "custom",
    py: "custom",
    description: "Check if the first number is smaller than the second.",
    snippet: "0 < 0",
    code: "0 < 0",
  },
  {
    type: "logic_compare",
    category: C,
    group: COMPARISON,
    builtin: true,
    json: {},
    fields: { OP: "EQ" },
    shadows: { A: txt(""), B: txt("") },
    ts: "custom",
    py: "custom",
    description: "Compare two strings.",
    snippet: "\"\" = \"\"",
    code: "\"\" == \"\"",
  },
  /*
   * logic_operation, OP = AND | OR.
   *   TS: A && B / A || B          Py: A and B / A or B
   */
  {
    type: "logic_operation",
    category: C,
    group: BOOLEAN,
    builtin: true,
    json: {},
    fields: { OP: "AND" },
    ts: "custom",
    py: "custom",
    description: "Returns true if both inputs are true.",
    snippet: "and",
    code: "true && true",
  },
  {
    type: "logic_operation",
    category: C,
    group: BOOLEAN,
    builtin: true,
    json: {},
    fields: { OP: "OR" },
    ts: "custom",
    py: "custom",
    description: "Returns true if at least one of the inputs is true.",
    snippet: "or",
    code: "true || true",
  },
  /*
   * logic_negate.  TS: !(<BOOL>)     Py: not (<BOOL>)   (parentheses kept, as MakeCode prints them)
   */
  {
    type: "logic_negate",
    category: C,
    group: BOOLEAN,
    builtin: true,
    json: {},
    ts: "custom",
    py: "custom",
    description: "Returns true if the input is false. Returns false if the input is true.",
    snippet: "not",
    code: "!(true)",
  },
  /* logic_boolean, BOOL = TRUE | FALSE.  TS: true / false     Py: True / False */
  {
    type: "logic_boolean",
    category: C,
    group: BOOLEAN,
    builtin: true,
    json: {},
    fields: { BOOL: "TRUE" },
    ts: "custom",
    py: "custom",
    description: "The boolean value true.",
    snippet: "true",
    code: "true",
  },
  {
    type: "logic_boolean",
    category: C,
    group: BOOLEAN,
    builtin: true,
    json: {},
    fields: { BOOL: "FALSE" },
    ts: "custom",
    py: "custom",
    description: "The boolean value false.",
    snippet: "false",
    code: "false",
  },
];
