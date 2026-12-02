/**
 * Text category (#b8860b, under Advanced). Receivers written as "$TEXT." are generated at
 * ORDER.MEMBER (see the template rules in ./index.ts).
 */
import type { CategoryId } from "../../contracts";
import { type CatalogBlockSpec, EXTRA_STATE_KEY, def, input, num, reporterJson, txt } from "./helpers";

const C: CategoryId = "text";

const THIS = () => input("TEXT", "String");

export const TEXT_BLOCKS: CatalogBlockSpec[] = [
  /* text (Blockly built-in).  TS/Py: a double-quoted string literal, JSON-escaped (ORDER.ATOMIC). */
  {
    type: "text",
    category: C,
    builtin: true,
    json: {},
    fields: { TEXT: "" },
    ts: "custom",
    py: "custom",
    order: "ATOMIC",
    description: "A piece of text.",
    snippet: "\"\"",
    code: "\"\"",
  },
  /*
   * text_length (Blockly built-in, input VALUE).
   *   TS: <VALUE>.length  (VALUE at ORDER.MEMBER)      Py: len(<VALUE>)
   */
  {
    type: "text_length",
    category: C,
    builtin: true,
    json: {},
    shadows: { VALUE: txt("Hello") },
    ts: "custom",
    py: "custom",
    order: "MEMBER",
    description: "Returns the number of letters (including spaces) in the text.",
    snippet: "length of",
    code: "\"Hello\".length",
  },
  /*
   * text_join (Blockly built-in, +/- items; extraState { itemCount }).
   *   TS: <ADD0> + <ADD1> + ...   When the first item is not a string literal or string
   *       expression, MakeCode prefixes "" so the + concatenates: "" + x + y.   No items: "".
   *   Py: <ADD0> + <ADD1>, wrapping non-string items in str(...): "Hello" + str(x).
   */
  {
    type: "text_join",
    category: C,
    builtin: true,
    json: {},
    fields: { [EXTRA_STATE_KEY]: { itemCount: 2 } },
    shadows: { ADD0: txt("Hello"), ADD1: txt("World") },
    ts: "custom",
    py: "custom",
    order: "ADDITION",
    description: "Joins multiple pieces of text together.",
    snippet: "join",
    code: "\"Hello\" + \"World\"",
  },
  def({
    type: "text_parse_float",
    category: C,
    json: reporterJson("parse to number %1", [input("TEXT", "String")], "Number"),
    shadows: { TEXT: txt("123") },
    ts: "parseFloat($TEXT)",
    py: "parse_float($TEXT)",
    description: "Converts a string to a number.",
    snippet: "parse float text",
  }),
  def({
    type: "text_split",
    category: C,
    json: reporterJson("split %1 at %2", [THIS(), input("SEPARATOR", "String")], "Array"),
    shadows: { TEXT: txt("this"), SEPARATOR: txt(" ") },
    ts: "$TEXT.split($SEPARATOR)",
    py: "$TEXT.split($SEPARATOR)",
    description: "Splits the text into an array of pieces wherever the separator appears.",
    snippet: "split separator",
    code: "\"this\".split(\" \")",
  }),
  /*
   * py custom: <SEARCH> in <TEXT>   (ORDER.RELATIONAL; operands at ORDER.RELATIONAL).
   */
  def({
    type: "text_includes",
    category: C,
    json: reporterJson("%1 includes %2", [THIS(), input("SEARCH", "String")], "Boolean"),
    shadows: { TEXT: txt("this"), SEARCH: txt("") },
    ts: "$TEXT.includes($SEARCH)",
    py: "custom",
    description: "Returns true if the text contains the search string.",
    snippet: "includes searchValue",
    code: "\"this\".includes(\"\")",
  }),
  def({
    type: "text_index_of",
    category: C,
    json: reporterJson("%1 find index of %2", [THIS(), input("SEARCH", "String")], "Number"),
    shadows: { TEXT: txt("this"), SEARCH: txt("") },
    ts: "$TEXT.indexOf($SEARCH)",
    py: "$TEXT.find($SEARCH)",
    description: "Returns the position of the first occurrence of the search string, or -1 if it is not found.",
    snippet: "index of searchValue",
    code: "\"this\".indexOf(\"\")",
  }),
  def({
    type: "text_is_empty",
    category: C,
    json: reporterJson("%1 is empty", [THIS()], "Boolean"),
    shadows: { TEXT: txt("this") },
    ts: "$TEXT.isEmpty()",
    py: "$TEXT.is_empty()",
    description: "Returns true if the length of the text is zero.",
    snippet: "is empty",
    code: "\"this\".isEmpty()",
  }),
  def({
    type: "text_substr",
    category: C,
    json: reporterJson(
      "substring of %1 from %2 of length %3",
      [THIS(), input("START", "Number"), input("LENGTH", "Number")],
      "String",
    ),
    shadows: { TEXT: txt("this"), START: num(0), LENGTH: num(10) },
    ts: "$TEXT.substr($START, $LENGTH)",
    py: "$TEXT.substr($START, $LENGTH)",
    description: "Return a substring of the current string.",
    snippet: "substr start length",
    code: "\"this\".substr(0, 10)",
  }),
  def({
    type: "text_compare",
    category: C,
    json: reporterJson("compare %1 to %2", [THIS(), input("THAT", "String")], "Number"),
    shadows: { TEXT: txt("this"), THAT: txt("") },
    ts: "$TEXT.compare($THAT)",
    py: "$TEXT.compare($THAT)",
    description: "Compares two strings: returns 0 when they are equal, a negative number when the first comes first, positive otherwise.",
    snippet: "compare that",
    code: "\"this\".compare(\"\")",
  }),
  def({
    type: "text_char_at",
    category: C,
    json: reporterJson("char from %1 at %2", [THIS(), input("POS", "Number")], "String"),
    shadows: { TEXT: txt("this"), POS: num(0) },
    ts: "$TEXT.charAt($POS)",
    py: "$TEXT.char_at($POS)",
    description: "Return the character at the specified index.",
    snippet: "char at pos",
    code: "\"this\".charAt(0)",
  }),
  def({
    type: "text_char_code_at",
    category: C,
    json: reporterJson("char code from %1 at %2", [THIS(), input("POS", "Number")], "Number"),
    shadows: { TEXT: txt("this"), POS: num(0) },
    ts: "$TEXT.charCodeAt($POS)",
    py: "$TEXT.char_code_at($POS)",
    description: "Returns the Unicode value of the character at the specified location.",
    snippet: "char code at pos",
    code: "\"this\".charCodeAt(0)",
  }),
  def({
    type: "text_convert_to_text",
    category: C,
    json: reporterJson("convert %1 to text", [input("VALUE")], "String"),
    shadows: { VALUE: num(0) },
    ts: "convertToText($VALUE)",
    py: "str($VALUE)",
    description: "Convert a number to a string.",
    snippet: "convert to text value",
  }),
  def({
    type: "text_from_char_code",
    category: C,
    json: reporterJson("text from char code %1", [input("CODE", "Number")], "String"),
    shadows: { CODE: num(0) },
    ts: "String.fromCharCode($CODE)",
    py: "String.from_char_code($CODE)",
    description: "Make a string from the given ASCII character code.",
    snippet: "from char code code",
  }),
];
