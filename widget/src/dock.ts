import { isInteractive } from "./accessible";

/** The host page's own controls, which the launcher and command bar must leave uncovered. */
const CONTROL_SELECTOR =
  "a[href],button,input,select,textarea,summary,[contenteditable=true],[role=menuitem],[role=option],[role=treeitem],[role=gridcell],[role=spinbutton]";
/** Candidates for controls: native ones and anything with a role (isInteractive decides). */
const CANDIDATE_SELECTOR = `${CONTROL_SELECTOR},[role]`;
/** Things a visitor watches: a simulator, a preview, a video. */
const MEDIA_SELECTOR = "svg,canvas,img,video";
/** Media smaller than this is decoration (icons), not something to keep in view. */
const MEDIA_MIN_PX = 120;
/** Space kept between the widget and a control it moved above. */
const GAP = 8;
/** Moves per candidate spot before trying the next one. */
const MAX_MOVES = 8;

export interface Area {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface DockBox {
  /** The widget's footprint: the launcher, or the command bar and status pill. */
  width: number;
  height: number;
  /** Distance from the right and bottom edges at the default spot. */
  margin: number;
}

/** A host control or large media item on screen, which the widget should leave visible. */
export interface Obstacle {
  element: Element;
  rect: DOMRect;
}

const overlaps = (a: Area, b: Area) =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/** Huge elements (a canvas-sized workspace, a page background) are surfaces, not things to avoid. */
const isHuge = (rect: DOMRect) => rect.width * rect.height >= (innerWidth * innerHeight) / 4;

/** A clickable host element. */
function isHostControl(element: Element): boolean {
  if (!isInteractive(element) && !element.matches(CONTROL_SELECTOR)) return false;
  return !element.closest("[inert],[aria-hidden=true]");
}

/** Outermost media only (an svg inside an svg is part of the same picture). */
function isMedia(element: Element): boolean {
  if (element.tagName.toLowerCase() === "svg" && element.parentElement?.closest("svg")) return false;
  return !element.closest("[inert],[aria-hidden=true]");
}

/**
 * Host controls on screen and, with media, large images, canvases, videos and SVGs. Ami's own
 * nodes, hidden elements and huge surfaces are left out.
 */
export function hostObstacles(isOwn: (node: Node) => boolean, media = false): Obstacle[] {
  const view: Area = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
  const found: Obstacle[] = [];
  const add = (element: Element, keep: (element: Element, rect: DOMRect) => boolean) => {
    if (isOwn(element)) return;
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0 || isHuge(rect) || !overlaps(rect, view)) return;
    if (keep(element, rect)) found.push({ element, rect });
  };
  for (const element of document.querySelectorAll(CANDIDATE_SELECTOR)) add(element, isHostControl);
  if (media)
    for (const element of document.querySelectorAll(MEDIA_SELECTOR))
      add(element, (node, rect) => rect.width >= MEDIA_MIN_PX && rect.height >= MEDIA_MIN_PX && isMedia(node));
  return found;
}

/**
 * The obstacles an area would cover: those overlapping it that are really visible there, i.e. the
 * topmost host element at the middle of the overlap is the obstacle or inside it.
 */
export function obstaclesUnder(
  area: Area,
  obstacles: Obstacle[],
  isOwn: (node: Node) => boolean,
): Obstacle[] {
  return obstacles.filter(({ element, rect }) => {
    if (!overlaps(rect, area)) return false;
    const x = (Math.max(rect.left, area.left) + Math.min(rect.right, area.right)) / 2;
    const y = (Math.max(rect.top, area.top) + Math.min(rect.bottom, area.bottom)) / 2;
    for (const hit of document.elementsFromPoint(x, y)) {
      if (isOwn(hit)) continue;
      return hit === element || element.contains(hit);
    }
    return false;
  });
}

/** Rects of the host controls visible under an area. */
export function controlsUnder(area: Area, isOwn: (node: Node) => boolean): DOMRect[] {
  return obstaclesUnder(area, hostObstacles(isOwn), isOwn).map(({ rect }) => rect);
}

/**
 * Bottom offset for a box docked at the right edge that leaves the host page's controls (undo and
 * zoom buttons, chat bubbles, cookie bars) uncovered: bottom-right first, moving up above any control
 * under it; then right-middle; the default spot when nothing fits on screen.
 */
export function dockBottom(box: DockBox, isOwn: (node: Node) => boolean): number {
  const width = document.documentElement.clientWidth || innerWidth;
  const height = innerHeight;
  const right = width - box.margin;
  const left = Math.max(0, right - box.width);
  const middle = Math.round((height - box.height) / 2);
  const obstacles = hostObstacles(isOwn);
  for (const start of [box.margin, middle]) {
    let bottom = start;
    for (let move = 0; move < MAX_MOVES && bottom + box.height <= height - box.margin; move += 1) {
      const top = height - bottom - box.height;
      const controls = obstaclesUnder({ left, right, top, bottom: height - bottom }, obstacles, isOwn);
      if (!controls.length) return bottom;
      // Above the topmost control under the widget; the next pass checks what is there.
      const highest = Math.min(...controls.map(({ rect }) => rect.top));
      bottom = Math.max(bottom + 1, Math.ceil(height - highest + GAP));
    }
  }
  return box.margin;
}

/** Overlap area of a box (grown by margin) with highlighted rects. */
export function overlapArea(area: Area, targets: Area[], margin: number): number {
  return targets.reduce((sum, target) => {
    const width = Math.min(area.right + margin, target.right) - Math.max(area.left - margin, target.left);
    const height = Math.min(area.bottom + margin, target.bottom) - Math.max(area.top - margin, target.top);
    return sum + (width > 0 && height > 0 ? width * height : 0);
  }, 0);
}

/**
 * Index of the best place for the panel among candidate areas (right first): no overlap with the
 * highlighted targets and the fewest host controls and media covered; when every place overlaps a
 * target, the smallest overlap. Ties keep the earlier candidate.
 */
export function pickSide(
  areas: Area[],
  targets: Area[],
  isOwn: (node: Node) => boolean,
  margin = 4,
): number {
  const obstacles = hostObstacles(isOwn, true);
  const scores = areas.map((area) => ({
    overlap: overlapArea(area, targets, margin),
    covered: obstaclesUnder(area, obstacles, isOwn).length,
  }));
  const clear = scores.some((score) => score.overlap === 0);
  let best = 0;
  scores.forEach((score, index) => {
    const current = scores[best]!;
    const better = clear
      ? score.overlap === 0 && (current.overlap > 0 || score.covered < current.covered)
      : score.overlap < current.overlap;
    if (better) best = index;
  });
  return best;
}
