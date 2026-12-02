import type { EditorMode, Project } from "../contracts";

/** Which text language the toggle offers next to "Blocks". */
export type TextMode = "js" | "py";

/** Monaco language ids used by the code view. */
export type CodeLanguage = "typescript" | "python";

/** Which file of the project the code view shows (Explorer). */
export type CodeFile = "main" | "readme";

/**
 * The project as the editor sees it: the shared `Project` plus optional editor-only fields.
 * The store keeps unknown fields, so these survive a save/load round trip.
 */
export interface EditorProject extends Project {
  /** Extensions added from the Extensions gallery (ids from ./extensions). */
  extensions?: string[];
  /** Last text language used, shown in the toggle while in Blocks. */
  textMode?: TextMode;
}

/** A problem to underline in the code view (1-based line/column). */
export interface CodeMarker {
  line: number;
  column?: number;
  message: string;
}

/** Text pushed into the code view; bump `version` to replace the editor content. */
export interface CodeDoc {
  language: CodeLanguage;
  text: string;
  version: number;
}

/** A failed conversion between views, shown in the "Unable to convert" dialog. */
export interface ConvertError {
  source: TextMode;
  target: EditorMode;
  line: number | null;
  message: string;
}

export function textModeOf(mode: EditorMode, fallback: TextMode): TextMode {
  return mode === "js" || mode === "py" ? mode : fallback;
}

export function languageOf(mode: TextMode): CodeLanguage {
  return mode === "py" ? "python" : "typescript";
}

export const LANGUAGE_LABEL: Record<TextMode, string> = { js: "JavaScript", py: "Python" };

export const MAIN_FILE_NAME: Record<TextMode, string> = { js: "main.ts", py: "main.py" };
