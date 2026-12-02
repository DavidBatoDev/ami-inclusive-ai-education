/** Loops category (#00aa00). */
import type { CategoryId } from "../../contracts";
import {
  type CatalogBlockSpec,
  bool,
  containerJson,
  def,
  eventJson,
  input,
  num,
  statementJson,
  timePicker,
  variable,
  variableField,
} from "./helpers";

const C: CategoryId = "loops";

export const LOOPS_BLOCKS: CatalogBlockSpec[] = [
  /*
   * custom: the loop counter is a fresh variable "index" (then "index2", "index3" ... when
   * that name is taken in the enclosing scope):
   *   TS: for (let index = 0; index < 4; index++) {\n    <DO>\n}
   *   Py: for index in range(4):\n    <DO>          (empty body -> "pass")
   */
  def({
    type: "loops_repeat",
    category: C,
    json: containerJson("repeat %1 times", [input("TIMES", "Number")], "DO", "do"),
    shadows: { TIMES: num(4) },
    ts: "custom",
    py: "custom",
    description: "Run the same sequence of actions multiple times.",
    snippet: "repeat times",
    code: "for (let index = 0; index < 4; index++) {\n    \n}",
  }),
  def({
    type: "loops_while",
    category: C,
    json: containerJson("while %1", [input("COND", "Boolean")], "DO", "do"),
    shadows: { COND: bool(false) },
    ts: "while ($COND) {\n$DO\n}",
    py: "while $COND:\n$DO",
    description: "Run a sequence of operations while a condition is true.",
    snippet: "while condition",
    code: "while (false) {\n    \n}",
  }),
  /*
   * py custom: range end is TO + 1, folded when TO is a number literal:
   *   for index in range(5):\n    <DO>        (TO = 4)
   *   for index in range(n + 1):\n    <DO>    (TO = n)
   */
  def({
    type: "loops_for",
    category: C,
    json: containerJson("for %1 from 0 to %2", [variableField("VAR", "index"), input("TO", "Number")], "DO", "do"),
    shadows: { TO: num(4) },
    ts: "for (let $VAR = 0; $VAR <= $TO; $VAR++) {\n$DO\n}",
    py: "custom",
    description: "Repeat code for a given number of times using an index variable.",
    snippet: "for index",
    code: "for (let index = 0; index <= 4; index++) {\n    \n}",
  }),
  def({
    type: "loops_for_of",
    category: C,
    json: containerJson("for element %1 of %2", [variableField("VAR", "value"), input("LIST", "Array")], "DO", "do"),
    shadows: { LIST: variable("list") },
    ts: "for (let $VAR of $LIST) {\n$DO\n}",
    py: "for $VAR in $LIST:\n$DO",
    description: "Run a sequence of operations for each value of an array.",
    snippet: "for of value list",
    code: "for (let value of list) {\n    \n}",
  }),
  def({
    type: "loops_every_interval",
    category: C,
    json: eventJson("every %1 ms", [input("INTERVAL", "Number")]),
    shadows: { INTERVAL: timePicker(500) },
    ts: "loops.everyInterval($INTERVAL, function () {\n$HANDLER\n})",
    py: "def on_every_interval():\n$HANDLER\nloops.every_interval($INTERVAL, on_every_interval)",
    description:
      "Repeats the code forever in the background. After each iteration, allows other codes to run for a set duration so that it runs on a timer",
    snippet: "every interval interval",
    topLevel: true,
  }),
  def({
    type: "loops_break",
    category: C,
    json: statementJson("break", [], { next: false }),
    ts: "break",
    py: "break",
    description: "Exit the current loop.",
    snippet: "break",
  }),
  def({
    type: "loops_continue",
    category: C,
    json: statementJson("continue", [], { next: false }),
    ts: "continue",
    py: "continue",
    description: "Skip the rest of the current loop iteration and continue with the next one.",
    snippet: "continue",
  }),
  def({
    type: "loops_pause_until",
    category: C,
    json: statementJson("pause until %1", [input("CONDITION", "Boolean")]),
    shadows: { CONDITION: bool(true) },
    ts: "pauseUntil(() => $CONDITION)",
    py: "pause_until(lambda: $CONDITION)",
    description: "Busy wait for a condition to be true",
    snippet: "pause until condition",
  }),
];
