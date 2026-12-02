/** Basic category (#1e90ff). */
import type { CategoryId } from "../../contracts";
import {
  type CatalogBlockSpec,
  customField,
  def,
  dropdown,
  eventJson,
  input,
  num,
  reporterJson,
  statementJson,
  timePicker,
  txt,
} from "./helpers";

const C: CategoryId = "basic";

/** 25 LEDs, all off ('.' = off, '#' = on), rows top to bottom. */
export const EMPTY_LEDS = ".".repeat(25);

export const BASIC_BLOCKS: CatalogBlockSpec[] = [
  def({
    type: "basic_show_number",
    category: C,
    json: statementJson("show number %1", [input("NUMBER", "Number")]),
    shadows: { NUMBER: num(0) },
    ts: "basic.showNumber($NUMBER)",
    py: "basic.show_number($NUMBER)",
    description: "Scroll a number on the screen. If the number fits on the screen (i.e. is a single digit), do not scroll.",
    snippet: "show number value",
  }),
  /*
   * custom: the 25-char LEDS value is printed as a 5x5 template literal, one row per line,
   * cells separated by spaces, indented one level deeper than the statement:
   *   TS:
   *     basic.showLeds(`
   *         . # . # .
   *         # # # # #
   *         # # # # #
   *         . # # # .
   *         . . # . .
   *         `)
   *   Python:
   *     basic.show_leds("""
   *         . # . # .
   *         # # # # #
   *         # # # # #
   *         . # # # .
   *         . . # . .
   *         """)
   */
  def({
    type: "basic_show_leds",
    category: C,
    json: {
      message0: "show leds",
      message1: "%1",
      args1: [customField("field_leds", "LEDS", EMPTY_LEDS)],
      previousStatement: null,
      nextStatement: null,
    },
    ts: "custom",
    py: "custom",
    description: "Draws an image on the LED screen.",
    snippet: "show leds",
    code: "basic.showLeds(`\n    . . . . .\n    . . . . .\n    . . . . .\n    . . . . .\n    . . . . .\n    `)",
  }),
  def({
    type: "basic_show_icon",
    category: C,
    json: statementJson("show icon %1", [customField("field_icon", "ICON", "IconNames.Heart")]),
    ts: "basic.showIcon($ICON)",
    py: "basic.show_icon($ICON)",
    description: "Draws the selected icon on the LED screen",
    snippet: "show icon icon",
  }),
  def({
    type: "basic_show_string",
    category: C,
    json: statementJson("show string %1", [input("TEXT", "String")]),
    shadows: { TEXT: txt("Hello!") },
    ts: "basic.showString($TEXT)",
    py: "basic.show_string($TEXT)",
    description:
      "Display text on the display, one character at a time. If the string fits on the screen (i.e. is one letter), does not scroll.",
    snippet: "show string Hello!",
  }),
  def({
    type: "basic_clear_screen",
    category: C,
    json: statementJson("clear screen"),
    ts: "basic.clearScreen()",
    py: "basic.clear_screen()",
    description: "Turn off all LEDs",
    snippet: "clear screen",
  }),
  def({
    type: "basic_forever",
    category: C,
    json: eventJson("forever"),
    ts: "basic.forever(function () {\n$HANDLER\n})",
    py: "def on_forever():\n$HANDLER\nbasic.forever(on_forever)",
    description: "Repeats the code forever in the background. On each iteration, allows other codes to run.",
    snippet: "forever",
    topLevel: true,
  }),
  /*
   * custom: "on start" has no wrapper. Its body is emitted as plain top-level statements
   * (TS and Python alike), after the global variable declarations and in source order
   * with the event registrations. An empty "on start" emits nothing.
   */
  def({
    type: "basic_on_start",
    category: C,
    json: eventJson("on start"),
    ts: "custom",
    py: "custom",
    description: "Events and blocks inside this run when the program starts",
    snippet: "on start",
    topLevel: true,
    code: "",
  }),
  def({
    type: "basic_pause",
    category: C,
    json: statementJson("pause (ms) %1", [input("PAUSE", "Number")]),
    shadows: { PAUSE: timePicker(100) },
    ts: "basic.pause($PAUSE)",
    py: "basic.pause($PAUSE)",
    description: "Pause for the specified time in milliseconds",
    snippet: "pause ms",
  }),
  def({
    type: "basic_show_arrow",
    category: C,
    json: statementJson("show arrow %1", [customField("field_arrow", "DIRECTION", "ArrowNames.North")]),
    ts: "basic.showArrow($DIRECTION)",
    py: "basic.show_arrow($DIRECTION)",
    description: "Draws an arrow on the LED screen",
    snippet: "show arrow direction",
  }),

  /* ---------------- hidden helpers ---------------- */

  /**
   * Millisecond picker shadow ("100 ▾") plugged into pause and every-interval.
   * When decompiling a value that is not one of the options, plug a math_number block
   * into the input instead of this shadow.
   */
  def({
    type: "basic_time_picker",
    category: C,
    json: reporterJson(
      "%1",
      [
        dropdown("MS", [
          ["100", "100"],
          ["200", "200"],
          ["500", "500"],
          ["1000", "1000"],
          ["2000", "2000"],
        ]),
      ],
      "Number",
    ),
    ts: "$MS",
    py: "$MS",
    order: "ATOMIC",
    description: "A time in milliseconds",
    hidden: true,
  }),
];
