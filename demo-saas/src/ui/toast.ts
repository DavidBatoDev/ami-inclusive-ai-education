/**
 * Toast notifications store. `toast()` can be called from anywhere (including before <ToastHost> mounts);
 * <ToastHost> renders the queue.
 */

export type ToastKind = "info" | "success" | "warning";

export interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

export const TOAST_DURATION_MS = 3000;
const MAX_VISIBLE = 4;

let items: readonly ToastItem[] = [];
let nextId = 1;
const timers = new Map<number, ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();

function emit(): void {
  for (const cb of [...listeners]) cb();
}

function schedule(id: number): void {
  const existing = timers.get(id);
  if (existing !== undefined) clearTimeout(existing);
  timers.set(
    id,
    setTimeout(() => dismissToast(id), TOAST_DURATION_MS),
  );
}

/** Shows a short message at the bottom centre of the screen for 3 seconds. */
export function toast(message: string, kind: ToastKind = "info"): void {
  const text = message.trim();
  if (!text) return;
  const duplicate = items.find((t) => t.message === text && t.kind === kind);
  if (duplicate) {
    schedule(duplicate.id);
    return;
  }
  const item: ToastItem = { id: nextId++, message: text, kind };
  let next = [...items, item];
  while (next.length > MAX_VISIBLE) {
    const dropped = next[0];
    const timer = timers.get(dropped.id);
    if (timer !== undefined) clearTimeout(timer);
    timers.delete(dropped.id);
    next = next.slice(1);
  }
  items = next;
  schedule(item.id);
  emit();
}

export function dismissToast(id: number): void {
  const timer = timers.get(id);
  if (timer !== undefined) clearTimeout(timer);
  timers.delete(id);
  if (!items.some((t) => t.id === id)) return;
  items = items.filter((t) => t.id !== id);
  emit();
}

export function getToasts(): readonly ToastItem[] {
  return items;
}

export function subscribeToasts(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
