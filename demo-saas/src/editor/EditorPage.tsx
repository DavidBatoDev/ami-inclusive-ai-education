/**
 * /editor: the whole editor page for the current project.
 *
 *   #mainmenu          logo · [Blocks | JavaScript ▾] · Home Share Help Settings Sign In
 *   #simulator         board + toolbar (+ Explorer in the code views) | collapse tab
 *   #toolbox           categories (blocks engineer's Toolbox)
 *   #blocksArea        Blockly workspace     / #codeArea  Monaco (JavaScript or Python)
 *   #editorBottomBar   Download ··· · name + Save · GitHub · undo/redo · zoom
 *
 * Source of truth per view: blocks view = the Blockly workspace (code is generated from it);
 * JavaScript view = the TypeScript text; Python view = the Python text (converted to TypeScript
 * for the simulator). `blocksSync` remembers the code that matches the workspace exactly, so going
 * back to Blocks without edits is instant and lossless.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MainMenu } from "../app/MainMenu";
import { AboutDialog, LanguageDialog, ReportAbuseDialog, ResetDialog, ThemeDialog } from "../app/dialogs";
import { navigate } from "../app/router";
import { CATEGORIES, Toolbox, createBlocksEditor, type BlocksEditor } from "../blocks";
import type { EditorMode, ProjectVersion } from "../contracts";
import { pyToTs, tsToBlocks, tsToPy } from "../lang";
import { checkCode } from "../sim";
import { deleteProject, exportProjectFile, projectFileName, restoreVersion } from "../store/projects";
import { getSettings, updateSettings, useSettings } from "../store/settings";
import { getTutorial, type Tutorial } from "../tutorials";
import { cx, toast } from "../ui";
import { BottomBar } from "./BottomBar";
import { CodeEditor, type CodeEditorHandle } from "./CodeEditor";
import { DownloadDialogs, type DownloadStep } from "./dialogs/DownloadDialogs";
import { ExtensionsDialog } from "./dialogs/ExtensionsDialog";
import { HelpDialog, type HelpTopic } from "./dialogs/HelpDialog";
import { ConvertErrorDialog, DeleteProjectDialog, GitHubDialog, ProjectSettingsDialog } from "./dialogs/ProjectDialogs";
import { ShareDialog } from "./dialogs/ShareDialog";
import { VersionHistoryDrawer } from "./dialogs/VersionHistoryDrawer";
import { EditorToggle } from "./EditorToggle";
import { HeaderActions, type SettingsAction } from "./HeaderActions";
import { SimulatorColumn } from "./SimulatorColumn";
import { TutorialPanel } from "./TutorialPanel";
import {
  MAIN_FILE_NAME,
  languageOf,
  textModeOf,
  type CodeDoc,
  type CodeFile,
  type CodeMarker,
  type ConvertError,
  type EditorProject,
  type TextMode,
} from "./types";
import { useEditorProject } from "./useEditorProject";
import "./editor.css";

const EDIT_DEBOUNCE_MS = 400;
const BLOCKS_SYNC_MS = 120;
const DEFAULT_FONT_SIZE = 20;
const MIN_FONT_SIZE = 12;
const MAX_FONT_SIZE = 40;
const FONT_STEP = 2;

type DialogId =
  | "share"
  | "projectSettings"
  | "extensions"
  | "deleteProject"
  | "github"
  | "language"
  | "theme"
  | "reportAbuse"
  | "reset"
  | "about";

/* ------------------------------------------------------------------ */
/* Guarded calls into the language / simulator modules                  */
/* ------------------------------------------------------------------ */

type CheckResult = { ok: true } | { ok: false; line: number; column: number; message: string };
type PyResult = { ok: true; ts: string } | { ok: false; error: string; line: number | null };
type BlocksResult = { ok: true; state: unknown } | { ok: false; error: string };

function errorText(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  return typeof err === "string" && err ? err : "Something went wrong";
}

function trimMessage(message: string): string {
  return message.replace(/[\s.]+$/, "") || "Something went wrong";
}

function attempt<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

