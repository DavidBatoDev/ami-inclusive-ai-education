/** Math category (#9400d3), plus the hidden slider shadows used across the toolbox. */
import type { CategoryId } from "../../contracts";
import {
  type BlockArg,
  type CatalogBlockSpec,
  type SliderRange,
  SLIDER_TYPES,
  customField,
  def,
  dropdown,
  input,
  num,
  reporterJson,
} from "./helpers";

const C: CategoryId = "math";

/*
 * math_arithmetic (Blockly built-in), OP = ADD | MINUS | MULTIPLY | DIVIDE | POWER.
 *   TS/Py: A + B, A - B, A * B, A / B, A ** B  (ORDER.ADDITION / SUBTRACTION / MULTIPLICATION /
 *   DIVISION / EXPONENTIATION; operands parenthesised only when needed).
 */
function arithmetic(op: "ADD" | "MINUS" | "MULTIPLY" | "DIVIDE", symbol: string, code: string, description: string): CatalogBlockSpec {
  return {
    type: "math_arithmetic",
    category: C,
    builtin: true,
    json: {},
    fields: { OP: op },
    shadows: { A: num(0), B: num(0) },
    ts: "custom",
    py: "custom",
    description,
    snippet: `0 ${symbol} 0`,
    code,
  };
}

const MIN_MAX_JSON = reporterJson(
  "%1 of %2 and %3",
  [
    dropdown("OP", [
      ["min", "Math.min"],
      ["max", "Math.max"],
    ]),
    input("A", "Number"),
    input("B", "Number"),
  ],
  "Number",
);

/*
 * py custom for math_min_max: min(<A>, <B>) / max(<A>, <B>).
 */
function minMax(op: "Math.min" | "Math.max"): CatalogBlockSpec {
  const word = op === "Math.min" ? "min" : "max";
  return def({
    type: "math_min_max",
    category: C,
    json: MIN_MAX_JSON,
    fields: { OP: op },
    shadows: { A: num(0), B: num(0) },
    ts: "$OP($A, $B)",
    py: "custom",
    description: op === "Math.min" ? "Returns the smaller of two numbers." : "Returns the larger of two numbers.",
    snippet: `${word} a b`,
    code: `${op}(0, 0)`,
  });
}

function sliderShadow(range: SliderRange): CatalogBlockSpec {
  const [min, max] = range.split("..").map(Number) as [number, number];
  const slider: BlockArg = customField("field_slider", "SLIDER", min, { min, max, precision: 1 });
  return def({
    type: SLIDER_TYPES[range],
    category: C,
    json: reporterJson("%1", [slider], "Number"),
    ts: "$SLIDER",
    py: "$SLIDER",
    order: "ATOMIC",
    description: `A number from ${min} to ${max}.`,
    hidden: true,
  });
}

