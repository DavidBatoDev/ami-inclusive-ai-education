/**
 * Parses MakeCode-style TypeScript: sucrase strips the type syntax (keeping every line where it
 * was), then acorn parses the JavaScript with locations. Source text for code that cannot be
 * shown as blocks is taken from the original TypeScript lines whenever a node spans whole lines,
 * so type annotations survive inside grey code blocks.
 */
import { parse } from "acorn";
import type * as A from "acorn";
import { transform } from "sucrase";

export interface ParsedTs {
  program: A.Program;
  js: string;
  jsLines: string[];
  tsLines: string[];
}

export type ParseOutcome =
  | { ok: true; parsed: ParsedTs }
  | { ok: false; error: string; line: number; column: number };

function messageOf(e: unknown): string {
  return (e instanceof Error ? e.message : String(e)).replace(/\s*\(\d+:\d+\)\s*$/, "");
}

/** Strips TypeScript syntax and parses the result. */
export function parseTs(ts: string): ParseOutcome {
  let js: string;
  try {
    js = transform(ts, { transforms: ["typescript"], disableESTransforms: true }).code;
  } catch (e) {
    const loc = (e as { loc?: { line: number; column: number } }).loc;
    return { ok: false, error: messageOf(e), line: loc?.line ?? 1, column: (loc?.column ?? 0) + 1 };
  }
  try {
    const program = parse(js, { ecmaVersion: "latest", sourceType: "script", locations: true });
    return { ok: true, parsed: { program, js, jsLines: js.split("\n"), tsLines: ts.split("\n") } };
  } catch (e) {
    const loc = (e as { loc?: { line: number; column: number } }).loc;
    return { ok: false, error: messageOf(e), line: loc?.line ?? 1, column: (loc?.column ?? 0) + 1 };
  }
}

/** The JavaScript text of a node (types already stripped). */
export function jsText(parsed: ParsedTs, node: A.Node): string {
  return parsed.js.slice(node.start, node.end);
}

function leadingWhitespace(line: string): string {
  return /^\s*/.exec(line)?.[0] ?? "";
}

/**
 * Original TypeScript lines `startLine..endLine` (1-based, inclusive), de-indented so the first
 * line starts at column 0 and trailing whitespace removed.
 */
export function lineRangeSource(parsed: ParsedTs, startLine: number, endLine: number): string {
  const lines = parsed.tsLines.slice(startLine - 1, endLine);
  const base = leadingWhitespace(lines[0] ?? "");
  return lines
    .map((line) => (line.startsWith(base) ? line.slice(base.length) : line.trimStart()).replace(/\s+$/, ""))
    .join("\n")
    .replace(/^\n+|\n+$/g, "");
}

function onlyTrailing(rest: string): boolean {
  return /^\s*;?\s*(\/\/.*)?$/.test(rest);
}

/**
 * Source of a statement: the original TypeScript lines when the statement occupies them alone
 * (types and trailing comments kept), otherwise the JavaScript slice.
 */
export function statementSource(parsed: ParsedTs, node: A.Node): string {
  const loc = node.loc;
  if (loc) {
    const first = parsed.jsLines[loc.start.line - 1] ?? "";
    const last = parsed.jsLines[loc.end.line - 1] ?? "";
    if (first.slice(0, loc.start.column).trim() === "" && onlyTrailing(last.slice(loc.end.column))) {
      return lineRangeSource(parsed, loc.start.line, loc.end.line);
    }
  }
  return jsText(parsed, node);
}

/** 1-based first and last line of a node. */
export function lineSpan(node: A.Node): [number, number] {
  return [node.loc?.start.line ?? 1, node.loc?.end.line ?? node.loc?.start.line ?? 1];
}

/**
 * Original lines that held TypeScript-only declarations (interfaces, type aliases, declare ...):
 * non-blank in the TypeScript, blank after stripping, and outside every node in `covered`.
 * Returns [startLine, endLine] groups of consecutive lines.
 */
export function typeOnlyLineGroups(parsed: ParsedTs, covered: [number, number][]): [number, number][] {
  const groups: [number, number][] = [];
  let open: [number, number] | null = null;
  for (let i = 0; i < parsed.tsLines.length; i++) {
    const line = i + 1;
    const ts = parsed.tsLines[i] ?? "";
    const js = parsed.jsLines[i] ?? "";
    const removed = ts.trim() !== "" && js.trim() === "" && !covered.some(([a, b]) => line >= a && line <= b);
    if (removed) {
      if (open && open[1] === line - 1) open[1] = line;
      else {
        open = [line, line];
        groups.push(open);
      }
    }
  }
  return groups;
}

/** The TypeScript annotation written after `name:` on a line ("number[]", "game.LedSprite"), if any. */
export function annotationOf(line: string, name: string): string | null {
  const escaped = name.replace(/[$]/g, "\\$");
  const m = new RegExp(`(?:^|[^\\w$.])${escaped}\\s*:\\s*([A-Za-z_$][\\w$.]*(?:<[^>=]*>)?(?:\\[\\])*)`).exec(line);
  return m?.[1] ?? null;
}
