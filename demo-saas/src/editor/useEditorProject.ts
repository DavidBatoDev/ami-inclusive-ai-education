/**
 * The editor's copy of the current project: loads it (creating "Untitled" when needed),
 * autosaves every change with a 500 ms debounce and on page hide/unload, and snapshots a
 * version on load and after every 5 minutes of editing.
 */

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import {
  DEFAULT_PROJECT_NAME,
  createProject,
  getCurrentProjectId,
  getProject,
  saveProject,
  saveVersion,
  setCurrentProjectId,
  subscribeProjects,
} from "../store/projects";
import type { EditorProject } from "./types";

const SAVE_DEBOUNCE_MS = 500;
const VERSION_INTERVAL_MS = 5 * 60 * 1000;

/** Opens the current project, or creates "Untitled" and makes it current. Idempotent. */
function loadInitialProject(): EditorProject {
  const id = getCurrentProjectId();
  const existing = id ? getProject(id) : null;
  if (existing) return existing;
  const created = createProject(DEFAULT_PROJECT_NAME);
  setCurrentProjectId(created.id);
  return created;
}

export interface ProjectController {
  /** Snapshot for rendering (not updated for blocks-only changes). */
  project: EditorProject;
  /** Always the latest project, including unsaved changes. */
  ref: RefObject<EditorProject>;
  /** Merges a patch, re-renders when anything but `blocks` changed, and schedules an autosave. */
  update(patch: Partial<EditorProject>): void;
  /** Replaces the project with one that is already saved (e.g. after restoring a version). */
  replace(next: EditorProject): void;
  /** Saves pending changes right away. */
  flush(): void;
  /** Stops all saving (the project is being deleted). */
  suspend(): void;
  /** Called first by every flush so pending editor edits are merged in before saving. */
  setPendingFlusher(fn: (() => void) | null): void;
  /**
   * Called when another tab saves this project: the controller has already taken that copy
   * (instead of overwriting it with this tab's older one); the page reloads its views from it.
   */
  setExternalHandler(fn: ((next: EditorProject) => void) | null): void;
}

export function useEditorProject(): ProjectController {
  const [project, setProject] = useState<EditorProject>(loadInitialProject);
  const ref = useRef<EditorProject>(project);
  const dirty = useRef(false);
  const editedSinceVersion = useRef(false);
  const active = useRef(true);
  const timer = useRef<number | undefined>(undefined);
  const pendingFlusher = useRef<(() => void) | null>(null);
  const externalHandler = useRef<((next: EditorProject) => void) | null>(null);
  /** True while this tab writes, so its own save is not mistaken for another tab's. */
  const saving = useRef(false);

  const clearTimer = () => {
    if (timer.current !== undefined) {
      window.clearTimeout(timer.current);
      timer.current = undefined;
    }
  };

  const save = useCallback(() => {
    clearTimer();
    if (!dirty.current || !active.current) return;
    dirty.current = false;
    const current = ref.current;
    // Never resurrect a project that was deleted (Delete Project, Reset, another tab).
    if (!getProject(current.id)) {
      active.current = false;
      return;
    }
    saving.current = true;
    try {
      const saved = saveProject(current);
      ref.current = { ...ref.current, updatedAt: saved.updatedAt };
    } finally {
      saving.current = false;
    }
  }, []);

  const flush = useCallback(() => {
    if (!active.current) return;
    pendingFlusher.current?.();
    save();
  }, [save]);

  const update = useCallback(
    (patch: Partial<EditorProject>) => {
      if (!active.current) return;
      const next: EditorProject = { ...ref.current, ...patch };
      ref.current = next;
      dirty.current = true;
      editedSinceVersion.current = true;
      if (Object.keys(patch).some((k) => k !== "blocks")) setProject(next);
      clearTimer();
      timer.current = window.setTimeout(save, SAVE_DEBOUNCE_MS);
    },
    [save],
  );

  const replace = useCallback((next: EditorProject) => {
    clearTimer();
    dirty.current = false;
    ref.current = next;
    setProject(next);
  }, []);

  const suspend = useCallback(() => {
    clearTimer();
    dirty.current = false;
    active.current = false;
  }, []);

  const setPendingFlusher = useCallback((fn: (() => void) | null) => {
    pendingFlusher.current = fn;
  }, []);

  const setExternalHandler = useCallback((fn: ((next: EditorProject) => void) | null) => {
    externalHandler.current = fn;
  }, []);

  // Version snapshot on open, then every 5 minutes while the project is being edited.
  useEffect(() => {
    if (active.current && getProject(ref.current.id)) saveVersion(ref.current);
    const interval = window.setInterval(() => {
      if (!editedSinceVersion.current || !active.current) return;
      flush();
      if (!getProject(ref.current.id)) return;
      editedSinceVersion.current = false;
      saveVersion(ref.current);
    }, VERSION_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [flush]);

  // Save when the page is hidden or closed, and when the editor unmounts.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    const onUnload = () => flush();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onUnload);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onUnload);
      window.removeEventListener("beforeunload", onUnload);
      flush();
    };
  }, [flush]);

  useEffect(
    () =>
      subscribeProjects(() => {
        if (!active.current || saving.current) return;
        const stored = getProject(ref.current.id);
        // Stop saving if the project disappears from storage (Reset, or deleted in another tab).
        if (!stored) {
          clearTimer();
          dirty.current = false;
          active.current = false;
          return;
        }
        // The same project open in two tabs: a newer save from the other tab wins and is shown here,
        // instead of this tab silently overwriting it with its older copy on the next autosave.
        if (stored.updatedAt > ref.current.updatedAt && externalHandler.current) {
          clearTimer();
          dirty.current = false;
          const next = { ...ref.current, ...stored } as EditorProject;
          ref.current = next;
          setProject(next);
          externalHandler.current(next);
        }
      }),
    [],
  );

  return { project, ref, update, replace, flush, suspend, setPendingFlusher, setExternalHandler };
}
