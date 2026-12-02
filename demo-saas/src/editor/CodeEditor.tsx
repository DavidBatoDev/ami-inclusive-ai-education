/**
 * The JavaScript / Python view (#codeArea content): a Monaco editor loaded on demand.
 * Content is pushed in through `doc` (bump `doc.version` to replace the text); every user edit
 * is reported through `onChange`. Imperative actions (toolbox snippets, undo/redo) go through the ref.
 */

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { ModalButton, Spinner } from "../ui";
import type { CodeDoc, CodeFile, CodeMarker } from "./types";

type MonacoModule = typeof import("./monaco");
type MonacoEditor = import("./monaco").MonacoEditor;

export interface CodeEditorHandle {
  /** Inserts a toolbox snippet on a new line at the cursor, indented like the surrounding code. */
  insertSnippet(code: string): void;
  undo(): void;
  redo(): void;
  canUndo(): boolean;
  canRedo(): boolean;
  /** Scrolls to a line and puts the cursor at its start. */
  revealLine(line: number): void;
  focus(): void;
}

export interface CodeEditorProps {
  doc: CodeDoc;
  file: CodeFile;
  /** README.md text (shown read-only when `file` is "readme"). */
  readme: string;
  fontSize: number;
  markers: CodeMarker[];
  highContrast: boolean;
  /** False while the blocks view is shown (the editor stays mounted to keep its undo history). */
  visible: boolean;
  onChange(text: string): void;
  onUndoStackChange(): void;
  onSave(): void;
  ref?: Ref<CodeEditorHandle>;
}

interface Loaded {
  m: MonacoModule;
  editor: MonacoEditor;
}

const INDENT = "    ";

function indentOf(line: string): string {
  return /^[ \t]*/.exec(line)?.[0] ?? "";
}

function lineHeightFor(fontSize: number): number {
  return Math.round(fontSize * 1.3);
}

function ariaLabelFor(doc: CodeDoc, file: CodeFile): string {
  if (file === "readme") return "README.md, read only";
  return doc.language === "python" ? "Python code editor, main.py" : "JavaScript code editor, main.ts";
}