export const MATH_BLOCKS: CatalogBlockSpec[] = [
  arithmetic("ADD", "+", "0 + 0", "Returns the sum of two numbers."),
  arithmetic("MINUS", "-", "0 - 0", "Returns the difference of two numbers."),
  arithmetic("MULTIPLY", "×", "0 * 0", "Returns the product of two numbers."),
  arithmetic("DIVIDE", "÷", "0 / 0", "Returns the quotient of two numbers."),
  /* math_number (Blockly built-in).  TS/Py: the number (negative values at ORDER.UNARY_NEGATION). */
  {
    type: "math_number",
    category: C,
    builtin: true,
    json: {},
    fields: { NUM: 0 },
    ts: "custom",
    py: "custom",
    order: "ATOMIC",
    description: "A number.",
    snippet: "0",
    code: "0",
  },
  /*
   * custom: TS/Py: <DIVIDEND> % <DIVISOR>  (ORDER.MODULUS on both operands).
   */
  def({
    type: "math_modulo",
    category: C,
    json: reporterJson("remainder of %1 / %2", [input("DIVIDEND", "Number"), input("DIVISOR", "Number")], "Number"),
    shadows: { DIVIDEND: num(0), DIVISOR: num(1) },
    ts: "custom",
    py: "custom",
    order: "MODULUS",
    description: "Returns the remainder of a division.",
    snippet: "remainder of",
    code: "0 % 1",
  }),
  minMax("Math.min"),
  minMax("Math.max"),
  def({
    type: "math_abs",
    category: C,
    json: reporterJson("absolute of %1", [input("X", "Number")], "Number"),
    shadows: { X: num(0) },
    ts: "Math.abs($X)",
    py: "abs($X)",
    description: "Returns the absolute value of a number (the value without regard to whether it is positive or negative).",
    snippet: "abs x",
  }),
  def({
    type: "math_js_op",
    category: C,
    json: reporterJson(
      "%1 %2",
      [
        dropdown("OP", [
          ["square root", "Math.sqrt"],
          ["sin", "Math.sin"],
          ["cos", "Math.cos"],
          ["tan", "Math.tan"],
        ]),
        input("X", "Number"),
      ],
      "Number",
    ),
    shadows: { X: num(0) },
    ts: "$OP($X)",
    py: "$OP($X)",
    description: "Returns the square root, sine, cosine or tangent of a number (angles in radians).",
    snippet: "sqrt x",
    code: "Math.sqrt(0)",
  }),
  def({
    type: "math_js_round",
    category: C,
    json: reporterJson(
      "%1 %2",
      [
        dropdown("OP", [
          ["round", "Math.round"],
          ["ceiling", "Math.ceil"],
          ["floor", "Math.floor"],
          ["truncate", "Math.trunc"],
        ]),
        input("X", "Number"),
      ],
      "Number",
    ),
    shadows: { X: num(0) },
    ts: "$OP($X)",
    py: "$OP($X)",
    description: "Rounds a number to an integer: to the nearest, up, down or towards zero.",
    snippet: "round x",
    code: "Math.round(0)",
  }),
  def({
    type: "math_random_int",
    category: C,
    json: reporterJson("pick random %1 to %2", [input("MIN", "Number"), input("MAX", "Number")], "Number"),
    shadows: { MIN: num(0), MAX: num(10) },
    ts: "randint($MIN, $MAX)",
    py: "randint($MIN, $MAX)",
    description: "Returns a pseudo-random number between min and max (both included).",
    snippet: "randint min max",
  }),
  def({
    type: "math_constrain",
    category: C,
    json: reporterJson(
      "constrain %1 between %2 and %3",
      [input("VALUE", "Number"), input("LOW", "Number"), input("HIGH", "Number")],
      "Number",
    ),
    shadows: { VALUE: num(0), LOW: num(0), HIGH: num(0) },
    ts: "Math.constrain($VALUE, $LOW, $HIGH)",
    py: "Math.constrain($VALUE, $LOW, $HIGH)",
    description: "Constrains a number to be within a range",
    snippet: "constrain value low high",
  }),
  def({
    type: "math_map",
    category: C,
    json: reporterJson(
      "map %1 from low %2 high %3 to low %4 high %5",
      [
        input("VALUE", "Number"),
        input("FROM_LOW", "Number"),
        input("FROM_HIGH", "Number"),
        input("TO_LOW", "Number"),
        input("TO_HIGH", "Number"),
      ],
      "Number",
      { inline: false },
    ),
    shadows: { VALUE: num(0), FROM_LOW: num(0), FROM_HIGH: num(1023), TO_LOW: num(0), TO_HIGH: num(4) },
    ts: "Math.map($VALUE, $FROM_LOW, $FROM_HIGH, $TO_LOW, $TO_HIGH)",
    py: "Math.map($VALUE, $FROM_LOW, $FROM_HIGH, $TO_LOW, $TO_HIGH)",
    description: "Re-maps a number from one range to another. That is, a value of from low would get mapped to to low, a value of from high to to high, values in-between to values in-between, etc.",
    snippet: "map value fromLow fromHigh toLow toHigh",
  }),
  def({
    type: "math_random_boolean",
    category: C,
    json: reporterJson("pick random true or false", [], "Boolean"),
    ts: "Math.randomBoolean()",
    py: "Math.random_boolean()",
    description: "Generates a true or false value randomly, just like flipping a coin.",
    snippet: "random boolean",
  }),
  /*
   * custom: TS/Py: <VALUE> * Math.PI / 180   (ORDER.DIVISION; VALUE at ORDER.MULTIPLICATION).
   * Decompile "x * Math.PI / 180" back to this block.
   */
  def({
    type: "math_degrees_to_radians",
    category: C,
    json: reporterJson("convert %1 from degrees to radians", [input("VALUE", "Number")], "Number"),
    shadows: { VALUE: num(0) },
    ts: "custom",
    py: "custom",
    order: "DIVISION",
    description: "Converts an angle in degrees to radians.",
    snippet: "convert degrees to radians",
    code: "0 * Math.PI / 180",
  }),
  def({
    type: "math_constant",
    category: C,
    json: reporterJson(
      "%1",
      [
        dropdown("CONSTANT", [
          ["π", "Math.PI"],
          ["e", "Math.E"],
          ["ln(2)", "Math.LN2"],
          ["ln(10)", "Math.LN10"],
          ["log₂(e)", "Math.LOG2E"],
          ["log₁₀(e)", "Math.LOG10E"],
          ["√½", "Math.SQRT1_2"],
          ["√2", "Math.SQRT2"],
        ]),
      ],
      "Number",
    ),
    ts: "$CONSTANT",
    py: "$CONSTANT",
    order: "MEMBER",
    description: "A mathematical constant such as π (3.141…) or e (2.718…).",
    snippet: "PI",
    code: "Math.PI",
  }),

  /* ---------------- hidden helpers: slider number shadows ---------------- */
  sliderShadow("0..4"),
  sliderShadow("0..1"),
  sliderShadow("0..180"),
  sliderShadow("0..255"),
  sliderShadow("0..1023"),
];
