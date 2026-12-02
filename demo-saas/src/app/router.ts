/**
 * Minimal History-API router.
 *   "/"        -> { name: "home" }
 *   "/editor"  -> { name: "editor" }
 *   anything else -> home (the URL is replaced with "/").
 * Same-origin <a data-link href="..."> clicks are handled without a page load.
 */

import { useSyncExternalStore } from "react";

export type Route = { name: "home" } | { name: "editor" };

const HOME: Route = Object.freeze({ name: "home" });
const EDITOR: Route = Object.freeze({ name: "editor" });

const listeners = new Set<() => void>();

function matchPath(pathname: string): Route | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/" || path === "/index.html") return HOME;
  if (path === "/editor") return EDITOR;
  return null;
}

function resolveLocation(): Route {
  const match = matchPath(window.location.pathname);
  if (match) return match;
  window.history.replaceState(window.history.state, "", "/" + window.location.search + window.location.hash);
  return HOME;
}

let current: Route = typeof window === "undefined" ? HOME : resolveLocation();

function emit(): void {
  for (const cb of [...listeners]) cb();
}

function sync(): boolean {
  const next = resolveLocation();
  if (next === current) return false;
  current = next;
  emit();
  return true;
}

export interface NavigateOptions {
  /** Replace the current history entry instead of pushing a new one. */
  replace?: boolean;
}

/** Navigates to an app path ("/", "/editor"); other origins load normally. */
export function navigate(path: string, options: NavigateOptions = {}): void {
  const url = new URL(path, window.location.href);
  if (url.origin !== window.location.origin) {
    window.location.assign(url.href);
    return;
  }
  const target = url.pathname + url.search + url.hash;
  const here = window.location.pathname + window.location.search + window.location.hash;
  if (target !== here) {
    if (options.replace) window.history.replaceState(null, "", target);
    else window.history.pushState(null, "", target);
  }
  if (sync()) window.scrollTo(0, 0);
}

export function getRoute(): Route {
  return current;
}

export function subscribeRoute(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** React hook: the current route; re-renders on navigate() and browser back/forward. */
export function useRoute(): Route {
  return useSyncExternalStore(subscribeRoute, getRoute, getRoute);
}

function onPopState(): void {
  sync();
}

function onDocumentClick(e: MouseEvent): void {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const target = e.target;
  if (!(target instanceof Element)) return;
  const anchor = target.closest<HTMLAnchorElement>("a[data-link]");
  if (!anchor || !anchor.href || anchor.hasAttribute("download")) return;
  if (anchor.target && anchor.target !== "_self") return;
  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return;
  e.preventDefault();
  navigate(url.pathname + url.search + url.hash);
}

if (typeof window !== "undefined") {
  window.addEventListener("popstate", onPopState);
  document.addEventListener("click", onDocumentClick);
  if (import.meta.hot) {
    import.meta.hot.dispose(() => {
      window.removeEventListener("popstate", onPopState);
      document.removeEventListener("click", onDocumentClick);
    });
  }
}
