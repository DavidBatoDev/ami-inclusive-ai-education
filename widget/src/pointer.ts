import type { PointerView } from "./page-surface";
import { nameOf } from "./accessible";
import { plainLabel } from "./label-match";
import { inlineMarkdown } from "./markdown";
import { hiddenBy, liveRect, type Clip, type Rect } from "./visibility";

export { liveRect } from "./visibility";

const RING_PADDING = 6;
const DROP_PADDING = 8;
/** Where the assistant cursor sits relative to the visitor's cursor while idle (just beside it). */
const CURSOR_OFFSET = { x: 14, y: 16 };
const FOLLOW_EASE = 0.28;
const TARGET_EASE = 0.16;
/** One trip of the ghost along the drag path, from the item to its destination. */
const GHOST_MS = 1600;
/** A press and release this quick and this still is a click, even when the app captured the pointer. */
const PRESS_MS = 1000;
const PRESS_SLOP_PX = 8;
/** An edit step is done after this long without the visitor working inside the control. */
export const EDIT_PAUSE_MS = 2500;
/** How often a target's on-screen visibility (clipped by a scrolling panel?) is checked again. */
const CLIP_CHECK_MS = 120;
const SVG_NS = "http://www.w3.org/2000/svg";
/** Open menus and dropdown lists the bubble must not cover; looked up this often, not every frame. */
const POPUP_SELECTOR = "[role=listbox], [role=menu]";
const POPUP_CHECK_MS = 150;
/** A destination this big (a workspace, a canvas) may sit partly under another panel. */
const OPEN_MIN_PX = 200;
/** Step of the scan for the destination's uncovered part. */
const OPEN_STEP_PX = 16;

const overlaps = (a: Omit<Rect, "width" | "height">, b: Omit<Rect, "width" | "height">) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** A mouse-pointer arrow in Ami's pink with an ink outline (tip at 0,0). */
const ARROW =
  `<svg width="26" height="30" viewBox="0 0 26 30" aria-hidden="true" style="display:block;overflow:visible">` +
  `<path d="M2 2 L2 24 L8 18.5 L12.5 28 L16.5 26.2 L12 17 L20 17 Z" fill="#FF4FA0" stroke="#23252F" stroke-width="2" stroke-linejoin="round"/>` +
  `</svg>`;

/**
 * How the visitor doing the step is noticed: "act" (a click, a fill, a choice, a navigation; the
 * default), "edit" (a pause after working inside the control) or false (never: observe steps).
 */
export type Completion = "act" | "edit" | false;

export interface ShowOptions {
  watch?: Completion;
  /** What to call the target in a scroll hint; defaults to its accessible name. */
  name?: string;
}

interface Point {
  x: number;
  y: number;
}

/** Where a dropped item should land: inside the destination, near its top-left (a C-block's mouth). */
const aimAt = (box: Rect): Point =>
  box.width >= OPEN_MIN_PX && box.height >= OPEN_MIN_PX
    ? // An open area (a workspace): somewhere clear inside it, not its very corner.
      { x: box.left + Math.min(box.width * 0.25, 160), y: box.top + Math.min(box.height * 0.25, 120) }
    : { x: box.left + Math.min(box.width * 0.3, 48), y: box.top + Math.min(box.height * 0.55, 44) };

/** The point on a box's edge facing another point, so the path starts beside the item, not over it. */
function edgeToward(box: Rect, to: Point): Point {
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const dx = to.x - x;
  const dy = to.y - y;
  if (Math.abs(dx) * box.height >= Math.abs(dy) * box.width)
    return { x: dx >= 0 ? box.right + 4 : box.left - 4, y };
  return { x, y: dy >= 0 ? box.bottom + 4 : box.top - 4 };
}

const along = (a: Point, c: Point, b: Point, t: number): Point => ({
  x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t ** 2 * b.x,
  y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t ** 2 * b.y,
});

