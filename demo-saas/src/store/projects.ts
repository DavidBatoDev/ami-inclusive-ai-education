/**
 * Project persistence (localStorage, keys `mb.*`).
 *
 * - `mb.projects`          Project[] (any order on disk; exposed sorted by updatedAt desc)
 * - `mb.versions`          ProjectVersion[] (Settings > Version History), at most 30 per project
 * - `mb.currentProjectId`  plain string id of the project the editor opens
 *
 * Tolerates corrupt JSON and unknown fields (unknown fields are preserved so new optional
 * Project fields survive a round trip). Other tabs' changes are picked up via "storage" events.
 */

import { useSyncExternalStore } from "react";
import type { EditorMode, Project, ProjectVersion } from "../contracts";
import { toast } from "../ui/toast";
import { clearPrefix, onStorageChange, readJSON, readRaw, removeRaw, writeJSON, writeRaw } from "./storage";

export const PROJECTS_KEY = "mb.projects";
export const VERSIONS_KEY = "mb.versions";
export const CURRENT_PROJECT_KEY = "mb.currentProjectId";
export const MAX_VERSIONS_PER_PROJECT = 30;
export const DEFAULT_PROJECT_NAME = "Untitled";

const PROJECT_FILE_FORMAT = "codebit-project";
const PROJECT_FILE_VERSION = 1;
const MODES: readonly EditorMode[] = ["blocks", "js", "py"];

const listeners = new Set<() => void>();
let projectsCache: Project[] | null = null;
let versionsCache: ProjectVersion[] | null = null;
let lastStorageWarning = 0;

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isMode(v: unknown): v is EditorMode {
  return typeof v === "string" && (MODES as readonly string[]).includes(v);
}

function finiteOr(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function cleanName(name: unknown): string {
  if (typeof name !== "string") return DEFAULT_PROJECT_NAME;
  const trimmed = name.replace(/\s+/g, " ").trim();
  return trimmed || DEFAULT_PROJECT_NAME;
}

function cloneJSON<T>(value: T): T {
  if (value === null || value === undefined || typeof value !== "object") return value;
  return JSON.parse(JSON.stringify(value)) as T;
}

function randomId(prefix: string): string {
  const bytes = new Uint8Array(10);
  try {
    crypto.getRandomValues(bytes);
  } catch {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let out = "";
  for (const b of bytes) out += (b % 36).toString(36);
  return prefix + out;
}

function emit(): void {
  for (const cb of [...listeners]) cb();
}

function warnStorageFull(): void {
  const now = Date.now();
  if (now - lastStorageWarning < 30_000) return;
  lastStorageWarning = now;
  toast("This browser's storage is full. Download your projects as files to keep them safe.", "warning");
}

function isTutorial(v: unknown): v is { id: string; step: number } {
  return isRecord(v) && typeof v.id === "string" && typeof v.step === "number" && Number.isFinite(v.step);
}

function normalizeProject(raw: unknown): Project | null {
  if (!isRecord(raw) || typeof raw.id !== "string" || !raw.id) return null;
  const now = Date.now();
  const out: Record<string, unknown> = { ...raw };
  const createdAt = finiteOr(raw.createdAt, now);
  out.name = cleanName(raw.name);
  out.createdAt = createdAt;
  out.updatedAt = finiteOr(raw.updatedAt, createdAt);
  out.mode = isMode(raw.mode) ? raw.mode : "blocks";
  out.blocks = raw.blocks === undefined ? null : raw.blocks;
  out.code = typeof raw.code === "string" ? raw.code : "";
  if (typeof raw.python !== "string") delete out.python;
  if ("tutorial" in raw && raw.tutorial !== null && !isTutorial(raw.tutorial)) delete out.tutorial;
  return out as unknown as Project;
}

function normalizeVersion(raw: unknown): ProjectVersion | null {
  if (!isRecord(raw) || typeof raw.id !== "string" || typeof raw.projectId !== "string") return null;
  return {
    id: raw.id,
    projectId: raw.projectId,
    savedAt: finiteOr(raw.savedAt, 0),
    name: cleanName(raw.name),
    blocks: raw.blocks === undefined ? null : raw.blocks,
    code: typeof raw.code === "string" ? raw.code : "",
  };
}

function sortProjects(list: Project[]): Project[] {
  return list.slice().sort((a, b) => b.updatedAt - a.updatedAt);
}

/** A timestamp later than every project's updatedAt, so the touched project always sorts first. */
function nextUpdatedAt(list: Project[]): number {
  const newest = list.reduce((max, p) => Math.max(max, p.updatedAt), 0);
  return Math.max(Date.now(), newest + 1);
}

function sortVersions(list: ProjectVersion[]): ProjectVersion[] {
  return list.slice().sort((a, b) => b.savedAt - a.savedAt);
}

/* ------------------------------------------------------------------ */
/* load / commit                                                       */
/* ------------------------------------------------------------------ */

function loadProjects(): Project[] {
  if (projectsCache) return projectsCache;
  const raw = readJSON(PROJECTS_KEY);
  const seen = new Set<string>();
  const list: Project[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      const p = normalizeProject(item);
      if (p && !seen.has(p.id)) {
        seen.add(p.id);
        list.push(p);
      }
    }
  }
  projectsCache = sortProjects(list);
  return projectsCache;
}

function loadVersions(): ProjectVersion[] {
  if (versionsCache) return versionsCache;
  const raw = readJSON(VERSIONS_KEY);
  const list: ProjectVersion[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      const v = normalizeVersion(item);
      if (v) list.push(v);
    }
  }
  versionsCache = sortVersions(list);
  return versionsCache;
}

