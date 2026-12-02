/**
 * Monaco setup for the JavaScript / Python views (loaded on demand by CodeEditor).
 *
 * - Workers come from Vite `?worker` imports and are handed out through `MonacoEnvironment.getWorker`.
 * - TypeScript knows the micro:bit API through `API_DECLARATIONS` (an extra lib), targets ES2015 with
 *   the ES5 standard library plus iterables (MakeCode-style `for ... of` loops).
 *   Syntax errors are reported by the simulator's `checkCode` (see EditorPage), so Monaco's own
 *   syntax diagnostics are turned off to avoid duplicate squiggles.
 * - "codebit-light" mirrors the editor colours: #ecf0f1 background and gutter, #dfe7f3 current line.
 */

import * as monaco from "monaco-editor/editor";
import "monaco-editor/features/register.all";
import "monaco-editor/languages/definitions/typescript/register";
import "monaco-editor/languages/definitions/python/register";
import "monaco-editor/languages/definitions/markdown/register";
import { ScriptTarget, typescriptDefaults } from "monaco-editor/languages/features/typescript/register";
import EditorWorker from "monaco-editor/editor/editor.worker?worker";
import TsWorker from "monaco-editor/language/typescript/ts.worker?worker";
import { API_DECLARATIONS } from "../sim";
import type { CodeLanguage } from "./types";

export { monaco };
export type MonacoEditor = monaco.editor.IStandaloneCodeEditor;
export type MonacoModel = monaco.editor.ITextModel;

export const THEME_LIGHT = "codebit-light";
export const THEME_HIGH_CONTRAST = "codebit-hc";
/** Owner id of the markers set from checkCode / pyToTs. */
export const MARKER_OWNER = "codebit";

export const CODE_FONT_FAMILY = 'Menlo, Consolas, "DejaVu Sans Mono", "Ubuntu Mono", "Courier New", monospace';

const MODEL_URIS: Record<CodeLanguage | "readme", string> = {
  typescript: "file:///main.ts",
  python: "file:///main.py",
  readme: "file:///README.md",
};

const MODEL_LANGUAGES: Record<CodeLanguage | "readme", string> = {
  typescript: "typescript",
  python: "python",
  readme: "markdown",
};

globalThis.MonacoEnvironment = {
  getWorker(_workerId: string, label: string): Worker {
    if (label === "typescript" || label === "javascript") return new TsWorker({ name: label });
    return new EditorWorker({ name: label });
  },
};

monaco.editor.defineTheme(THEME_LIGHT, {
  base: "vs",
  inherit: true,
  rules: [
    { token: "", foreground: "000000" },
    { token: "keyword", foreground: "0000ff" },
    { token: "string", foreground: "a31515" },
    { token: "string.escape", foreground: "ee0000" },
    { token: "number", foreground: "098658" },
    { token: "type.identifier", foreground: "267f99" },
    { token: "identifier", foreground: "000000" },
    { token: "delimiter", foreground: "000000" },
    { token: "comment", foreground: "008000" },
    { token: "regexp", foreground: "811f3f" },
    { token: "keyword.md", foreground: "0000ff" },
  ],
  colors: {
    "editor.background": "#ecf0f1",
    "editor.foreground": "#000000",
    "editorGutter.background": "#ecf0f1",
    "editor.lineHighlightBackground": "#dfe7f3",
    "editor.lineHighlightBorder": "#00000000",
    "editorLineNumber.foreground": "#2b2b2b",
    "editorLineNumber.activeForeground": "#000000",
    "editorCursor.foreground": "#000000",
    "editor.selectionBackground": "#b5cdf3",
    "editor.inactiveSelectionBackground": "#d2dbe9",
    "editorIndentGuide.background1": "#c4ccd0",
    "editorIndentGuide.activeBackground1": "#97a3aa",
    "editorWidget.background": "#ffffff",
    "editorWidget.border": "#d4d4d5",
    "editorSuggestWidget.selectedBackground": "#dfe7f3",
    "scrollbarSlider.background": "#c8c8c8aa",
    "scrollbarSlider.hoverBackground": "#b0b0b0cc",
    "scrollbarSlider.activeBackground": "#a0a0a0",
    "scrollbar.shadow": "#00000000",
    // Brackets stay black, as in the reference editor.
    "editorBracketHighlight.foreground1": "#000000",
    "editorBracketHighlight.foreground2": "#000000",
    "editorBracketHighlight.foreground3": "#000000",
    "editorBracketHighlight.foreground4": "#000000",
    "editorBracketHighlight.foreground5": "#000000",
    "editorBracketHighlight.foreground6": "#000000",
  },
});

monaco.editor.defineTheme(THEME_HIGH_CONTRAST, {
  base: "hc-black",
  inherit: true,
  rules: [],
  colors: {
    "editor.background": "#000000",
    "editorGutter.background": "#000000",
    "editor.lineHighlightBorder": "#ffff00",
    "editorCursor.foreground": "#ffff00",
  },
});

typescriptDefaults.setCompilerOptions({
  target: ScriptTarget.ES2015,
  lib: ["es5", "es2015.core", "es2015.symbol", "es2015.iterable"],
  allowNonTsExtensions: true,
  noEmit: true,
  noImplicitAny: false,
  strict: false,
  noLib: false,
});

typescriptDefaults.setDiagnosticsOptions({
  noSemanticValidation: false,
  noSyntaxValidation: true,
  noSuggestionDiagnostics: true,
  // 7027 unreachable code, 6133/6192 unused declarations, 1375/1378 top-level await.
  diagnosticCodesToIgnore: [7027, 6133, 6192, 1375, 1378],
});

typescriptDefaults.setExtraLibs([{ content: API_DECLARATIONS, filePath: "file:///node_modules/@types/microbit/index.d.ts" }]);
typescriptDefaults.setEagerModelSync(true);

/** The shared model for main.ts, main.py or README.md (created on first use). */
export function getModel(kind: CodeLanguage | "readme"): MonacoModel {
  const uri = monaco.Uri.parse(MODEL_URIS[kind]);
  const existing = monaco.editor.getModel(uri);
  if (existing) return existing;
  const model = monaco.editor.createModel("", MODEL_LANGUAGES[kind], uri);
  // Plain black brackets, as in the reference editor (bracket colouring is a model option).
  model.updateOptions({
    tabSize: 4,
    insertSpaces: true,
    bracketColorizationOptions: { enabled: false, independentColorPoolPerBracketType: false },
  });
  return model;
}

export function setMarkers(model: MonacoModel, markers: { line: number; column?: number; message: string }[]): void {
  const lineCount = model.getLineCount();
  monaco.editor.setModelMarkers(
    model,
    MARKER_OWNER,
    markers.map((m) => {
      const line = Math.min(Math.max(1, Math.floor(m.line) || 1), lineCount);
      const maxColumn = model.getLineMaxColumn(line);
      const firstColumn = model.getLineFirstNonWhitespaceColumn(line) || 1;
      const wanted = m.column && m.column > 0 ? m.column : firstColumn;
      // Underline from the reported column to the end of the line (at least one character).
      const startColumn = wanted < maxColumn ? wanted : Math.max(1, maxColumn - 1);
      return {
        severity: monaco.MarkerSeverity.Error,
        message: m.message,
        startLineNumber: line,
        startColumn,
        endLineNumber: line,
        endColumn: maxColumn,
      };
    }),
  );
}