function runCheck(ts: string): CheckResult {
  try {
    const r = checkCode(ts);
    return r.ok ? { ok: true } : { ok: false, line: r.line, column: r.column, message: r.message };
  } catch (err) {
    return { ok: false, line: 1, column: 1, message: errorText(err) };
  }
}

function runPyToTs(py: string): PyResult {
  try {
    const r = pyToTs(py);
    return r.ok ? { ok: true, ts: r.ts } : { ok: false, error: r.error, line: r.line ?? null };
  } catch (err) {
    return { ok: false, error: errorText(err), line: null };
  }
}

function runTsToBlocks(ts: string): BlocksResult {
  try {
    const r = tsToBlocks(ts);
    return r.ok ? { ok: true, state: r.state } : { ok: false, error: r.error };
  } catch (err) {
    return { ok: false, error: errorText(err) };
  }
}

function runTsToPy(ts: string): string | null {
  try {
    return tsToPy(ts);
  } catch {
    return null;
  }
}

function loadInto(editor: BlocksEditor, state: unknown | null, converted = false): boolean {
  try {
    editor.load(state, converted ? { layout: true } : undefined);
    return true;
  } catch {
    return false;
  }
}

/** Pulls "line N" / "(N:M)" out of a converter message. */
function splitLocation(message: string): { line: number | null; message: string } {
  const match = /\bline (\d+)/i.exec(message) ?? /\((\d+):\d+\)/.exec(message);
  const text = message
    .replace(/\s*\(\d+:\d+\)\s*$/, "")
    .replace(/^\s*(?:error\s+)?(?:at\s+)?line \d+(?::\d+)?\s*[:,-]?\s*/i, "")
    .trim();
  return { line: match ? Number(match[1]) : null, message: trimMessage(text || message) };
}

function validate(mode: TextMode, text: string): CodeMarker[] {
  if (mode === "js") {
    const r = runCheck(text);
    return r.ok ? [] : [{ line: r.line, column: r.column, message: r.message }];
  }
  const r = runPyToTs(text);
  return r.ok ? [] : [{ line: r.line ?? 1, message: r.error }];
}

function findTutorial(id: string): Tutorial | null {
  return attempt(() => getTutorial(id) ?? null, null);
}

function categoryColor(category: string): string {
  const id = category.trim().toLowerCase();
  return CATEGORIES.find((c) => c.id === id)?.color ?? "#717171";
}

