/**
 * Helpers that write MakeCode-style TypeScript (4-space indents, `function () {}` callbacks,
 * no semicolons) for the tutorial and example programs.
 */

const INDENT = "    ";

/** Trims the leading newline of a template and makes sure the program ends with exactly one newline. */
export function program(source: string): string {
  return source.replace(/^\n/, "").replace(/\s+$/, "") + "\n";
}

/** Splits "#.#.# / ....." style rows into the five display rows. */
function rowsOf(pattern: string): string[] {
  const flat = pattern.replace(/[^#.]/g, "");
  if (flat.length !== 25) throw new Error(`LED pattern must have 25 cells, got ${flat.length}: ${pattern}`);
  const rows: string[] = [];
  for (let r = 0; r < 5; r++) rows.push(flat.slice(r * 5, r * 5 + 5).split("").join(" "));
  return rows;
}

/**
 * `basic.showLeds(...)` (or another LED-template call) at the given nesting level.
 * The rows and the closing backtick sit one level deeper than the call, like the blocks generate them.
 */
export function leds(level: number, pattern: string, call = "basic.showLeds"): string {
  const pad = INDENT.repeat(level);
  const inner = INDENT.repeat(level + 1);
  return [`${pad}${call}(\``, ...rowsOf(pattern).map((row) => inner + row), `${inner}\`)`].join("\n");
}

/** LED patterns used by the programs ('#' on, '.' off; whitespace and "/" are ignored). */
export const PATTERNS = {
  heart: ".#.#. ##### ##### .###. ..#..",
  blank: "..... ..... ..... ..... .....",
  smile: "..... .#.#. ..... #...# .###.",
  frown: "..... .#.#. ..... .###. #...#",
  silly: "#...# ..... ##### ...## ...##",
  rock: "..... .###. .###. .###. .....",
  paper: "##### #...# #...# #...# #####",
  scissors: "##..# ##.#. ..#.. ##.#. ##..#",
  dot: "..... ..... ..#.. ..... .....",
  dash: "..... ..... ##### ..... .....",
  full: "##### ##### ##### ##### #####",
  cat: "#...# ##### #.#.# ##### .###.",
  dollar: ".#### #.#.. .###. ..#.# ####.",
  openMouth: "..... .#.#. ..... .###. .###.",
  wall: "#...# #...# #...# #...# #...#",
} as const;
