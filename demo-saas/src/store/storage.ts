/**
 * Thin, failure-tolerant wrapper around localStorage shared by the stores.
 *
 * - Every access is wrapped in try/catch (private mode, disabled storage, quota errors).
 * - When a write fails, the value is kept in memory for the rest of the session so the app keeps working.
 * - Changes made in other tabs ("storage" events) and local bulk clears are broadcast to subscribers.
 */

export const STORAGE_PREFIX = "mb.";

type ChangeListener = (key: string | null) => void;

/** Values whose localStorage write failed; they shadow localStorage until a later write succeeds. */
const memory = new Map<string, string>();
const changeListeners = new Set<ChangeListener>();

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function readRaw(key: string): string | null {
  const shadow = memory.get(key);
  if (shadow !== undefined) return shadow;
  try {
    return storage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** Returns false when the value could not be persisted (it is still kept in memory for this session). */
export function writeRaw(key: string, value: string): boolean {
  try {
    const s = storage();
    if (!s) throw new Error("localStorage unavailable");
    s.setItem(key, value);
    memory.delete(key);
    return true;
  } catch {
    memory.set(key, value);
    return false;
  }
}

export function removeRaw(key: string): void {
  memory.delete(key);
  try {
    storage()?.removeItem(key);
  } catch {
    /* storage unavailable: nothing persisted to remove */
  }
}

/** Parsed JSON value, or undefined when the key is missing or holds corrupt JSON. */
export function readJSON(key: string): unknown {
  const raw = readRaw(key);
  if (raw === null) return undefined;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

export function writeJSON(key: string, value: unknown): boolean {
  let raw: string;
  try {
    raw = JSON.stringify(value);
  } catch {
    return false;
  }
  return writeRaw(key, raw);
}

/** Removes every key starting with `prefix` and notifies subscribers with key = null. */
export function clearPrefix(prefix: string = STORAGE_PREFIX): void {
  for (const key of [...memory.keys()]) {
    if (key.startsWith(prefix)) memory.delete(key);
  }
  try {
    const s = storage();
    if (s) {
      const doomed: string[] = [];
      for (let i = 0; i < s.length; i++) {
        const key = s.key(i);
        if (key !== null && key.startsWith(prefix)) doomed.push(key);
      }
      for (const key of doomed) s.removeItem(key);
    }
  } catch {
    /* storage unavailable */
  }
  emitChange(null);
}

/** Subscribe to storage changes that did not go through the calling module (other tabs, bulk clears). */
export function onStorageChange(cb: ChangeListener): () => void {
  changeListeners.add(cb);
  return () => {
    changeListeners.delete(cb);
  };
}

function emitChange(key: string | null): void {
  for (const cb of [...changeListeners]) cb(key);
}

function onWindowStorage(e: StorageEvent): void {
  try {
    if (e.storageArea && e.storageArea !== storage()) return;
  } catch {
    return;
  }
  if (e.key === null || e.key.startsWith(STORAGE_PREFIX)) {
    if (e.key !== null) memory.delete(e.key);
    emitChange(e.key);
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", onWindowStorage);
  if (import.meta.hot) {
    import.meta.hot.dispose(() => window.removeEventListener("storage", onWindowStorage));
  }
}