function persistProjects(list: Project[]): void {
  projectsCache = sortProjects(list);
  if (!writeJSON(PROJECTS_KEY, projectsCache)) warnStorageFull();
}

function persistVersions(list: ProjectVersion[]): void {
  let next = sortVersions(list);
  if (!writeJSON(VERSIONS_KEY, next)) {
    // Out of space: keep fewer snapshots per project and try again before giving up.
    const perProject = new Map<string, number>();
    next = next.filter((v) => {
      const n = (perProject.get(v.projectId) ?? 0) + 1;
      perProject.set(v.projectId, n);
      return n <= 5;
    });
    if (!writeJSON(VERSIONS_KEY, next)) warnStorageFull();
  }
  versionsCache = next;
}

/* ------------------------------------------------------------------ */
/* projects                                                            */
/* ------------------------------------------------------------------ */

/** All projects, most recently updated first. */
export function listProjects(): Project[] {
  return loadProjects().slice();
}

export function getProject(id: string): Project | null {
  const p = loadProjects().find((x) => x.id === id);
  return p ? { ...p } : null;
}

/** Creates and persists a new project. Defaults: mode "blocks", blocks null (default workspace), code "". */
export function createProject(name: string, init: Partial<Project> = {}): Project {
  const list = loadProjects();
  const ids = new Set(list.map((p) => p.id));
  let id = randomId("p_");
  while (ids.has(id)) id = randomId("p_");
  const now = Date.now();
  const rest: Partial<Project> = { ...init };
  delete rest.id;
  delete rest.createdAt;
  delete rest.updatedAt;
  const project: Project = {
    mode: "blocks",
    code: "",
    ...rest,
    blocks: cloneJSON(rest.blocks ?? null),
    id,
    name: cleanName(name),
    createdAt: now,
    updatedAt: nextUpdatedAt(list),
  };
  if (!isMode(project.mode)) project.mode = "blocks";
  if (typeof project.code !== "string") project.code = "";
  if (project.python === undefined || typeof project.python !== "string") delete project.python;
  persistProjects([...list, project]);
  emit();
  return { ...project };
}