function frame(ring: HTMLElement, box: Rect | null, padding: number) {
  ring.hidden = !box;
  if (!box) return;
  Object.assign(ring.style, {
    left: `${box.left - padding}px`,
    top: `${box.top - padding}px`,
    width: `${box.width + padding * 2}px`,
    height: `${box.height + padding * 2}px`,
  });
}

const scrollHint = (clip: Clip, name: string) =>
  `Scroll ${clip.side} in this panel to find **${name}**`;

/** One highlighted thing: the element, what to call it, and its last visibility check. */
interface Mark {
  element: Element;
  name: string;
  checkedAt: number;
  clip: Clip | null;
}

/**
 * The assistant's cursor on the page: a second pointer beside the visitor's own.
 * - idle (panel open): trails the visitor's cursor;
 * - pointing: glides to the target, rings it, and shows the step's instruction in a bubble;
 * - drag steps: also rings the destination (dashed) and draws a moving path from item to destination;
 * - a target hidden in a scrolling panel: rings that panel's near edge and says which way to scroll.
 */
export class Pointer implements PointerView {
  private readonly cursor: HTMLDivElement;
  private readonly bubble: HTMLDivElement;
  private readonly ring: HTMLDivElement;
  private readonly dropRing: HTMLDivElement;
  private readonly path: SVGSVGElement;
  private readonly track: SVGPathElement;
  private readonly line: SVGPathElement;
  private readonly head: SVGPathElement;
  private readonly ghost: SVGCircleElement;
  private readonly isOwn: (node: Node) => boolean;
  private target: Mark | null = null;
  private drop: Mark | null = null;
  /** The drop destination's uncovered part, refreshed now and then (see openPart). */
  private open: { element: Element; at: number; box: Rect; part: Rect } | null = null;
  private label = "";
  /** The text the bubble shows now: the instruction, or a scroll hint. */
  private shown = "";
  /** What is ringed this frame (a target, or the panel edge hiding it), for docking the panel. */
  private drawn: Rect[] = [];
  /** The target is detached or sizeless (a panel closed); onLost was reported once. */
  private lost = false;
  /** The visitor just did the step; the target vanishing now is expected, not lost. */
  private completing = false;
  private companion = false;
  private frameId = 0;
  private x = -200;
  private y = -200;
  private mouse: { x: number; y: number } | null = null;
  private readonly reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** Called once when the visitor does the highlighted step themselves (fill, choose, click, navigate). */
  onDone: (() => void) | null = null;
  /** Called once when the highlighted target disappears or collapses to nothing. */
  onLost: (() => void) | null = null;
  /** Called whenever the highlighted target is set, cleared, lost or found again. */
  onTargetChange: (() => void) | null = null;
  private unwatch: (() => void) | null = null;
  /** The pending onDone call of the current target; a newly shown target cancels it. */
  private doneTimer = 0;
  private popups: DOMRect[] = [];
  private popupsAt = 0;

