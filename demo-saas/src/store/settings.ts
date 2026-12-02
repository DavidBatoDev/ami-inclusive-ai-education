/**
 * User settings persisted in localStorage under `mb.settings`.
 * Tolerates corrupt JSON, keeps unknown keys (future optional settings), syncs across tabs.
 */

import { useSyncExternalStore } from "react";
import type { Settings } from "../contracts";
import { onStorageChange, readJSON, writeJSON } from "./storage";

export const SETTINGS_KEY = "mb.settings";

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({
  language: "en",
  theme: "light",
  greenScreen: false,
  screenReader: false,
  muted: false,
  simCollapsed: false,
  hideDownloadDialog: false,
});

const listeners = new Set<() => void>();
let cache: Settings | null = null;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function bool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function sanitize(raw: unknown): Settings {
  const o = isRecord(raw) ? raw : {};
  const out: Record<string, unknown> = { ...o };
  out.language = typeof o.language === "string" && o.language.trim() ? o.language.trim() : DEFAULT_SETTINGS.language;
  out.theme = o.theme === "high-contrast" ? "high-contrast" : "light";
  out.greenScreen = bool(o.greenScreen, DEFAULT_SETTINGS.greenScreen);
  out.screenReader = bool(o.screenReader, DEFAULT_SETTINGS.screenReader);
  out.muted = bool(o.muted, DEFAULT_SETTINGS.muted);
  out.simCollapsed = bool(o.simCollapsed, DEFAULT_SETTINGS.simCollapsed);
  out.hideDownloadDialog = bool(o.hideDownloadDialog, DEFAULT_SETTINGS.hideDownloadDialog);
  return out as unknown as Settings;
}

function emit(): void {
  for (const cb of [...listeners]) cb();
}

/** Current settings (stable object until the next change). */
export function getSettings(): Settings {
  if (!cache) cache = sanitize(readJSON(SETTINGS_KEY));
  return cache;
}

/** Merges `patch` into the settings, persists them and notifies subscribers (no-op when nothing changes). */
export function updateSettings(patch: Partial<Settings>): void {
  const current = getSettings();
  const next = sanitize({ ...current, ...patch });
  const changed = (Object.keys(next) as (keyof Settings)[]).some((k) => next[k] !== current[k]);
  if (!changed) return;
  cache = next;
  writeJSON(SETTINGS_KEY, next);
  emit();
}

export function subscribeSettings(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** React hook: the current settings; re-renders on change (also from other tabs). */
export function useSettings(): Settings {
  return useSyncExternalStore(subscribeSettings, getSettings, getSettings);
}

onStorageChange((key) => {
  if (key === null || key === SETTINGS_KEY) {
    cache = null;
    emit();
  }
});