/** Inserts or updates a project and bumps its updatedAt. Returns the stored copy. */
export function saveProject(p: Project): Project {
  const list = loadProjects();
  const previous = list.find((x) => x.id === p.id);
  const saved: Project = {
    ...p,
    name: cleanName(p.name),
    createdAt: finiteOr(p.createdAt, previous?.createdAt ?? Date.now()),
    updatedAt: nextUpdatedAt(list),
    mode: isMode(p.mode) ? p.mode : "blocks",
    blocks: p.blocks === undefined ? null : p.blocks,
    code: typeof p.code === "string" ? p.code : "",
  };
  if (saved.python === undefined) delete saved.python;
  persistProjects(previous ? list.map((x) => (x.id === p.id ? saved : x)) : [...list, saved]);
  emit();
  return { ...saved };
}

/** Deletes a project, its version history, and clears it as the current project. */
export function deleteProject(id: string): void {
  const list = loadProjects();
  const versions = loadVersions();
  const hadProject = list.some((p) => p.id === id);
  const hadVersions = versions.some((v) => v.projectId === id);
  if (hadProject) persistProjects(list.filter((p) => p.id !== id));
  if (hadVersions) persistVersions(versions.filter((v) => v.projectId !== id));
  const current = readCurrentId();
  if (current === id) removeRaw(CURRENT_PROJECT_KEY);
  if (hadProject || hadVersions || current === id) emit();
}

/** Copies a project's content into a new project named "<name> (copy)". Throws if the id is unknown. */
export function duplicateProject(id: string): Project {
  const source = getProject(id);
  if (!source) throw new Error("That project no longer exists.");
  const init: Partial<Project> = {
    mode: source.mode,
    blocks: cloneJSON(source.blocks),
    code: source.code,
  };
  if (typeof source.python === "string") init.python = source.python;
  return createProject(`${source.name} (copy)`, init);
}

/* ------------------------------------------------------------------ */
/* current project                                                     */
/* ------------------------------------------------------------------ */

function readCurrentId(): string | null {
  const raw = readRaw(CURRENT_PROJECT_KEY);
  if (!raw) return null;
  if (raw.startsWith('"')) {
    try {
      const parsed: unknown = JSON.parse(raw);
      return typeof parsed === "string" && parsed ? parsed : null;
    } catch {
      return null;
    }
  }
  return raw;
}

/** Id of the project the editor should open, or null when unset or the project no longer exists. */
export function getCurrentProjectId(): string | null {
  const id = readCurrentId();
  if (!id) return null;
  return loadProjects().some((p) => p.id === id) ? id : null;
}

export function setCurrentProjectId(id: string): void {
  if (readCurrentId() === id) return;
  if (!writeRaw(CURRENT_PROJECT_KEY, id)) warnStorageFull();
  emit();
}

/* ------------------------------------------------------------------ */
/* versions                                                            */
/* ------------------------------------------------------------------ */

/** Snapshots of a project, newest first. */
export function listVersions(projectId: string): ProjectVersion[] {
  return loadVersions()
    .filter((v) => v.projectId === projectId)
    .map((v) => ({ ...v }));
}

/** Stores a snapshot of the project (skipped when identical to the latest one). Keeps the newest 30. */
export function saveVersion(p: Project): void {
  const all = loadVersions();
  const mine = all.filter((v) => v.projectId === p.id);
  const blocksJson = JSON.stringify(p.blocks ?? null);
  const latest = mine[0];
  if (
    latest &&
    latest.code === p.code &&
    latest.name === cleanName(p.name) &&
    JSON.stringify(latest.blocks ?? null) === blocksJson
  ) {
    return;
  }
  const version: ProjectVersion = {
    id: randomId("v_"),
    projectId: p.id,
    savedAt: Math.max(Date.now(), (latest?.savedAt ?? 0) + 1),
    name: cleanName(p.name),
    blocks: JSON.parse(blocksJson) as unknown,
    code: typeof p.code === "string" ? p.code : "",
  };
  const keep = new Set([version, ...mine].slice(0, MAX_VERSIONS_PER_PROJECT).map((v) => v.id));
  persistVersions([version, ...all.filter((v) => v.projectId !== p.id || keep.has(v.id))]);
  emit();
}

/**
 * Restores a snapshot into its project (the current state is snapshotted first so the restore can be undone).
 * Keeps the project's current name and mode. Returns the updated project, or null if the version or project is gone.
 */