  constructor(root: ShadowRoot) {
    const host = root.host;
    this.isOwn = (node) => node === host || host.contains(node);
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
    this.dropRing = document.createElement("div");
    this.dropRing.className = "pointer-drop";
    this.dropRing.setAttribute("aria-hidden", "true");
    this.path = document.createElementNS(SVG_NS, "svg");
    this.path.setAttribute("class", "pointer-path");
    this.path.setAttribute("aria-hidden", "true");
    const part = <K extends "path" | "circle">(tag: K, className: string) => {
      const node = document.createElementNS(SVG_NS, tag);
      node.setAttribute("class", className);
      return node;
    };
    this.track = part("path", "pointer-track");
    this.line = part("path", "pointer-line");
    this.head = part("path", "pointer-head");
    this.ghost = part("circle", "pointer-ghost");
    this.ghost.setAttribute("r", "6");
    this.path.append(this.track, this.line, this.head, this.ghost);
    root.append(this.path, this.dropRing, this.ring, this.cursor);
    window.addEventListener("pointermove", (e) => {
      this.mouse = { x: e.clientX, y: e.clientY };
      if (this.companion && !this.target && !this.frameId) this.loop();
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

  /** The highlighted target's viewport rect, or null when nothing (live) is highlighted. */
  targetRect(): DOMRect | null {
    return liveRect(this.target?.element ?? null);
  }

  /** Every ringed area (a target, a drag's destination, or the panel edge hiding one), for docking. */
  targetRects(): Rect[] {
    return this.target ? this.drawn : [];
  }

  show(element: Element, label: string, options: ShowOptions = {}): void {
    this.point(this.mark(element, options.name), null, label);
    const watch = options.watch ?? "act";
    if (watch === false) this.unwatch?.();
    else if (watch === "edit") this.watchEdit(element);
    else this.watch(element);
  }

  /** A drag step: ring the item, ring its destination (when known) and draw the path between them. */
  showDrag(
    source: Element,
    drop: Element | null,
    label: string,
    names: { source?: string; drop?: string } = {},
  ): void {
    this.point(this.mark(source, names.source), drop && this.mark(drop, names.drop), label);
    this.unwatch?.();
  }

  private mark(element: Element, name?: string): Mark {
    return { element, name: name ? plainLabel(name) : plainLabel(nameOf(element)), checkedAt: 0, clip: null };
  }

  private point(target: Mark, drop: Mark | null, label: string) {
    clearTimeout(this.doneTimer);
    this.target = target;
    this.drop = drop;
    this.lost = false;
    this.completing = false;
    if (liveRect(target.element)) target.element.scrollIntoView({ block: "center", behavior: "instant" });
    this.setLabel(label);
    this.loop();
    this.onTargetChange?.();
  }

  private done() {
    this.completing = true;
    this.unwatch?.();
    // Let the page settle (re-render, validation) before the next observation is taken.
    this.doneTimer = window.setTimeout(() => this.onDone?.(), 400);
  }

  /** Detect the visitor completing the step on the highlighted control, without pressing Continue. */
  private watch(element: Element) {
    this.unwatch?.();
    let fired = false;
    let typing = 0;
    let press: { x: number; y: number; at: number } | null = null;
    const startUrl = location.href;
    const done = () => {
      if (fired) return;
      fired = true;
      this.done();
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
    // Apps that capture the pointer (block editors) send the click to a common ancestor: a press
    // inside the target followed by a quick, still release anywhere counts as a click too.
    const onPress = (e: PointerEvent) => {
      press = !field && e.button === 0 && e.composedPath().includes(element)
        ? { x: e.clientX, y: e.clientY, at: performance.now() }
        : null;
    };
    const onRelease = (e: PointerEvent) => {
      const start = press;
      press = null;
      if (
        start &&
        performance.now() - start.at <= PRESS_MS &&
        Math.hypot(e.clientX - start.x, e.clientY - start.y) < PRESS_SLOP_PX
      )
        done();
    };
    const onNav = () => { if (location.href !== startUrl) done(); };
    field?.addEventListener("change", onChange);
    field?.addEventListener("input", onInput);
    field?.addEventListener("blur", onChange);
    document.addEventListener("click", onClick, true);
    window.addEventListener("pointerdown", onPress, true);
    window.addEventListener("pointerup", onRelease, true);
    window.addEventListener("popstate", onNav);
    const navTimer = window.setInterval(onNav, 300);
    this.unwatch = () => {
      clearTimeout(typing);
      clearInterval(navTimer);
      field?.removeEventListener("change", onChange);
      field?.removeEventListener("input", onInput);
      field?.removeEventListener("blur", onChange);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("pointerdown", onPress, true);
      window.removeEventListener("pointerup", onRelease, true);
      window.removeEventListener("popstate", onNav);
      this.unwatch = null;
    };
  }

  /**
   * An edit step (draw on a grid, set several options): done EDIT_PAUSE_MS after the last
   * pointer, key or input activity inside the control, once there was at least one.
   */
  private watchEdit(element: Element) {
    this.unwatch?.();
    let touched = false;
    let held = false;
    let timer = 0;
    const inside = (e: Event) => e.composedPath().includes(element);
    const rest = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (held) rest();
        else if (touched) this.done();
      }, EDIT_PAUSE_MS);
    };
    const onActivity = (e: Event) => {
      if (!inside(e)) return;
      touched = true;
      rest();
    };
    const onPress = (e: PointerEvent) => {
      if (!inside(e)) return;
      held = true;
      touched = true;
      rest();
    };
    const onRelease = () => {
      if (!held) return;
      held = false;
      rest();
    };
    // Painting across a grid moves with the button down; a captured pointer reports elsewhere.
    const onMove = (e: PointerEvent) => {
      if (held && e.buttons) rest();
    };
    const events = ["keydown", "input", "change"] as const;
    window.addEventListener("pointerdown", onPress, true);
    window.addEventListener("pointerup", onRelease, true);
    window.addEventListener("pointercancel", onRelease, true);
    window.addEventListener("pointermove", onMove, { capture: true, passive: true });
    for (const type of events) window.addEventListener(type, onActivity, true);
    this.unwatch = () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", onPress, true);
      window.removeEventListener("pointerup", onRelease, true);
      window.removeEventListener("pointercancel", onRelease, true);
      window.removeEventListener("pointermove", onMove, true);
      for (const type of events) window.removeEventListener(type, onActivity, true);
      this.unwatch = null;
    };
  }

