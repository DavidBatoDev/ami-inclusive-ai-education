/** Small text helpers shared by the generators and converters. */

export const INDENT = "    ";

/** Indents every line one level. */
export function indent(lines: string[]): string[] {
  return lines.map((line) => INDENT + line);
}

/** Splits multi-line strings so every entry is exactly one line. */
export function flatLines(lines: string[]): string[] {
  return lines.flatMap((line) => line.split("\n"));
}

/**
 * LED matrix rows as MakeCode prints them: one string per row, cells separated by a space,
 * "#" for a lit LED and "." for an unlit one. `value` is row-major, `columns` cells per row.
 */
export function ledRows(value: string, columns: number): string[] {
  const rows: string[] = [];
  for (let r = 0; r < 5; r++) {
    const cells: string[] = [];
    for (let c = 0; c < columns; c++) cells.push(value.charAt(r * columns + c) === "#" ? "#" : ".");
    rows.push(cells.join(" "));
  }
  return rows;
}

/**
 * Reads an LED pattern written as "#"/"." cells (whitespace ignored; "1"/"*" also count as lit,
 * "0" as unlit). Returns null unless it has exactly `count` cells.
 */
export function parseLedCells(text: string, count: number): string | null {
  const cells = text.replace(/\s+/g, "");
  if (cells.length !== count) return null;
  let out = "";
  for (const ch of cells) {
    if (ch === "#" || ch === "*" || ch === "1") out += "#";
    else if (ch === "." || ch === "0") out += ".";
    else return null;
  }
  return out;
}

/** "showNumber" -> "show_number", "_pickRandom" -> "_pick_random", "redirectToUSB" -> "redirect_to_usb". */
export function camelToSnake(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
    .toLowerCase();
}

/** "show_number" -> "showNumber", "_pick_random" -> "_pickRandom". */
export function snakeToCamel(name: string): string {
  const lead = /^_*/.exec(name)?.[0] ?? "";
  const parts = name.slice(lead.length).split("_");
  return lead + parts.map((p, i) => (i === 0 ? p : p.charAt(0).toUpperCase() + p.slice(1))).join("");
}

/** "SMALL_HEART" -> "SmallHeart". */
export function upperSnakeToPascal(name: string): string {
  return name
    .toLowerCase()
    .split("_")
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("");
}

const TS_RESERVED = new Set([
  "break", "case", "catch", "class", "const", "continue", "debugger", "default", "delete", "do", "else", "enum",
  "export", "extends", "false", "finally", "for", "function", "if", "import", "in", "instanceof", "new", "null",
  "return", "super", "switch", "this", "throw", "true", "try", "typeof", "var", "void", "while", "with", "let",
  "static", "yield", "await", "implements", "interface", "package", "private", "protected", "public",
]);

const PY_RESERVED = new Set([
  "False", "None", "True", "and", "as", "assert", "async", "await", "break", "class", "continue", "def", "del",
  "elif", "else", "except", "finally", "for", "from", "global", "if", "import", "in", "is", "lambda", "nonlocal",
  "not", "or", "pass", "raise", "return", "try", "while", "with", "yield",
]);

/** A variable name that is a valid TypeScript identifier (invalid characters become "_"). */
export function tsIdentifier(name: string): string {
  let id = name.replace(/[^\p{L}\p{N}_$]/gu, "_");
  if (!id || /^\p{N}/u.test(id)) id = `_${id}`;
  return TS_RESERVED.has(id) ? `${id}_` : id;
}

/** A variable name that is a valid Python identifier. */
export function pyIdentifier(name: string): string {
  let id = name.replace(/[^\p{L}\p{N}_]/gu, "_");
  if (!id || /^\p{N}/u.test(id)) id = `_${id}`;
  return PY_RESERVED.has(id) ? `${id}_` : id;
}

/** Formats a number field value the way the editor prints it. */
export function formatNumber(raw: string | null): string {
  if (raw === null || raw.trim() === "") return "0";
  const n = Number(raw);
  if (!Number.isFinite(n)) return "0";
  return String(n);
}