export function restoreVersion(versionId: string): Project | null {
  const version = loadVersions().find((v) => v.id === versionId);
  if (!version) return null;
  const project = getProject(version.projectId);
  if (!project) return null;
  saveVersion(project);
  const restored: Project = {
    ...project,
    blocks: cloneJSON(version.blocks ?? null),
    code: version.code,
  };
  delete restored.python;
  return saveProject(restored);
}

/* ------------------------------------------------------------------ */
/* files                                                               */
/* ------------------------------------------------------------------ */

export interface ProjectFile {
  format: typeof PROJECT_FILE_FORMAT;
  version: typeof PROJECT_FILE_VERSION;
  name: string;
  blocks: unknown | null;
  code: string;
  python: string | null;
  mode: EditorMode;
}

/** "microbit-<Name>.json" with characters that are invalid in file names replaced. */
export function projectFileName(name: string): string {
  const safe = cleanName(name)
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "");
  return `microbit-${safe || DEFAULT_PROJECT_NAME}.json`;
}

/** Downloads the project as "microbit-<Name>.json". */
export function exportProjectFile(p: Project): void {
  const file: ProjectFile = {
    format: PROJECT_FILE_FORMAT,
    version: PROJECT_FILE_VERSION,
    name: cleanName(p.name),
    blocks: p.blocks ?? null,
    code: p.code,
    python: typeof p.python === "string" ? p.python : null,
    mode: isMode(p.mode) ? p.mode : "blocks",
  };
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = projectFileName(p.name);
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Validates the text of a project file written by exportProjectFile.
 * Returns { name, blocks, code, mode, python? }; throws an Error with a user-facing message when invalid.
 */
export function parseProjectFile(text: string): Partial<Project> {
  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^﻿/, ""));
  } catch {
    throw new Error("This file is not a Codebit project file.");
  }
  if (!isRecord(data) || data.format !== PROJECT_FILE_FORMAT) {
    throw new Error("This file is not a Codebit project file.");
  }
  if (typeof data.version !== "number" || !Number.isInteger(data.version) || data.version < 1) {
    throw new Error("This project file is damaged.");
  }
  if (data.version > PROJECT_FILE_VERSION) {
    throw new Error("This project file was made with a newer version of Codebit.");
  }
  if (typeof data.code !== "string") throw new Error("This project file is damaged: its code is missing.");
  if (data.blocks !== undefined && data.blocks !== null && !isRecord(data.blocks)) {
    throw new Error("This project file is damaged: its blocks could not be read.");
  }
  if (data.python !== undefined && data.python !== null && typeof data.python !== "string") {
    throw new Error("This project file is damaged: its Python code could not be read.");
  }
  if (data.mode !== undefined && !isMode(data.mode)) {
    throw new Error("This project file is damaged: its editor mode is unknown.");
  }
  const result: Partial<Project> = {
    name: cleanName(data.name),
    blocks: data.blocks ?? null,
    code: data.code,
    mode: isMode(data.mode) ? data.mode : "blocks",
  };
  if (typeof data.python === "string" && data.python) result.python = data.python;
  return result;
}

/* ------------------------------------------------------------------ */
/* subscriptions                                                       */
/* ------------------------------------------------------------------ */

export function subscribeProjects(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function projectsSnapshot(): Project[] {
  return loadProjects();
}

/** React hook: all projects, most recently updated first. Re-renders on any change (also from other tabs). */
export function useProjects(): Project[] {
  return useSyncExternalStore(subscribeProjects, projectsSnapshot, projectsSnapshot);
}

/** Deletes every `mb.*` key: projects, versions, settings and the current project id. */
export function resetAll(): void {
  projectsCache = null;
  versionsCache = null;
  clearPrefix("mb.");
}

onStorageChange((key) => {
  if (key === null || key === PROJECTS_KEY) projectsCache = null;
  if (key === null || key === VERSIONS_KEY) versionsCache = null;
  if (key === null || key === PROJECTS_KEY || key === VERSIONS_KEY || key === CURRENT_PROJECT_KEY) emit();
});