  /** The step instruction shown beside the cursor (inline **bold** and `code`). */
  say(text: string): void {
    this.setLabel(text);
    if (!this.target) this.bubble.hidden = true;
  }

  private setLabel(text: string) {
    this.label = text;
    this.showText(text);
    this.bubble.hidden = !text;
  }

  private showText(text: string) {
    if (text === this.shown) return;
    this.shown = text;
    this.bubble.replaceChildren(inlineMarkdown(text));
  }

  clear(): void {
    this.unwatch?.();
    this.target = null;
    this.drop = null;
    this.drawn = [];
    this.lost = false;
    this.ring.hidden = true;
    this.dropRing.hidden = true;
    this.path.style.display = "none";
    this.bubble.hidden = true;
    this.onTargetChange?.();
    if (!this.companion) {
      this.cursor.hidden = true;
      this.stop();
    } else this.loop();
  }

  private stop() {
    cancelAnimationFrame(this.frameId);
    this.frameId = 0;
  }

  /** Reports a target that vanished (once), or that came back. */
  private noteLost(lost: boolean) {
    if (lost === this.lost) return;
    this.lost = lost;
    this.onTargetChange?.();
    // A control that disappears because the visitor just used it (a menu item) is not lost.
    // Reported after this frame, so the handler can show a new target without re-entering the loop.
    if (lost && !this.completing) queueMicrotask(() => this.onLost?.());
  }

  /** The panel hiding a marked element, checked every CLIP_CHECK_MS (it may scroll into view). */
  private clipOf(mark: Mark, box: DOMRect): Clip | null {
    const now = performance.now();
    if (now - mark.checkedAt >= CLIP_CHECK_MS) {
      mark.checkedAt = now;
      const was = mark.clip;
      mark.clip = hiddenBy(mark.element, box, this.isOwn);
      if (!was !== !mark.clip) queueMicrotask(() => this.onTargetChange?.());
    }
    return mark.clip;
  }

