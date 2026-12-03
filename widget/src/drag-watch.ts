import { liveRect } from "./visibility";

/**
 * Guide mode drag steps. Pressing the item arms a check and releasing it anywhere runs it: within
 * SETTLE_MS the drop target's subtree must gain an element named like the item (HTML lists and SVG
 * block editors both nest a dropped item inside its destination). The same count is also watched
 * passively, so a keyboard move or an app-driven drop completes the step too.
 */
export interface DragWatchHooks {
  /** Elements under root named like the dragged item. */
  matching(root: ParentNode): Element[];
  /** The destination as it is now (found again by label), for the item being dragged. */
  findDrop(source: Element): Element | null;
  /** The item landed inside the destination (the placed copy, when it can be told apart). */
  onDone(placed: Element | null): void;
  /** The item landed outside the destination: the loose copy, or the moved item itself. */
  onLoose(element: Element): void;
  /** A press and release that placed nothing (cancelled, dropped back on its palette). */
  onMiss(): void;
}

/** How long after release the page may take to nest the dropped item. */
const SETTLE_MS = 1500;
const TICK_MS = 120;
/** Passive checks (no drag in progress) run at most this often. */
const PASSIVE_MS = 300;
/** A press that never ends (pointer events swallowed) stops counting as a drag after this. */
const PRESS_LIMIT_MS = 20_000;
/** An item already on the page counts as moved past this distance. */
const MOVED_PX = 8;

export class DragWatch {
  private source: Element;
  private drop: Element | null;
  /** Items inside each destination before the visitor's drag: the step is done when this grows. */
  private readonly baseline = new WeakMap<Element, number>();
  /** Every item on the page when the drag began, to tell a new copy from the existing ones. */
  private before = new Set<Element>();
  private startRect: DOMRect | null = null;
  private pressed = false;
  private settling = false;
  private stopped = false;
  private settleTimer = 0;
  private pressTimer = 0;
  private trailing = 0;
  private frame = 0;
  private lastPassive = 0;
  private readonly observer: MutationObserver;

  constructor(
    source: Element,
    drop: Element | null,
    private readonly hooks: DragWatchHooks,
  ) {
    this.source = source;
    this.drop = drop;
    this.track(drop);
    addEventListener("pointerdown", this.down, true);
    addEventListener("pointerup", this.up, true);
    addEventListener("pointercancel", this.up, true);
    this.observer = new MutationObserver(this.changed);
    this.observer.observe(document.documentElement, { subtree: true, childList: true });
  }

  /** Between pressing the item and the end of the check after releasing it. */
  get busy(): boolean {
    return this.pressed || this.settling;
  }

  /** The destination currently checked (null when none could be found). */
  destination(): Element | null {
    if (!liveRect(this.drop)) {
      const found = this.hooks.findDrop(this.source);
      if (found) {
        this.drop = found;
        this.track(found);
      }
    }
    return this.drop?.isConnected ? this.drop : null;
  }

  /** Follow a different item, such as the loose copy the visitor dropped beside the target. */
  retarget(source: Element): void {
    this.source = source;
  }

  stop(): void {
    if (this.stopped) return;
    this.stopped = true;
    this.pressed = false;
    this.settling = false;
    clearTimeout(this.settleTimer);
    clearTimeout(this.pressTimer);
    clearTimeout(this.trailing);
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    removeEventListener("pointerdown", this.down, true);
    removeEventListener("pointerup", this.up, true);
    removeEventListener("pointercancel", this.up, true);
  }

  private track(drop: Element | null) {
    if (drop && !this.baseline.has(drop)) this.baseline.set(drop, this.count(drop));
  }

  /**
   * Copies at the destination: inside it, or holding it. An editor nests a block under the one
   * placed just before it, so "drop it before X" leaves the new copy around X, not inside it.
   */
  private atDestination(drop: Element): Element[] {
    const around = this.hooks
      .matching(document)
      .filter((element) => element !== drop && element.contains(drop));
    return [...this.hooks.matching(drop), ...around];
  }

  private count(drop: Element): number {
    return this.atDestination(drop).length;
  }

  /** The destination holds more items than before the drag. Items taken out lower the bar. */
  landed(): boolean {
    const drop = this.destination();
    if (!drop) return false;
    const count = this.count(drop);
    const before = this.baseline.get(drop) ?? count;
    if (count > before) return true;
    this.baseline.set(drop, Math.min(before, count));
    return false;
  }

  private readonly down = (event: PointerEvent) => {
    if (this.stopped || event.button !== 0) return;
    const items = new Set(this.hooks.matching(document));
    const path = event.composedPath();
    const onSource = path.includes(this.source);
    if (!onSource && !path.some((node) => node instanceof Element && items.has(node))) return;
    this.pressed = true;
    clearTimeout(this.pressTimer);
    this.pressTimer = window.setTimeout(this.up, PRESS_LIMIT_MS);
    // A release still being checked keeps its own starting point.
    if (this.settling) return;
    this.before = items;
    this.startRect = onSource ? liveRect(this.source) : null;
    const drop = this.destination();
    if (drop) this.baseline.set(drop, this.count(drop));
  };

  private readonly up = () => {
    clearTimeout(this.pressTimer);
    if (!this.pressed || this.stopped) return;
    this.pressed = false;
    if (this.settling) return;
    this.settling = true;
    const deadline = performance.now() + SETTLE_MS;
    const tick = () => {
      this.settleTimer = 0;
      if (this.stopped) return;
      if (this.landed()) return this.finish();
      if (performance.now() < deadline) {
        this.settleTimer = window.setTimeout(tick, TICK_MS);
        return;
      }
      this.settling = false;
      this.missed();
    };
    this.settleTimer = window.setTimeout(tick, TICK_MS / 2);
  };

  /** Page changes: check right away while settling, and now and then otherwise. */
  private readonly changed = () => {
    if (this.frame || this.stopped || this.pressed) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      if (this.stopped || this.pressed) return;
      const now = performance.now();
      if (!this.settling && now - this.lastPassive < PASSIVE_MS) {
        if (!this.trailing)
          this.trailing = window.setTimeout(() => {
            this.trailing = 0;
            this.changed();
          }, PASSIVE_MS);
        return;
      }
      this.lastPassive = now;
      if (this.landed()) this.finish();
    });
  };

  private finish() {
    const drop = this.destination();
    const placed =
      (drop && this.atDestination(drop).find((element) => !this.before.has(element))) ??
      (drop?.contains(this.source) ? this.source : null);
    this.stop();
    this.hooks.onDone(placed);
  }

  private missed() {
    const loose = this.looseItem();
    // Without a destination to check, a new copy anywhere is the best evidence of the drag.
    if (loose && !this.destination()) return this.finish();
    if (loose) this.hooks.onLoose(loose);
    else this.hooks.onMiss();
  }

  private looseItem(): Element | null {
    const drop = this.destination();
    const fresh = this.hooks
      .matching(document)
      .filter((element) => !this.before.has(element) && !drop?.contains(element) && liveRect(element));
    if (fresh.length) return fresh[fresh.length - 1]!;
    const start = this.startRect;
    const now = liveRect(this.source);
    if (!start || !now || drop?.contains(this.source)) return null;
    return Math.hypot(now.left - start.left, now.top - start.top) > MOVED_PX ? this.source : null;
  }
}
