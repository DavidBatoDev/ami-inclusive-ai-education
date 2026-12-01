import type { PointerView } from "./page-surface";

const RING_PADDING = 6;
/** Where the assistant cursor sits relative to the visitor's cursor while idle (just beside it). */
const CURSOR_OFFSET = { x: 14, y: 16 };
const FOLLOW_EASE = 0.28;
const TARGET_EASE = 0.16;

/** A mouse-pointer arrow in Ami's pink with an ink outline (tip at 0,0). */
const ARROW =
  `<svg width="26" height="30" viewBox="0 0 26 30" aria-hidden="true" style="display:block;overflow:visible">` +
  `<path d="M2 2 L2 24 L8 18.5 L12.5 28 L16.5 26.2 L12 17 L20 17 Z" fill="#FF4FA0" stroke="#23252F" stroke-width="2" stroke-linejoin="round"/>` +
  `</svg>`;

/**
 * The assistant's cursor on the page: a second pointer beside the visitor's own.
 * - idle (panel open): trails the visitor's cursor;
 * - pointing: glides to the target, rings it, and shows the step's instruction in a bubble.
 */
export class Pointer implements PointerView {
  private readonly cursor: HTMLDivElement;
  private readonly bubble: HTMLDivElement;
  private readonly ring: HTMLDivElement;
  private target: Element | null = null;
  private companion = false;
  private frame = 0;
  private x = -200;
  private y = -200;
  private mouse: { x: number; y: number } | null = null;
  private readonly reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** Called once when the visitor does the highlighted step themselves (fill, choose, click, navigate). */
  onDone: (() => void) | null = null;
  private unwatch: (() => void) | null = null;
  /** The pending onDone call of the current target; a newly shown target cancels it. */
  private doneTimer = 0;

  constructor(root: ShadowRoot) {
    this.cursor = document.createElement("div");
    this.cursor.className = "pointer-cursor";
    this.cursor.setAttribute("aria-hidden", "true");
    this.cursor.innerHTML = ARROW;
    this.bubble = document.createElement("div");
    this.bubble.className = "pointer-bubble";
    this.bubble.setAttribute("role", "status");
    this.cursor.append(this.bubble);
    this.ring = document.createElement("div");
    this.ring.className = "pointer-ring";
    this.ring.setAttribute("aria-hidden", "true");
    root.append(this.ring, this.cursor);
    window.addEventListener("pointermove", (e) => {
      this.mouse = { x: e.clientX, y: e.clientY };
      if (this.companion && !this.target && !this.frame) this.loop();
    }, { passive: true });
    this.clear();
  }

  /** Panel open/closed: the assistant cursor accompanies the visitor's cursor while open. */
  setCompanion(on: boolean): void {
    this.companion = on;
    if (on && this.mouse && !this.target) {
      this.x = this.mouse.x + CURSOR_OFFSET.x;
      this.y = this.mouse.y + CURSOR_OFFSET.y;
    }
    if (!on && !this.target) {
      this.cursor.hidden = true;
      this.stop();
      return;
    }
    this.loop();
  }

  /** Called whenever the highlighted target is set or cleared. */
  onTargetChange: (() => void) | null = null;

  /** The highlighted target's viewport rect, or null when nothing is highlighted. */
  targetRect(): DOMRect | null {
    return this.target && this.target.isConnected ? this.target.getBoundingClientRect() : null;
  }

  show(element: Element, label: string): void {
    clearTimeout(this.doneTimer);
    this.target = element;
    element.scrollIntoView({ block: "center", behavior: "instant" });
    this.ring.hidden = false;
    this.bubble.textContent = label;
    this.bubble.hidden = !label;
    this.watch(element);
    this.loop();
    this.onTargetChange?.();
  }