  /** The page's open menus and dropdown lists (not the ringed target itself), refreshed now and then. */
  private openPopups(): DOMRect[] {
    const now = performance.now();
    if (now - this.popupsAt < POPUP_CHECK_MS) return this.popups;
    this.popupsAt = now;
    const target = this.target?.element ?? null;
    this.popups = [...document.querySelectorAll(POPUP_SELECTOR)]
      .filter((element) => !this.isOwn(element) && element !== target && !element.contains(target))
      .map((element) => element.getBoundingClientRect())
      .filter((box) => box.width > 0 && box.height > 0);
    return this.popups;
  }
  /**
   * The part of a big destination the visitor can really drop on. A workspace's box also runs under
   * the block panel opened over its left side, and an item let go there is deleted, not placed: the
   * ring and the arrow skip the covered strip along the left and top edges.
   */
  private openPart(element: Element, box: Rect): Rect {
    if (box.width < OPEN_MIN_PX || box.height < OPEN_MIN_PX) return box;
    const now = performance.now();
    const cached = this.open;
    if (
      cached?.element === element &&
      now - cached.at < POPUP_CHECK_MS &&
      cached.box.left === box.left &&
      cached.box.top === box.top &&
      cached.box.width === box.width &&
      cached.box.height === box.height
    )
      return cached.part;
    const right = Math.min(box.right, innerWidth);
    const bottom = Math.min(box.bottom, innerHeight);
    const top = Math.max(box.top, 0);
    const reachable = (x: number, y: number) => {
      for (const hit of document.elementsFromPoint(x, y)) {
        if (this.isOwn(hit)) continue;
        return hit === element || element.contains(hit);
      }
      return false;
    };
    let left = Math.max(box.left, 0);
    const row = top + (bottom - top) * 0.4;
    while (left < right - OPEN_MIN_PX / 2 && !reachable(left + 2, row)) left += OPEN_STEP_PX;
    let open = top;
    const column = left + Math.min((right - left) / 2, 120);
    while (open < bottom - OPEN_MIN_PX / 2 && !reachable(column, open + 2)) open += OPEN_STEP_PX;
    // Nothing uncovered found (or the scan ran out): keep the whole box.
    const part =
      reachable(left + 2, row) && reachable(column, open + 2)
        ? { left, top: open, right, bottom, width: right - left, height: bottom - open }
        : box;
    this.open = { element, at: now, box: { ...box }, part };
    return part;
  }
  /** The dashed path from the item to its destination, with an arrowhead and a gliding ghost. */
  private drawPath(from: Rect | null, to: Rect | null) {
    if (!from || !to) {
      this.path.style.display = "none";
      return;
    }
    const end = aimAt(to);
    const start = edgeToward(from, end);
    const lift = Math.max(36, Math.abs(end.x - start.x) * 0.2);
    const control = { x: (start.x + end.x) / 2, y: Math.min(start.y, end.y) - lift };
    const d = `M${start.x} ${start.y} Q${control.x} ${control.y} ${end.x} ${end.y}`;
    this.track.setAttribute("d", d);
    this.line.setAttribute("d", d);
    const angle = Math.atan2(end.y - control.y, end.x - control.x);
    const wing = (turn: number) =>
      `${end.x + 11 * Math.cos(angle + turn)} ${end.y + 11 * Math.sin(angle + turn)}`;
    this.head.setAttribute("d", `M${end.x} ${end.y} L${wing(Math.PI * 0.82)} L${wing(-Math.PI * 0.82)} Z`);
    this.ghost.style.display = this.reduced ? "none" : "";
    if (!this.reduced) {
      const t = (performance.now() % GHOST_MS) / GHOST_MS;
      const at = along(start, control, end, t);
      this.ghost.setAttribute("cx", `${at.x}`);
      this.ghost.setAttribute("cy", `${at.y}`);
      this.ghost.style.opacity = `${Math.sin(Math.PI * t).toFixed(2)}`;
    }
    this.path.style.display = "";
  }

