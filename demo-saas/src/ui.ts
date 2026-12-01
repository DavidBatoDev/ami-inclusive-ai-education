import { icon } from "./icons";

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]);
export const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Toasts ---------- */
export function toast(msg: string, kind: "ok" | "danger" = "ok"): void {
  const host = document.querySelector<HTMLElement>(".toasts");
  if (!host) return;
  const t = document.createElement("div");
  t.className = `toast toast-${kind}`;
  t.innerHTML = `<span class="toast-ic">${icon(kind === "ok" ? "checkCircle" : "trash", 18)}</span><span class="toast-msg">${esc(msg)}</span>
    <button type="button" class="toast-x" aria-label="Dismiss notification">${icon("x", 15)}</button><span class="toast-bar"></span>`;
  host.appendChild(t);
  let timer = 0;
  const dismiss = () => {
    clearTimeout(timer);
    if (t.classList.contains("leaving")) return;
    t.classList.add("leaving");
    setTimeout(() => t.remove(), reduceMotion() ? 0 : 220);
  };
  const arm = () => { timer = window.setTimeout(dismiss, 4000); };
  t.querySelector(".toast-x")!.addEventListener("click", dismiss);
  t.addEventListener("mouseenter", () => { clearTimeout(timer); t.classList.add("paused"); });
  t.addEventListener("mouseleave", () => { t.classList.remove("paused"); arm(); });
  arm();
  while (host.children.length > 4) host.firstElementChild!.remove();
}

/* ---------- Modals ---------- */
export function openModal(dlg: HTMLDialogElement): void {
  if (dlg.open) return;
  dlg.classList.remove("closing");
  dlg.showModal();
  if (dlg.dataset.wired) return;
  dlg.dataset.wired = "1";
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); closeModal(dlg); });
  dlg.addEventListener("mousedown", (e) => { if (e.target === dlg) closeModal(dlg); });
  dlg.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => closeModal(dlg)));
}

export function closeModal(dlg: HTMLDialogElement, after?: () => void): void {
  if (!dlg.open || dlg.classList.contains("closing")) return;
  dlg.classList.add("closing");
  setTimeout(() => {
    dlg.close();
    dlg.classList.remove("closing");
    dlg.querySelector("form")?.reset();
    after?.();
  }, reduceMotion() ? 0 : 160);
}

export const modalHead = (id: string, ic: string, title: string, sub: string) => `
  <div class="modal-head">
    <span class="modal-badge">${icon(ic, 20)}</span>
    <div><h2 id="${id}">${title}</h2><p class="muted">${sub}</p></div>
    <button type="button" class="modal-x" data-close aria-label="Close">${icon("x", 18)}</button>
  </div>`;

/** Animated confirm modal; resolves true when confirmed. */
export function confirmDialog(title: string, body: string, confirmLabel: string): Promise<boolean> {
  return new Promise((resolve) => {
    const dlg = document.createElement("dialog");
    dlg.className = "modal modal-sm";
    dlg.setAttribute("aria-labelledby", "confirm-title");
    dlg.innerHTML = `
      <div class="modal-icon">${icon("alert", 22)}</div>
      <h2 id="confirm-title">${esc(title)}</h2>
      <p class="muted">${esc(body)}</p>
      <div class="actions modal-actions">
        <button type="button" class="btn" data-v="0">Cancel</button>
        <button type="button" class="btn btn-danger-solid" data-v="1">${icon("trash", 16)}<span>${esc(confirmLabel)}</span></button>
      </div>`;
    document.body.appendChild(dlg);
    let result = false;
    dlg.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-v]");
      if (b) { result = b.dataset.v === "1"; closeModal(dlg, done); }
    });
    const done = () => { dlg.remove(); resolve(result); };
    openModal(dlg);
    dlg.addEventListener("cancel", () => setTimeout(() => { if (!dlg.open) done(); }, 200));
    dlg.addEventListener("mousedown", (e) => { if (e.target === dlg) setTimeout(() => { if (!dlg.open) done(); }, 200); });
    dlg.querySelector<HTMLButtonElement>('[data-v="0"]')!.focus();
  });
}

/* ---------- Theme ---------- */
type Theme = "light" | "dark";
const THEME_KEY = "ledgerly-theme";

function systemTheme(): Theme {
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
export function currentTheme(): Theme {
  return (document.documentElement.dataset.theme as Theme | undefined) ?? systemTheme();
}
function paintToggle(): void {
  const b = document.getElementById("theme-toggle");
  if (!b) return;
  const dark = currentTheme() === "dark";
  b.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  b.setAttribute("aria-pressed", String(dark));
  b.title = dark ? "Light mode" : "Dark mode";
}
export function initTheme(): void {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") document.documentElement.dataset.theme = saved;
  } catch { /* storage unavailable */ }
  paintToggle();
  document.getElementById("theme-toggle")?.addEventListener("click", () => {
    const next: Theme = currentTheme() === "dark" ? "light" : "dark";
    const apply = () => {
      document.documentElement.dataset.theme = next;
      paintToggle();
    };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (doc.startViewTransition && !reduceMotion()) doc.startViewTransition(apply);
    else apply();
    try { localStorage.setItem(THEME_KEY, next); } catch { /* ignore */ }
  });
}