/** Inserts `code` as whole lines after (or into) the cursor line. */
function insertLines(editor: MonacoEditor, code: string, atCursor: boolean): void {
  const model = editor.getModel();
  if (!model) return;
  const lines = code.replace(/\r\n?/g, "\n").replace(/\s+$/, "").split("\n");
  if (lines.length === 1 && lines[0].trim() === "") return;
  const opensBlock = model.getLanguageId() === "python" ? /:\s*(#.*)?$/ : /[{([]\s*$/;
  const lineCount = model.getLineCount();
  const lineNumber = atCursor ? (editor.getPosition()?.lineNumber ?? lineCount) : lineCount;
  const current = model.getLineContent(lineNumber);
  const indentLines = (indent: string) => lines.map((l) => (l ? indent + l : l)).join("\n");

  let range: { startLineNumber: number; startColumn: number; endLineNumber: number; endColumn: number };
  let text: string;
  let firstLine: number;
  if (current.trim() === "") {
    // Fill the blank line, indented like the code above it.
    let indent = current;
    if (!indent) {
      for (let n = lineNumber - 1; n >= 1; n--) {
        const prev = model.getLineContent(n);
        if (prev.trim()) {
          indent = indentOf(prev) + (opensBlock.test(prev) ? INDENT : "");
          break;
        }
      }
    }
    range = { startLineNumber: lineNumber, startColumn: 1, endLineNumber: lineNumber, endColumn: current.length + 1 };
    text = indentLines(indent);
    firstLine = lineNumber;
  } else {
    const indent = indentOf(current) + (opensBlock.test(current) ? INDENT : "");
    const endColumn = model.getLineMaxColumn(lineNumber);
    range = { startLineNumber: lineNumber, startColumn: endColumn, endLineNumber: lineNumber, endColumn };
    text = "\n" + indentLines(indent);
    firstLine = lineNumber + 1;
  }

  editor.pushUndoStop();
  editor.executeEdits("codebit-toolbox", [{ range, text, forceMoveMarkers: true }]);
  editor.pushUndoStop();
  const lastLine = Math.min(firstLine + lines.length - 1, model.getLineCount());
  editor.setPosition({ lineNumber: lastLine, column: model.getLineMaxColumn(lastLine) });
  editor.revealLineInCenterIfOutsideViewport(lastLine);
  editor.focus();
}

export function CodeEditor({
  doc,
  file,
  readme,
  fontSize,
  markers,
  highContrast,
  visible,
  onChange,
  onUndoStackChange,
  onSave,
  ref,
}: CodeEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const appliedVersion = useRef(-1);
  const suppressChange = useRef(false);
  const hasFocused = useRef(false);
  const callbacks = useRef({ onChange, onUndoStackChange, onSave });
  const initial = useRef({ doc, file, fontSize, highContrast });

  useEffect(() => {
    callbacks.current = { onChange, onUndoStackChange, onSave };
  }, [onChange, onUndoStackChange, onSave]);

  // Load Monaco and create the editor once.
  useEffect(() => {
    let disposed = false;
    let editor: MonacoEditor | null = null;
    const subscriptions: { dispose(): void }[] = [];
    import("./monaco")
      .then((m) => {
        const host = hostRef.current;
        if (disposed || !host) return;
        const start = initial.current;
        const created = m.monaco.editor.create(host, {
          model: m.getModel(start.doc.language),
          theme: start.highContrast ? m.THEME_HIGH_CONTRAST : m.THEME_LIGHT,
          fontFamily: m.CODE_FONT_FAMILY,
          fontSize: start.fontSize,
          lineHeight: lineHeightFor(start.fontSize),
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          automaticLayout: true,
          renderLineHighlight: "all",
          tabSize: 4,
          insertSpaces: true,
          detectIndentation: false,
          fixedOverflowWidgets: true,
          overviewRulerLanes: 0,
          overviewRulerBorder: false,
          hideCursorInOverviewRuler: true,
          showFoldingControls: "mouseover",
          stickyScroll: { enabled: false },
          lineNumbersMinChars: 5,
          lineDecorationsWidth: 20,
          // The reference editor shows plain black brackets.
          bracketPairColorization: { enabled: false },
          guides: { bracketPairs: false, indentation: true },
          scrollbar: { verticalScrollbarSize: 12, horizontalScrollbarSize: 12, useShadows: false },
          ariaLabel: ariaLabelFor(start.doc, start.file),
          accessibilitySupport: "auto",
          "semanticHighlighting.enabled": false,
        });
        editor = created;
        subscriptions.push(
          created.onDidChangeModelContent(() => {
            const model = created.getModel();
            if (!model || suppressChange.current || model.getLanguageId() === "markdown") return;
            callbacks.current.onChange(model.getValue());
            callbacks.current.onUndoStackChange();
          }),
          created.onDidFocusEditorText(() => {
            hasFocused.current = true;
          }),
        );
        created.addCommand(m.monaco.KeyMod.CtrlCmd | m.monaco.KeyCode.KeyS, () => callbacks.current.onSave());
        setLoaded({ m, editor: created });
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });
    return () => {
      disposed = true;
      for (const s of subscriptions) s.dispose();
      editor?.dispose();
      setLoaded(null);
    };
  }, []);

  // Push new content when the document version changes; show main or README.
  useEffect(() => {
    if (!loaded) return;
    const { m, editor } = loaded;
    const model = m.getModel(doc.language);
    if (appliedVersion.current !== doc.version) {
      appliedVersion.current = doc.version;
      if (model.getValue() !== doc.text) {
        suppressChange.current = true;
        try {
          model.setValue(doc.text);
        } finally {
          suppressChange.current = false;
        }
      }
    }
    const target = file === "readme" ? m.getModel("readme") : model;
    if (editor.getModel() !== target) editor.setModel(target);
    editor.updateOptions({ readOnly: file === "readme", ariaLabel: ariaLabelFor(doc, file) });
    callbacks.current.onUndoStackChange();
    // doc.text is deliberately read only when doc.version changes, so typing never resets the editor.
  }, [loaded, doc.version, doc.language, file]);

  useEffect(() => {
    if (!loaded) return;
    const model = loaded.m.getModel("readme");
    if (model.getValue() !== readme) model.setValue(readme);
  }, [loaded, readme]);

  useEffect(() => {
    if (!loaded) return;
    const { m } = loaded;
    const other = doc.language === "python" ? "typescript" : "python";
    m.setMarkers(m.getModel(other), []);
    m.setMarkers(m.getModel(doc.language), markers);
  }, [loaded, markers, doc.language, doc.version]);

  useEffect(() => {
    loaded?.editor.updateOptions({ fontSize, lineHeight: lineHeightFor(fontSize) });
  }, [loaded, fontSize]);

  useEffect(() => {
    if (loaded) loaded.m.monaco.editor.setTheme(highContrast ? loaded.m.THEME_HIGH_CONTRAST : loaded.m.THEME_LIGHT);
  }, [loaded, highContrast]);

  useEffect(() => {
    if (loaded && visible) loaded.editor.layout();
  }, [loaded, visible]);

  useImperativeHandle(
    ref,
    (): CodeEditorHandle => {
      const editable = () => {
        const model = loaded?.editor.getModel();
        return model && model.getLanguageId() !== "markdown" ? model : null;
      };
      return {
        insertSnippet(code) {
          if (loaded && editable()) insertLines(loaded.editor, code, hasFocused.current);
        },
        undo() {
          if (loaded && editable()) loaded.editor.trigger("codebit", "undo", null);
        },
        redo() {
          if (loaded && editable()) loaded.editor.trigger("codebit", "redo", null);
        },
        canUndo: () => editable()?.canUndo() ?? false,
        canRedo: () => editable()?.canRedo() ?? false,
        revealLine(line) {
          if (!loaded) return;
          const model = loaded.editor.getModel();
          if (!model) return;
          const lineNumber = Math.min(Math.max(1, line), model.getLineCount());
          loaded.editor.revealLineInCenter(lineNumber);
          loaded.editor.setPosition({ lineNumber, column: model.getLineFirstNonWhitespaceColumn(lineNumber) || 1 });
        },
        focus() {
          loaded?.editor.focus();
        },
      };
    },
    [loaded],
  );

  return (
    <div className="ed-code">
      <div ref={hostRef} className="ed-code__host" />
      {!loaded && !failed && (
        <div className="ed-code__status">
          <Spinner label="Loading the code editor" />
        </div>
      )}
      {failed && (
        <div className="ed-code__status" role="alert">
          <p className="ed-code__error">The code editor could not be loaded. Check your connection, then reload the page.</p>
          <ModalButton variant="blue" icon="refresh" onClick={() => window.location.reload()}>
            Reload
          </ModalButton>
        </div>
      )}
    </div>
  );
}