  /**
   * This frame's rings. A target hidden in a scrolling panel is shown as that panel's near edge with
   * a scroll hint, and no drag path is drawn to or from it until it scrolls into view.
   */
  private drawMarks(): { anchor: Rect | null; lost: boolean } {
    const target = this.target!;
    const box = liveRect(target.element);
    const dropRect = liveRect(this.drop?.element ?? null);
    const dropBox = dropRect && this.drop ? this.openPart(this.drop.element, dropRect) : dropRect;
    const clip = box ? this.clipOf(target, box) : null;
    const dropClip = dropRect && this.drop ? this.clipOf(this.drop, dropRect) : null;
    const ringBox = clip?.band ?? box;
    const dropRingBox = dropClip?.band ?? dropBox;
    frame(this.ring, ringBox, RING_PADDING);
    frame(this.dropRing, dropRingBox, DROP_PADDING);
    this.drawPath(clip || dropClip ? null : box, dropBox);
    this.drawn = [ringBox, dropRingBox].filter((rect): rect is Rect => rect !== null);
    if (clip) this.showText(scrollHint(clip, target.name));
    else if (dropClip && this.drop) this.showText(scrollHint(dropClip, this.drop.name));
    else this.showText(this.label);
    this.bubble.hidden = !box || !this.shown;
    // While the item is gone (its panel closed mid-drag), wait at the destination instead.
    return { anchor: ringBox ?? dropRingBox, lost: !box };
  }

  private loop = (): void => {
    this.stop();
    let goal: Point | null = null;
    let ease = FOLLOW_EASE;
    if (this.target) {
      const { anchor, lost } = this.drawMarks();
      this.noteLost(lost);
      if (anchor) {
        // The arrow tip lands just inside the target's lower-right area, like a hand on the control.
        goal = {
          x: anchor.left + Math.min(anchor.width * 0.6, anchor.width - 6),
          y: anchor.top + Math.min(anchor.height * 0.65, anchor.height - 4),
        };
        ease = TARGET_EASE;
      }
    }
    if (!goal && this.companion && this.mouse)
      goal = { x: this.mouse.x + CURSOR_OFFSET.x, y: this.mouse.y + CURSOR_OFFSET.y };
    if (!goal) {
      this.cursor.hidden = true;
      // Keep checking a lost target: it may come back (a panel reopening).
      if (this.target) this.frameId = requestAnimationFrame(this.loop);
      return;
    }
    this.cursor.hidden = false;
    if (this.reduced) {
      this.x = goal.x;
      this.y = goal.y;
    } else {
      this.x += (goal.x - this.x) * ease;
      this.y += (goal.y - this.y) * ease;
    }
    this.cursor.style.transform = `translate(${Math.round(this.x)}px, ${Math.round(this.y)}px)`;
    if (!this.bubble.hidden) {
      // Keep the instruction on screen: flip it to the cursor's left/top near the viewport edges.
      // Never over a menu the visitor just opened (a dropdown's choices): try the other corners,
      // and hide the bubble while every corner covers it (the step card still says what to do).
      const w = this.bubble.offsetWidth;
      const h = this.bubble.offsetHeight;
      const right = this.x + 22 + w > window.innerWidth - 8 ? -w - 6 : 22;
      const below = this.y + 22 + h > window.innerHeight - 8 ? -h - 6 : 22;
      const popups = this.openPopups();
      const corners: [number, number][] = [
        [right, below],
        [right, below > 0 ? -h - 6 : 22],
        [right > 0 ? -w - 6 : 22, below],
        [right > 0 ? -w - 6 : 22, below > 0 ? -h - 6 : 22],
      ];
      // The first corner is already kept on screen; the others must fit to be used.
      const free = corners.find(([left, top], i) => {
        const box = { left: this.x + left, top: this.y + top, right: this.x + left + w, bottom: this.y + top + h };
        const fits = box.left >= 0 && box.top >= 0 && box.right <= window.innerWidth && box.bottom <= window.innerHeight;
        return (i === 0 || fits) && !popups.some((p) => overlaps(box, p));
      });
      this.bubble.style.visibility = free ? "" : "hidden";
      const [left, top] = free ?? corners[0]!;
      this.bubble.style.left = `${left}px`;
      this.bubble.style.top = `${top}px`;
    }
    const settled = Math.abs(goal.x - this.x) < 0.5 && Math.abs(goal.y - this.y) < 0.5;
    if (!settled || this.target) this.frameId = requestAnimationFrame(this.loop);
  };
}