  /** Detect the visitor completing the step on the highlighted control, without pressing Continue. */
  private watch(element: Element) {
    this.unwatch?.();
    let fired = false;
    let typing = 0;
    const startUrl = location.href;
    const done = () => {
      if (fired) return;
      fired = true;
      this.unwatch?.();
      // Let the page settle (re-render, validation) before the next observation is taken.
      this.doneTimer = window.setTimeout(() => this.onDone?.(), 400);
    };
    const field = element.closest("input, select, textarea") as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null
      ?? (element.querySelector("input, select, textarea") as HTMLInputElement | null);
    const filled = () => {
      if (!field) return false;
      if (field instanceof HTMLInputElement && (field.type === "checkbox" || field.type === "radio")) return true;
      return field.value.trim() !== "";
    };
    const onChange = () => { if (filled()) done(); };
    const onInput = () => {
      clearTimeout(typing);
      if (filled()) typing = window.setTimeout(done, 1200);
    };
    const onClick = (e: Event) => { if (!field && element.contains(e.target as Node)) done(); };
    const onNav = () => { if (location.href !== startUrl) done(); };
    field?.addEventListener("change", onChange);
    field?.addEventListener("input", onInput);
    field?.addEventListener("blur", onChange);
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onNav);
    const navTimer = window.setInterval(onNav, 300);
    this.unwatch = () => {
      clearTimeout(typing);
      clearInterval(navTimer);
      field?.removeEventListener("change", onChange);
      field?.removeEventListener("input", onInput);
      field?.removeEventListener("blur", onChange);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onNav);
      this.unwatch = null;
    };
  }

  /** The step instruction shown beside the cursor (set by the widget when a step has one). */
  say(text: string): void {
    this.bubble.textContent = text;
    this.bubble.hidden = !text || !this.target;
  }

  clear(): void {
    this.unwatch?.();
    this.target = null;
    this.ring.hidden = true;
    this.bubble.hidden = true;
    this.onTargetChange?.();
    if (!this.companion) {
      this.cursor.hidden = true;
      this.stop();
    } else this.loop();
  }

  private stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private loop = (): void => {
    this.stop();
    let goalX: number;
    let goalY: number;
    let ease = FOLLOW_EASE;
    if (this.target) {
      if (!this.target.isConnected) {
        this.clear();
        return;
      }
      const box = this.target.getBoundingClientRect();
      Object.assign(this.ring.style, {
        left: `${box.left - RING_PADDING}px`,
        top: `${box.top - RING_PADDING}px`,
        width: `${box.width + RING_PADDING * 2}px`,
        height: `${box.height + RING_PADDING * 2}px`,
      });
      // The arrow tip lands just inside the target's lower-right area, like a hand on the control.
      goalX = box.left + Math.min(box.width * 0.6, box.width - 6);
      goalY = box.top + Math.min(box.height * 0.65, box.height - 4);
      ease = TARGET_EASE;
    } else if (this.companion && this.mouse) {
      goalX = this.mouse.x + CURSOR_OFFSET.x;
      goalY = this.mouse.y + CURSOR_OFFSET.y;
    } else {
      this.cursor.hidden = true;
      return;
    }
    this.cursor.hidden = false;
    if (this.reduced) {
      this.x = goalX;
      this.y = goalY;
    } else {
      this.x += (goalX - this.x) * ease;
      this.y += (goalY - this.y) * ease;
    }
    this.cursor.style.transform = `translate(${Math.round(this.x)}px, ${Math.round(this.y)}px)`;
    if (!this.bubble.hidden) {
      // Keep the instruction on screen: flip it to the cursor's left/top near the viewport edges.
      const w = this.bubble.offsetWidth;
      const h = this.bubble.offsetHeight;
      this.bubble.style.left = this.x + 22 + w > window.innerWidth - 8 ? `${-w - 6}px` : "22px";
      this.bubble.style.top = this.y + 22 + h > window.innerHeight - 8 ? `${-h - 6}px` : "22px";
    }
    const settled = Math.abs(goalX - this.x) < 0.5 && Math.abs(goalY - this.y) < 0.5;
    if (!settled || this.target) this.frame = requestAnimationFrame(this.loop);
  };
}
