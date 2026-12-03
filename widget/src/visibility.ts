/**
 * Whether a target can really be seen where its rect says. A block below the visible part of a
 * scrolling panel (an SVG flyout that scrolls with the wheel, where scrollIntoView does nothing)
 * still reports its real coordinates; ringing them would circle whatever happens to be drawn there.
 */

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

/** Which way to scroll the panel to bring the target in. */
export type ScrollSide = "up" | "down" | "left" | "right";

/** A target hidden by a scrolling ancestor: the band along that ancestor's near edge, and the side. */
export interface Clip {
  band: Rect;
  side: ScrollSide;
}

/** How tall (or wide) the ringed band along a clipping panel's edge is. */
const BAND = 40;

/**
 * The viewport rect of a live, laid-out element; null when it is detached or has no size, so a
 * vanished target is never drawn at the page's top-left corner.
 */
export function liveRect(element: Element | null): DOMRect | null {
  if (!element?.isConnected) return null;
  const rect = shapeOf(element).getBoundingClientRect();
  return rect.width > 0 && rect.height > 0 ? rect : null;
}

/**
 * The part of an element that is its own outline. An SVG group drawn as one shape (a code block)
 * also holds the groups stacked under it; its first path is the block itself, so the ring circles
 * that block rather than everything below it.
 */
function shapeOf(element: Element): Element {
  if (!(element instanceof SVGGElement) || !element.querySelector("g[aria-label], g[role]")) return element;
  const first = element.firstElementChild;
  if (!(first instanceof SVGPathElement)) return element;
  const box = first.getBoundingClientRect();
  return box.width > 0 && box.height > 0 ? first : element;
}

const rect = (left: number, top: number, right: number, bottom: number): Rect => ({
  left,
  top,
  right,
  bottom,
  width: right - left,
  height: bottom - top,
});

const viewport = (): Rect => rect(0, 0, innerWidth, innerHeight);

const intersection = (a: Rect, b: Rect): Rect | null => {
  const box = rect(
    Math.max(a.left, b.left),
    Math.max(a.top, b.top),
    Math.min(a.right, b.right),
    Math.min(a.bottom, b.bottom),
  );
  return box.width > 0 && box.height > 0 ? box : null;
};

const contains = (outer: Rect, inner: Rect) =>
  outer.left <= inner.left + 0.5 &&
  outer.top <= inner.top + 0.5 &&
  outer.right >= inner.right - 0.5 &&
  outer.bottom >= inner.bottom - 0.5;

/**
 * True when, at one of a few points inside the target's on-screen part, the topmost element (other
 * than Ami's own) is the target or inside it.
 */
export function reachable(element: Element, box: Rect, isOwn: (node: Node) => boolean): boolean {
  const shown = intersection(box, viewport());
  if (!shown) return false;
  const points = [
    [0.5, 0.5],
    [0.25, 0.25],
    [0.75, 0.25],
    [0.25, 0.75],
    [0.75, 0.75],
  ] as const;
  return points.some(([fx, fy]) => {
    const x = shown.left + shown.width * fx;
    const y = shown.top + shown.height * fy;
    for (const hit of document.elementsFromPoint(x, y)) {
      if (isOwn(hit)) continue;
      return hit === element || element.contains(hit);
    }
    return false;
  });
}

/** An element that cuts off what overflows it: a scroll container, or an SVG viewport. */
function clipsChildren(element: Element): boolean {
  const style = getComputedStyle(element);
  return [style.overflow, style.overflowX, style.overflowY].some(
    (value) => !!value && value !== "visible",
  );
}

/**
 * In a panel that is closed rather than scrolled: a clipping ancestor smaller than the item that
 * doesn't overlap it at all (a toolbox flyout collapsed to a strip, an accordion at zero height).
 * Such an item can't be scrolled into view; it is hidden until the panel opens.
 */
export function inClosedPanel(element: Element, box: Rect): boolean {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (parent === document.body || parent === document.documentElement) return false;
    const panel = parent.getBoundingClientRect();
    if (contains(panel, box) || !clipsChildren(parent)) continue;
    const apart = !intersection(panel, box);
    if (apart && (panel.width < box.width || panel.height < box.height)) return true;
    // Far narrower (or shorter) than its own item: collapsed to a strip, not a scrolling panel,
    // which is always at least as wide as what it scrolls. Scrolling can't reveal anything there.
    if (panel.width < box.width / 2 || panel.height < box.height / 2) return true;
  }
  return false;
}

/**
 * The scrolling panel hiding a target that can't be reached on screen: the nearest clipping
 * ancestor whose rect doesn't contain the target's but is on screen. Null when nothing clips it
 * (it is merely covered by something, or off the page, and is ringed as usual).
 */
export function clipOf(element: Element, box: Rect): Clip | null {
  const view = viewport();
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (parent === document.body || parent === document.documentElement) return null;
    const panel = parent.getBoundingClientRect();
    if (panel.width <= 0 || panel.height <= 0 || contains(panel, box)) continue;
    const onScreen = intersection(panel, view);
    if (!onScreen || !clipsChildren(parent)) continue;
    const overflow: [ScrollSide, number][] = [
      ["down", box.bottom - panel.bottom],
      ["up", panel.top - box.top],
      ["right", box.right - panel.right],
      ["left", panel.left - box.left],
    ];
    const [side] = overflow.reduce((best, next) => (next[1] > best[1] ? next : best));
    const band = Math.min(BAND, side === "up" || side === "down" ? onScreen.height : onScreen.width);
    const { left, top, right, bottom } = onScreen;
    if (side === "down") return { side, band: rect(left, bottom - band, right, bottom) };
    if (side === "up") return { side, band: rect(left, top, right, top + band) };
    if (side === "right") return { side, band: rect(right - band, top, right, bottom) };
    return { side, band: rect(left, top, left + band, bottom) };
  }
  return null;
}

/** The clip hiding a target right now, or null when it can be seen (or isn't clipped at all). */
export function hiddenBy(
  element: Element,
  box: Rect,
  isOwn: (node: Node) => boolean,
): Clip | null {
  return reachable(element, box, isOwn) ? null : clipOf(element, box);
}