function readmeFor(name: string, mode: TextMode): string {
  return [
    `# ${name}`,
    "",
    "This micro:bit project was made with Codebit.",
    "",
    "## Files",
    "",
    `- ${MAIN_FILE_NAME[mode]}: the program. The simulator runs it as you type.`,
    "- README.md: this description (read only).",
    "",
    "## Open it somewhere else",
    "",
    "Choose Download as File from the ••• menu next to Download, then select Import on the Codebit home page",
    "and pick the file.",
    "",
  ].join("\n");
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function EditorPage() {
  const ctl = useEditorProject();
  const { project, update, flush, replace, suspend, setPendingFlusher, setExternalHandler } = ctl;
  const projectRef = ctl.ref;
  const settings = useSettings();
  const mode = project.mode;
  const textMode = textModeOf(mode, project.textMode ?? "js");
  const collapsed = settings.simCollapsed;

  const blocksHostRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const editorRef = useRef<BlocksEditor | null>(null);
  const codeRef = useRef<CodeEditorHandle>(null);
  const modeRef = useRef<EditorMode>(mode);
  const openFileRef = useRef<CodeFile>("main");
  /** The code (TypeScript, and Python when known) that matches the blocks workspace exactly. */
  const blocksSync = useRef<{ ts: string; py: string | null }>({ ts: "", py: null });
  /** Current text of the code view (updated on every keystroke). */
  const liveText = useRef("");
  const editTimer = useRef<number | undefined>(undefined);
  const blocksTimer = useRef<number | undefined>(undefined);
  const pendingSnippet = useRef<string | null>(null);

  const [editor, setEditor] = useState<BlocksEditor | null>(null);
  const [simCode, setSimCode] = useState(project.code);
  const [doc, setDoc] = useState<CodeDoc>({ language: languageOf(textMode), text: "", version: 0 });
  const [codeMounted, setCodeMounted] = useState(mode !== "blocks");
  const [markers, setMarkers] = useState<CodeMarker[]>([]);
  const [undoState, setUndoState] = useState({ canUndo: false, canRedo: false });
  const [fontSize, setFontSize] = useState(DEFAULT_FONT_SIZE);
  const [openFile, setOpenFileState] = useState<CodeFile>("main");
  const [convertError, setConvertError] = useState<ConvertError | null>(null);
  const [dialog, setDialog] = useState<DialogId | null>(null);
  const [helpTopic, setHelpTopic] = useState<HelpTopic | null>(null);
  const [downloadStep, setDownloadStep] = useState<DownloadStep | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const setOpenFile = useCallback((file: CodeFile) => {
    openFileRef.current = file;
    setOpenFileState(file);
  }, []);

  /* ---------------- undo / redo state ---------------- */

  const refreshUndo = useCallback(() => {
    if (modeRef.current === "blocks") {
      const ed = editorRef.current;
      setUndoState({
        canUndo: ed ? attempt(() => ed.canUndo(), false) : false,
        canRedo: ed ? attempt(() => ed.canRedo(), false) : false,
      });
    } else {
      const code = codeRef.current;
      setUndoState({ canUndo: code?.canUndo() ?? false, canRedo: code?.canRedo() ?? false });
    }
  }, []);

  /* ---------------- code view text ---------------- */

  const pushDoc = useCallback((target: TextMode, text: string) => {
    liveText.current = text;
    setDoc((d) => ({ language: languageOf(target), text, version: d.version + 1 }));
    setCodeMounted(true);
  }, []);

  /** Applies the code view's text to the project (debounced from typing, or flushed). */
  const processCodeEdit = useCallback(() => {
    window.clearTimeout(editTimer.current);
    editTimer.current = undefined;
    const current = modeRef.current;
    const text = liveText.current;
    const p = projectRef.current;
    if (current === "js") {
      const check = runCheck(text);
      setMarkers(check.ok ? [] : [{ line: check.line, column: check.column, message: check.message }]);
      if (text !== p.code) update({ code: text });
      if (check.ok) setSimCode(text);
    } else if (current === "py") {
      const patch: Partial<EditorProject> = {};
      if (text !== p.python) patch.python = text;
      const r = runPyToTs(text);
      if (r.ok) {
        setMarkers([]);
        if (r.ts !== p.code) patch.code = r.ts;
        setSimCode(r.ts);
      } else {
        setMarkers([{ line: r.line ?? 1, message: r.error }]);
      }
      if (Object.keys(patch).length > 0) update(patch);
    }
  }, [projectRef, update]);

  const onCodeChange = useCallback(
    (text: string) => {
      liveText.current = text;
      window.clearTimeout(editTimer.current);
      editTimer.current = window.setTimeout(processCodeEdit, EDIT_DEBOUNCE_MS);
    },
    [processCodeEdit],
  );

  /* ---------------- blocks workspace ---------------- */

  const syncFromBlocks = useCallback(() => {
    window.clearTimeout(blocksTimer.current);
    blocksTimer.current = undefined;
    const ed = editorRef.current;
    if (!ed || modeRef.current !== "blocks") return;
    const patch: Partial<EditorProject> = {};
    const saved = attempt<{ value: unknown } | null>(() => ({ value: ed.save() }), null);
    // Selection and other no-op events must not count as edits (they would bump the project's date).
    if (saved && attempt(() => JSON.stringify(saved.value) !== JSON.stringify(projectRef.current.blocks), true)) {
      patch.blocks = saved.value;
    }
    const ts = attempt<string | null>(() => ed.toTypeScript(), null);
    if (ts !== null && ts !== projectRef.current.code) {
      patch.code = ts;
      setSimCode(ts);
    }
    if (Object.keys(patch).length > 0) update(patch);
  }, [projectRef, update]);

  const onBlocksChange = useCallback(() => {
    if (modeRef.current !== "blocks") return;
    window.clearTimeout(blocksTimer.current);
    blocksTimer.current = window.setTimeout(syncFromBlocks, BLOCKS_SYNC_MS);
  }, [syncFromBlocks]);

  // Every save first merges edits that are still waiting for their debounce.
  useEffect(() => {
    setPendingFlusher(() => {
      if (editTimer.current !== undefined) processCodeEdit();
      if (blocksTimer.current !== undefined) syncFromBlocks();
    });
    return () => setPendingFlusher(null);
  }, [setPendingFlusher, processCodeEdit, syncFromBlocks]);

  /** Loads the project into a fresh workspace and decides which view to open. */
  const initialize = useCallback(
    (ed: BlocksEditor) => {
      const p = projectRef.current;
      let nextMode: EditorMode = p.mode;
      let code = p.code;
      const tutorial = p.tutorial ? findTutorial(p.tutorial.id) : null;
      if (p.blocks === null && !code.trim() && tutorial?.startTs && (p.tutorial?.step ?? 0) === 0) {
        code = tutorial.startTs;
      }

      let loaded = p.blocks !== null && loadInto(ed, p.blocks);
      let converted = false;
      if (!loaded && code.trim()) {
        const r = runTsToBlocks(code);
        if (r.ok) {
          loaded = loadInto(ed, r.state, true);
          converted = loaded;
        }
        if (!loaded && nextMode === "blocks") nextMode = "js";
      }
      if (!loaded) loadInto(ed, null);

      const ts = attempt(() => ed.toTypeScript(), code);
      blocksSync.current = { ts, py: attempt<string | null>(() => ed.toPython(), null) };

      const patch: Partial<EditorProject> = {};
      if (nextMode !== p.mode) patch.mode = nextMode;
      if (nextMode === "blocks") {
        if (ts !== p.code) patch.code = ts;
        if (p.blocks === null || ts !== p.code) patch.blocks = attempt(() => ed.save(), p.blocks);
        code = ts;
      } else {
        if (converted) patch.blocks = attempt(() => ed.save(), p.blocks);
        if (code !== p.code) patch.code = code;
      }
      modeRef.current = nextMode;
      setSimCode(code);

      if (nextMode === "js" || nextMode === "py") {
        const text = nextMode === "py" ? (p.python ?? runTsToPy(code) ?? "") : code;
        if (nextMode === "py" && p.python === undefined) patch.python = text;
        if (p.textMode !== nextMode) patch.textMode = nextMode;
        pushDoc(nextMode, text);
        setMarkers(validate(nextMode, text));
      }
      if (Object.keys(patch).length > 0) update(patch);
      if (nextMode !== p.mode) toast("This project's code can't be shown as blocks, so it opened in JavaScript.");
      refreshUndo();
    },
    [projectRef, pushDoc, refreshUndo, update],
  );

  // Create the Blockly workspace once.
  useEffect(() => {
    const host = blocksHostRef.current;
    if (!host) return;
    const ed = createBlocksEditor(host);
    editorRef.current = ed;
    initialize(ed);
    setEditor(ed);
    const offChange = ed.onChange(onBlocksChange);
    const offUndo = ed.onUndoStackChange(refreshUndo);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => ed.resize());
    if (mainRef.current) observer?.observe(mainRef.current);
    return () => {
      window.clearTimeout(blocksTimer.current);
      blocksTimer.current = undefined;
      observer?.disconnect();
      offChange();
      offUndo();
      editorRef.current = null;
      setEditor(null);
      ed.dispose();
    };
  }, [initialize, onBlocksChange, refreshUndo]);

  /* ---------------- switching views ---------------- */

  const enterCode = useCallback(
    (target: TextMode, ts: string, py: string | null) => {
      const text = target === "py" ? (py ?? runTsToPy(ts) ?? "") : ts;
      modeRef.current = target;
      const patch: Partial<EditorProject> = { mode: target, textMode: target, code: ts };
      if (target === "py") patch.python = text;
      update(patch);
      setSimCode(ts);
      pushDoc(target, text);
      setMarkers(validate(target, text));
      setOpenFile("main");
      editorRef.current?.closeFlyout();
    },
    [pushDoc, setOpenFile, update],
  );

  /** Shows the blocks view; `state` (when given) replaces the workspace first. */
  const enterBlocks = useCallback(
    (state: unknown | null) => {
      const ed = editorRef.current;
      if (!ed) return;
      if (state !== null) loadInto(ed, state, true);
      modeRef.current = "blocks";
      const ts = attempt(() => ed.toTypeScript(), projectRef.current.code);
      blocksSync.current = { ts, py: null };
      update({ mode: "blocks", code: ts, blocks: attempt(() => ed.save(), projectRef.current.blocks) });
      setSimCode(ts);
      setMarkers([]);
      setConvertError(null);
      window.requestAnimationFrame(() => {
        ed.resize();
        refreshUndo();
      });
    },
    [projectRef, refreshUndo, update],
  );

  const switchMode = useCallback(
    (target: EditorMode) => {
      const current = modeRef.current;
      if (target === current) {
        if (target !== "blocks") setOpenFile("main");
        return;
      }
      const ed = editorRef.current;
      if (!ed) return;

      if (current === "blocks") {
        if (blocksTimer.current !== undefined) syncFromBlocks();
        const ts = attempt(() => ed.toTypeScript(), projectRef.current.code);
        const py = target === "py" ? attempt<string | null>(() => ed.toPython(), null) : null;
        blocksSync.current = { ts, py };
        enterCode(target as TextMode, ts, py);
        return;
      }

      // Leaving a code view: use the latest text, even if its debounce hasn't fired yet.
      window.clearTimeout(editTimer.current);
      editTimer.current = undefined;
      const text = liveText.current;
      const fail = (error: ConvertError) => {
        setConvertError(error);
        processCodeEdit();
      };

      if (target === "blocks") {
        const sync = blocksSync.current;
        if (current === "js" ? text === sync.ts : sync.py !== null && text === sync.py) {
          enterBlocks(null);
          return;
        }
        let ts: string;
        if (current === "js") {
          const check = runCheck(text);
          if (!check.ok) {
            fail({ source: "js", target, line: check.line, message: trimMessage(check.message) });
            return;
          }
          ts = text;
        } else {
          const r = runPyToTs(text);
          if (!r.ok) {
            fail({ source: "py", target, line: r.line, message: trimMessage(r.error) });
            return;
          }
          ts = r.ts;
        }
        const blocks = runTsToBlocks(ts);
        if (!blocks.ok) {
          const where = splitLocation(blocks.error);
          fail({ source: current, target, line: where.line, message: where.message });
          return;
        }
        enterBlocks(blocks.state);
        return;
      }

      if (target === "py") {
        const check = runCheck(text);
        if (!check.ok) {
          fail({ source: "js", target, line: check.line, message: trimMessage(check.message) });
          return;
        }
        const py = runTsToPy(text);
        if (py === null) {
          fail({ source: "js", target, line: null, message: "This code uses something that has no Python version" });
          return;
        }
        if (text === blocksSync.current.ts) blocksSync.current = { ts: text, py };
        enterCode("py", text, py);
        return;
      }

      // Python -> JavaScript
      const sync = blocksSync.current;
      let ts: string;
      if (sync.py !== null && text === sync.py) {
        ts = sync.ts;
      } else {
        const r = runPyToTs(text);
        if (!r.ok) {
          fail({ source: "py", target, line: r.line, message: trimMessage(r.error) });
          return;
        }
        ts = r.ts;
      }
      enterCode("js", ts, null);
    },
    [enterBlocks, enterCode, processCodeEdit, projectRef, setOpenFile, syncFromBlocks],
  );

  const stayInCode = useCallback(() => {
    const line = convertError?.line;
    setConvertError(null);
    window.requestAnimationFrame(() => {
      if (line) codeRef.current?.revealLine(line);
      codeRef.current?.focus();
    });
  }, [convertError]);

  /* ---------------- toolbox snippets (code views) ---------------- */

  const insertCode = useCallback(
    (snippet: string) => {
      const current = modeRef.current;
      if (current === "blocks") return;
      // A JavaScript snippet (camelCase calls, function callbacks) is converted when the view is Python.
      const looksLikeTs = /\bfunction\s*\(|\b[a-z]+[A-Z]\w*\(/.test(snippet);
      const code = current === "py" && looksLikeTs ? (runTsToPy(snippet) ?? snippet) : snippet;
      if (openFileRef.current !== "main") {
        pendingSnippet.current = code;
        setOpenFile("main");
        return;
      }
      codeRef.current?.insertSnippet(code);
    },
    [setOpenFile],
  );

  useEffect(() => {
    if (openFile !== "main" || pendingSnippet.current === null) return;
    const code = pendingSnippet.current;
    pendingSnippet.current = null;
    codeRef.current?.insertSnippet(code);
  }, [openFile]);

  /* ---------------- bottom bar actions ---------------- */

  const exportFile = useCallback(() => {
    flush();
    exportProjectFile(projectRef.current);
  }, [flush, projectRef]);

  const saveToComputer = useCallback(() => {
    exportFile();
    toast("Saved to your computer", "success");
  }, [exportFile]);

  const download = useCallback(() => {
    if (getSettings().hideDownloadDialog) {
      exportFile();
      toast(`Downloaded ${projectFileName(projectRef.current.name)}`, "success");
    } else {
      setDownloadStep("connect");
    }
  }, [exportFile, projectRef]);

  const downloadAsFile = useCallback(() => {
    exportFile();
    setDownloadStep("done");
  }, [exportFile]);

  const downloadAgain = useCallback(() => {
    exportFile();
    toast(`Downloaded ${projectFileName(projectRef.current.name)}`, "success");
  }, [exportFile, projectRef]);

  const rename = useCallback((name: string) => update({ name }), [update]);

  const undo = useCallback(() => {
    if (modeRef.current === "blocks") editorRef.current?.undo();
    else codeRef.current?.undo();
    refreshUndo();
  }, [refreshUndo]);

  const redo = useCallback(() => {
    if (modeRef.current === "blocks") editorRef.current?.redo();
    else codeRef.current?.redo();
    refreshUndo();
  }, [refreshUndo]);

  const zoomIn = useCallback(() => {
    if (modeRef.current === "blocks") editorRef.current?.zoomIn();
    else setFontSize((size) => Math.min(MAX_FONT_SIZE, size + FONT_STEP));
  }, []);

  const zoomOut = useCallback(() => {
    if (modeRef.current === "blocks") editorRef.current?.zoomOut();
    else setFontSize((size) => Math.max(MIN_FONT_SIZE, size - FONT_STEP));
  }, []);

  /* ---------------- header actions ---------------- */

  const goHome = useCallback(() => {
    flush();
    navigate("/");
  }, [flush]);

  const openShare = useCallback(() => {
    flush();
    setDialog("share");
  }, [flush]);

  const print = useCallback(() => {
    const body = document.body;
    const done = () => {
      body.classList.remove("printing");
      window.removeEventListener("afterprint", done);
    };
    body.classList.add("printing");
    window.addEventListener("afterprint", done);
    editorRef.current?.resize();
    window.print();
  }, []);

  const onSettings = useCallback(
    (action: SettingsAction) => {
      switch (action) {
        case "connectDevice":
          setDownloadStep("connect");
          break;
        case "print":
          print();
          break;
        case "versionHistory":
          flush();
          setHistoryOpen(true);
          break;
        default:
          setDialog(action);
          break;
      }
    },
    [flush, print],
  );

  const confirmDelete = useCallback(() => {
    const { id, name } = projectRef.current;
    suspend();
    deleteProject(id);
    setDialog(null);
    toast(`'${name}' was deleted`);
    navigate("/");
  }, [projectRef, suspend]);

  const restore = useCallback(
    (version: ProjectVersion) => {
      flush();
      const restored = restoreVersion(version.id) as EditorProject | null;
      if (!restored) {
        toast("That version is no longer available.", "warning");
        return;
      }
      replace(restored);
      const ed = editorRef.current;
      let code = restored.code;
      if (ed) {
        let loaded = restored.blocks !== null && loadInto(ed, restored.blocks);
        const fromBlocks = loaded ? attempt<string | null>(() => ed.toTypeScript(), null) : null;
        if ((!loaded || fromBlocks !== code) && code.trim()) {
          const r = runTsToBlocks(code);
          if (r.ok) loaded = loadInto(ed, r.state, true);
        }
        if (!loaded) loadInto(ed, null);
        blocksSync.current = { ts: attempt(() => ed.toTypeScript(), code), py: null };
      }
      const current = modeRef.current;
      if (current === "blocks") {
        code = blocksSync.current.ts;
        if (code !== restored.code) update({ code, blocks: ed ? attempt(() => ed.save(), restored.blocks) : restored.blocks });
        setSimCode(code);
      } else {
        const text = current === "py" ? (runTsToPy(code) ?? "") : code;
        if (current === "py") update({ python: text });
        pushDoc(current, text);
        setMarkers(validate(current, text));
        setSimCode(code);
      }
      setHistoryOpen(false);
      refreshUndo();
      toast("Version restored", "success");
    },
    [flush, pushDoc, refreshUndo, replace, update],
  );

  // Another tab saved this project: show its copy. Nothing here is marked as edited, so the two
  // tabs never take turns overwriting each other.
  useEffect(() => {
    setExternalHandler((next) => {
      window.clearTimeout(blocksTimer.current);
      blocksTimer.current = undefined;
      window.clearTimeout(editTimer.current);
      editTimer.current = undefined;
      const ed = editorRef.current;
      let code = next.code;
      if (ed) {
        let loaded = next.blocks !== null && loadInto(ed, next.blocks);
        if (!loaded && code.trim()) {
          const r = runTsToBlocks(code);
          if (r.ok) loaded = loadInto(ed, r.state, true);
        }
        if (!loaded) loadInto(ed, null);
        const ts = attempt(() => ed.toTypeScript(), code);
        blocksSync.current = { ts, py: null };
        if (modeRef.current === "blocks") {
          code = ts;
          // The workspace's own serialisation, so its change events don't count as an edit.
          replace({ ...next, code: ts, blocks: attempt(() => ed.save(), next.blocks) });
        }
      }
      const current = modeRef.current;
      if (current !== "blocks") {
        const text = current === "py" ? (next.python ?? runTsToPy(code) ?? "") : code;
        pushDoc(current, text);
        setMarkers(validate(current, text));
      }
      setSimCode(code);
      refreshUndo();
    });
    return () => setExternalHandler(null);
  }, [setExternalHandler, pushDoc, refreshUndo, replace]);

  /* ---------------- tutorial ---------------- */

  const tutorialState = project.tutorial ?? null;
  const tutorialId = tutorialState?.id ?? null;
  const tutorial = useMemo(() => (tutorialId ? findTutorial(tutorialId) : null), [tutorialId]);

  const setTutorialStep = useCallback(
    (step: number) => {
      const t = projectRef.current.tutorial;
      if (t) update({ tutorial: { id: t.id, step } });
    },
    [projectRef, update],
  );

  const finishTutorial = useCallback(() => {
    update({ tutorial: null });
    toast("Great job!", "success");
  }, [update]);

  const exitTutorial = useCallback(() => update({ tutorial: null }), [update]);

  /* ---------------- keyboard ---------------- */

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveToComputer();
        return;
      }
      if (e.key === "Escape" && !e.defaultPrevented && !document.body.classList.contains("mc-modal-open")) {
        editorRef.current?.closeFlyout();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [saveToComputer]);

  /* ---------------- render ---------------- */

  const inCode = mode !== "blocks";
  const readme = useMemo(() => readmeFor(project.name, textMode), [project.name, textMode]);
  const closeDialog = useCallback(() => setDialog(null), []);
  const getLatestProject = useCallback(() => projectRef.current, [projectRef]);

  return (
    <div className="ed-page">
      <MainMenu
        center={<EditorToggle mode={mode} textMode={textMode} onSelect={switchMode} />}
        right={<HeaderActions onHome={goHome} onShare={openShare} onHelp={setHelpTopic} onSettings={onSettings} />}
      />

      <div className="ed-body">
        <SimulatorColumn
          code={simCode}
          projectName={project.name}
          collapsed={collapsed}
          onToggleCollapsed={() => updateSettings({ simCollapsed: !getSettings().simCollapsed })}
          explorerMode={inCode ? textMode : null}
          openFile={openFile}
          onOpenFile={setOpenFile}
        />

        <div className="ed-right">
          {tutorial && tutorialState && (
            <TutorialPanel
              tutorial={tutorial}
              step={tutorialState.step}
              mode={mode}
              colorFor={categoryColor}
              onStep={setTutorialStep}
              onDone={finishTutorial}
              onExit={exitTutorial}
            />
          )}
          <div className="ed-work">
            <Toolbox mode={mode} editor={editor} onOpenExtensions={() => setDialog("extensions")} onInsertCode={insertCode} />
            <main ref={mainRef} className="ed-main" aria-label="Workspace">
              <div
                id="blocksArea"
                ref={blocksHostRef}
                className={cx("ed-blocks", "cb-blocks-host", inCode && "ed-blocks--hidden")}
                aria-hidden={inCode || undefined}
                inert={inCode}
              />
              {codeMounted && (
                <div id="codeArea" className="ed-codearea" hidden={!inCode}>
                  <CodeEditor
                    ref={codeRef}
                    doc={doc}
                    file={openFile}
                    readme={readme}
                    fontSize={fontSize}
                    markers={markers}
                    highContrast={settings.theme === "high-contrast"}
                    visible={inCode}
                    onChange={onCodeChange}
                    onUndoStackChange={refreshUndo}
                    onSave={saveToComputer}
                  />
                </div>
              )}
            </main>
          </div>
        </div>
      </div>

      <BottomBar
        compact={collapsed}
        projectName={project.name}
        onRename={rename}
        onDownload={download}
        onConnectDevice={() => setDownloadStep("connect")}
        onDownloadFile={downloadAsFile}
        onDownloadHelp={() => setHelpTopic("download")}
        onSave={saveToComputer}
        onGitHub={() => setDialog("github")}
        canUndo={undoState.canUndo}
        canRedo={undoState.canRedo}
        onUndo={undo}
        onRedo={redo}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
      />

      <ConvertErrorDialog error={convertError} onStay={stayInCode} onDiscard={() => enterBlocks(null)} />
      <DownloadDialogs
        step={downloadStep}
        fileName={projectFileName(project.name)}
        hideDialog={settings.hideDownloadDialog}
        onStep={setDownloadStep}
        onDownloadFile={downloadAsFile}
        onDownloadAgain={downloadAgain}
        onHelp={() => setHelpTopic("download")}
      />
      <ShareDialog open={dialog === "share"} onClose={closeDialog} getProject={getLatestProject} onRename={rename} />
      <ProjectSettingsDialog open={dialog === "projectSettings"} name={project.name} onClose={closeDialog} onSave={rename} />
      <ExtensionsDialog
        open={dialog === "extensions"}
        onClose={closeDialog}
        added={project.extensions ?? []}
        onChange={(extensions) => update({ extensions })}
      />
      <DeleteProjectDialog open={dialog === "deleteProject"} name={project.name} onClose={closeDialog} onConfirm={confirmDelete} />
      <GitHubDialog open={dialog === "github"} onClose={closeDialog} onDownloadFile={downloadAsFile} />
      <LanguageDialog open={dialog === "language"} onClose={closeDialog} />
      <ThemeDialog open={dialog === "theme"} onClose={closeDialog} />
      <ReportAbuseDialog open={dialog === "reportAbuse"} onClose={closeDialog} />
      <ResetDialog open={dialog === "reset"} onClose={closeDialog} />
      <AboutDialog open={dialog === "about"} onClose={closeDialog} />
      <VersionHistoryDrawer
        open={historyOpen}
        projectId={project.id}
        onClose={() => setHistoryOpen(false)}
        onRestore={restore}
      />
      <HelpDialog topic={helpTopic} onClose={() => setHelpTopic(null)} />
    </div>
  );
}
