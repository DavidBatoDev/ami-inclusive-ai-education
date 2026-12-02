/**
 * The blocks editor: a Blockly workspace set up like the micro:bit editor (dark auto-closing
 * flyout driven by the HTML toolbox, delete-by-dropping on the toolbox, reference-editor menus and
 * dialogs, faded orphan blocks, accessible block labels).
 */
import * as Blockly from "blockly/core";
import type { CategoryId } from "../contracts";
import { blocksToPy, blocksToTs } from "../lang";
import { toast } from "../ui";
import { blockText, watchBlockLabels } from "./a11y";
import { getBlockSpec } from "./catalog";
import { getCategory } from "./categories";
import { attachContextMenus, deletableBlockCount } from "./contextMenu";
import { confirmDialog, disposeDialogs, promptFunction, promptVariableName, showBlockHelp } from "./dialogs";
import { CodebitFlyout, categoryContents, registerFlyout, searchContents } from "./flyout";
import { registerBlocks } from "./register";
import { RENDERER_NAME } from "./renderer";
import { downloadBlocksSnapshot } from "./snapshot";
import { GRID_COLOUR, GRID_LENGTH, GRID_SPACING, START_SCALE, getTheme } from "./theme";
import "./blockly.css";

/** What the flyout currently shows. */
export type OpenFlyout = { kind: "category"; id: CategoryId } | { kind: "search"; query: string };

export interface BlocksEditor {
  workspace: Blockly.WorkspaceSvg;
  /**
   * Replaces the workspace; null loads the default program ("on start" + "forever").
   * `layout: true` lays the stacks out like "Format Code" (used for code converted from text).
   */
  load(state: unknown | null, options?: { layout?: boolean }): void;
  /** Blockly JSON state. */
  save(): unknown;
  toTypeScript(): string;
  toPython(): string;
  undo(): void;
  redo(): void;
  canUndo(): boolean;
  canRedo(): boolean;
  zoomIn(): void;
  zoomOut(): void;
  /** Shows that category's flyout; null closes the flyout. */
  openCategory(id: CategoryId | null): void;
  /** Shows the "Search" flyout with every block matching the query (empty query closes it). */
  showSearch(query: string): void;
  closeFlyout(): void;
  /** Call after layout changes. */
  resize(): void;
  /** Fires on every change to the program (never for UI-only events or flyout changes). */
  onChange(cb: () => void): () => void;
  onUndoStackChange(cb: () => void): () => void;
  deleteAll(): void;
  formatCode(): void;
  dispose(): void;
  /** The flyout's current content, or null when it is closed. */
  getOpenFlyout(): OpenFlyout | null;
  /** Fires whenever the flyout opens, changes or closes. */
  onFlyoutChange(cb: (open: OpenFlyout | null) => void): () => void;
}

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

/** Distance, in pixels, from the workspace's top-left corner to the first block. */
const EDGE_PX = 38;
/** Gap between stacks laid out by "Format Code", in workspace units. */
const FORMAT_GAP = 46;
const DELETE_AREA_ID = "codebitToolboxDeleteArea";
const TOOLBOX_ID = "toolbox";
const DROP_DELETE_ATTR = "data-drop-delete";
const SVG_NS = "http://www.w3.org/2000/svg";

/** The default program, positioned like the reference editor (on start, then forever). */
function defaultState(): Record<string, unknown> {
  return {
    blocks: {
      languageVersion: 0,
      blocks: [
        { type: "basic_on_start", x: 0, y: 0 },
        { type: "basic_forever", x: 206, y: 0 },
      ],
    },
  };
}

/** Event blocks, "on start", "forever" and function definitions: code outside them never runs. */
function isContainer(type: string): boolean {
  return getBlockSpec(type)?.topLevel === true;
}

/* ------------------------------------------------------------------ */
/* Delete area over the HTML toolbox                                   */
/* ------------------------------------------------------------------ */

/**
 * Dropping a block on the toolbox deletes it. The toolbox is outside Blockly's DOM, so it is
 * registered as a delete area by its screen rectangle.
 *
 * The open flyout is deliberately not part of the area: every drag closes the flyout, so where it
 * was is workspace by the time the block is dropped. Blockly caches drag-target rectangles and our
 * close-on-drag runs from an (asynchronous) event, so including the flyout made blocks dragged out
 * of it, and dropped just right of the toolbox, vanish.
 */
class ToolboxDeleteArea extends Blockly.DeleteArea {
  override id = DELETE_AREA_ID;

  override getClientRect(): Blockly.utils.Rect | null {
    const toolbox = document.getElementById(TOOLBOX_ID);
    if (!toolbox || toolbox.getClientRects().length === 0) return null;
    const r = toolbox.getBoundingClientRect();
    return new Blockly.utils.Rect(r.top, r.bottom, r.left, r.right);
  }

  override onDragEnter(dragElement: Blockly.IDraggable): void {
    super.onDragEnter(dragElement);
    this.setHighlight(this.wouldDelete_);
  }

  override onDragOver(dragElement: Blockly.IDraggable): void {
    super.onDragOver(dragElement);
    this.setHighlight(this.wouldDelete_);
  }

  override onDragExit(dragElement: Blockly.IDraggable): void {
    super.onDragExit(dragElement);
    this.setHighlight(false);
  }

  override onDrop(dragElement: Blockly.IDraggable): void {
    super.onDrop(dragElement);
    this.setHighlight(false);
  }

  setHighlight(on: boolean): void {
    const toolbox = document.getElementById(TOOLBOX_ID);
    if (!toolbox) return;
    if (on) toolbox.setAttribute(DROP_DELETE_ATTR, "true");
    else toolbox.removeAttribute(DROP_DELETE_ATTR);
  }
}

/* ------------------------------------------------------------------ */
/* Orphan blocks                                                       */
/* ------------------------------------------------------------------ */

let orphanDefsCount = 0;

function svgChild<K extends keyof SVGElementTagNameMap>(
  parent: Element,
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, String(value));
  parent.appendChild(el);
  return el;
}

/**
 * Adds the hatch mask used for blocks outside any event (faded, with diagonal stripes in the
 * block's own colour) and exposes it to CSS as --cb-orphan-mask.
 */
function installOrphanMask(workspace: Blockly.WorkspaceSvg): void {
  const svg = workspace.getParentSvg();
  let defs = svg.querySelector("defs");
  if (!defs) {
    defs = document.createElementNS(SVG_NS, "defs");
    svg.insertBefore(defs, svg.firstChild);
  }
  const suffix = ++orphanDefsCount;
  const patternId = `cbOrphanStripes${suffix}`;
  const maskId = `cbOrphanMask${suffix}`;
  const pattern = svgChild(defs, "pattern", {
    id: patternId,
    patternUnits: "userSpaceOnUse",
    width: 8,
    height: 8,
    patternTransform: "rotate(45)",
  });
  svgChild(pattern, "rect", { width: 8, height: 8, fill: "#fff", "fill-opacity": 0.42 });
  svgChild(pattern, "rect", { width: 3, height: 8, fill: "#fff", "fill-opacity": 0.8 });
  const mask = svgChild(defs, "mask", { id: maskId, maskUnits: "userSpaceOnUse", x: -1e6, y: -1e6, width: 2e6, height: 2e6 });
  mask.style.setProperty("mask-type", "alpha");
  svgChild(mask, "rect", { x: -1e6, y: -1e6, width: 2e6, height: 2e6, fill: `url(#${patternId})` });
  workspace.getInjectionDiv().style.setProperty("--cb-orphan-mask", `url(#${maskId})`);
}

/** Marks every stack that is not inside an event, "on start", "forever" or a function. */
function markOrphans(workspace: Blockly.WorkspaceSvg): void {
  for (const block of workspace.getAllBlocks(false)) {
    if (block.isInsertionMarker() || block.isDisposed()) continue;
    const isRoot = !block.getParent();
    const root = block.getSvgRoot();
    if (isRoot && root.classList.contains("blocklyDragging")) continue;
    const orphan = isRoot && !isContainer(block.type);
    if (orphan) block.addClass("cbOrphan");
    else block.removeClass("cbOrphan");
  }
}

/* ------------------------------------------------------------------ */
/* Drop over a block = put it inside                                   */
/* ------------------------------------------------------------------ */

/** Share of the dropped block that must lie over a container block to go inside it. */
const SLOT_OVERLAP = 0.35;

function rectArea(r: Blockly.utils.Rect): number {
  return Math.max(0, r.right - r.left) * Math.max(0, r.bottom - r.top);
}

function overlapArea(a: Blockly.utils.Rect, b: Blockly.utils.Rect): number {
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return w > 0 && h > 0 ? w * h : 0;
}

/**
 * A statement block dropped loose but mostly on top of a block with a slot (forever, on start,
 * if, repeat…) goes inside it, at the end of what is already there. Snapping alone needs the
 * dragged block's top notch next to the slot; beginners drop the whole block on the container
 * and expect it to attach.
 */
function snapIntoOverlappedSlot(workspace: Blockly.WorkspaceSvg, blockId: string, group: string): void {
  const block = workspace.getBlockById(blockId) as Blockly.BlockSvg | null;
  if (!block || block.isDisposed() || block.getParent() || !block.previousConnection || block.previousConnection.isConnected()) return;
  const dropped = block.getBoundingRectangleWithoutChildren();
  const area = rectArea(dropped);
  if (!area) return;
  const dragged = new Set(block.getDescendants(false).map((b) => b.id));
  let best: { input: Blockly.Input; overlap: number; depth: number } | null = null;
  for (const candidate of workspace.getAllBlocks(false)) {
    if (dragged.has(candidate.id) || candidate.isShadow() || !candidate.isEnabled()) continue;
    const overlap = overlapArea(dropped, candidate.getBoundingRectangle());
    if (overlap / area < SLOT_OVERLAP) continue;
    const input = candidate.inputList.find((i) => i.type === Blockly.inputs.inputTypes.STATEMENT && i.connection);
    if (!input) continue;
    // Prefer the innermost container (an "if" inside "forever"), then the biggest overlap.
    let depth = 0;
    for (let p = candidate.getSurroundParent(); p; p = p.getSurroundParent()) depth++;
    if (!best || depth > best.depth || (depth === best.depth && overlap > best.overlap)) best = { input, overlap, depth };
  }
  if (!best) return;
  // At the end of the slot's stack, so blocks already inside keep their order.
  let target = best.input.connection!;
  for (let child = target.targetBlock(); child; child = child.getNextBlock()) {
    if (!child.nextConnection) return;
    target = child.nextConnection;
  }
  if (!workspace.connectionChecker.canConnect(block.previousConnection, target, false)) return;
  const previous = Blockly.Events.getGroup();
  Blockly.Events.setGroup(group || true);
  try {
    target.connect(block.previousConnection);
  } finally {
    Blockly.Events.setGroup(previous);
  }
}

/* ------------------------------------------------------------------ */
/* Editor                                                              */
/* ------------------------------------------------------------------ */

/** Creates the blocks editor inside `host` (which must be in the document). */
export function createBlocksEditor(host: HTMLElement): BlocksEditor {
  registerBlocks();
  registerFlyout();
  host.classList.add("cb-blocks-host");
  // Forgiving snapping, like the reference editor: blocks connect from further away (Blockly's
  // defaults, 28/48, make beginners miss the notch).
  Blockly.config.snapRadius = 48;
  Blockly.config.connectingSnapRadius = 72;

  const workspace = Blockly.inject(host, {
    renderer: RENDERER_NAME,
    theme: getTheme(),
    toolbox: { kind: "flyoutToolbox", contents: [] },
    plugins: { [Blockly.registry.Type.FLYOUTS_VERTICAL_TOOLBOX.toString()]: CodebitFlyout },
    toolboxPosition: "start",
    horizontalLayout: false,
    grid: { spacing: GRID_SPACING, length: GRID_LENGTH, colour: GRID_COLOUR, snap: false },
    zoom: { controls: false, wheel: true, startScale: START_SCALE, maxScale: 3, minScale: 0.3, scaleSpeed: 1.2, pinch: true },
    move: { scrollbars: true, drag: true, wheel: true },
    trashcan: false,
    sounds: false,
    comments: true,
    collapse: true,
    disable: false,
    readOnly: false,
  });

  const ownFlyout = workspace.getFlyout(true);
  if (!(ownFlyout instanceof CodebitFlyout)) {
    workspace.dispose();
    throw new Error("The blocks editor flyout could not be created.");
  }
  const flyout = ownFlyout;
  flyout.setAutoClose(true);
  flyout.hide();

  let disposed = false;
  let open: OpenFlyout | null = null;
  let pendingInitialScroll = true;
  let orphanFrame = 0;
  let lastUndo = { canUndo: false, canRedo: false };

  const changeListeners = new Set<() => void>();
  const undoListeners = new Set<() => void>();
  const flyoutListeners = new Set<(open: OpenFlyout | null) => void>();

  /* ---------------- flyout ---------------- */

  const emitFlyout = () => {
    for (const cb of [...flyoutListeners]) cb(open);
  };

  const offVisibility = flyout.onVisibilityChange((visible) => {
    if (!visible) open = null;
    emitFlyout();
  });

  const showFlyout = (view: OpenFlyout, contents: Blockly.utils.toolbox.FlyoutItemInfoArray) => {
    Blockly.WidgetDiv.hide();
    Blockly.DropDownDiv.hideWithoutAnimation();
    open = view;
    try {
      flyout.show(contents);
    } catch (err) {
      open = null;
      flyout.hide();
      emitFlyout();
      throw err;
    }
    workspace.recordDragTargets();
  };

  const closeFlyout = () => {
    if (flyout.isVisible()) flyout.hide();
    else if (open) {
      open = null;
      emitFlyout();
    }
  };

  const openCategory = (id: CategoryId | null) => {
    if (disposed) return;
    if (id === null) {
      closeFlyout();
      return;
    }
    const info = getCategory(id);
    if (info.kind === "extensions" || info.kind === "advanced") {
      closeFlyout();
      return;
    }
    showFlyout({ kind: "category", id }, categoryContents(id, workspace));
  };

  const showSearch = (query: string) => {
    if (disposed) return;
    const q = query.trim();
    if (!q) {
      if (open?.kind === "search") closeFlyout();
      return;
    }
    showFlyout({ kind: "search", query: q }, searchContents(q));
  };

  /** Re-renders an open Variables flyout (its contents depend on the workspace's variables). */
  const refreshVariablesFlyout = () => {
    if (open?.kind === "category" && open.id === "variables" && flyout.isVisible()) {
      showFlyout(open, categoryContents("variables", workspace));
    }
  };

  /* ---------------- scrolling ---------------- */

  /** Scrolls so the top-left block sits EDGE_PX from the workspace's top-left corner. */
  const scrollToStart = () => {
    const view = workspace.getMetricsManager().getViewMetrics();
    if (view.width <= 0 || view.height <= 0) {
      pendingInitialScroll = true;
      return;
    }
    pendingInitialScroll = false;
    const box = workspace.getBlocksBoundingBox();
    const empty = workspace.getTopBlocks(false).length === 0;
    const left = empty ? 0 : box.left;
    const top = empty ? 0 : box.top;
    workspace.scroll(EDGE_PX - left * workspace.scale, EDGE_PX - top * workspace.scale);
  };

  /* ---------------- undo state ---------------- */

  const undoState = () => ({
    canUndo: workspace.getUndoStack().length > 0,
    canRedo: workspace.getRedoStack().length > 0,
  });

  const checkUndo = () => {
    if (disposed) return;
    const next = undoState();
    if (next.canUndo === lastUndo.canUndo && next.canRedo === lastUndo.canRedo) return;
    lastUndo = next;
    for (const cb of [...undoListeners]) cb();
  };

  /* ---------------- orphans ---------------- */

  installOrphanMask(workspace);

  const scheduleOrphans = () => {
    if (orphanFrame || disposed) return;
    orphanFrame = requestAnimationFrame(() => {
      orphanFrame = 0;
      if (!disposed) markOrphans(workspace);
    });
  };

  /* ---------------- workspace events ---------------- */

  const onWorkspaceEvent = (e: Blockly.Events.Abstract) => {
    if (disposed) return;
    if (e.type === Blockly.Events.BLOCK_DRAG) {
      const drag = e as Blockly.Events.BlockDrag;
      if (drag.isStart && flyout.isVisible()) {
        // A block dragged out of the flyout closes it, like the reference editor.
        flyout.hide();
        workspace.recordDragTargets();
      }
      if (!drag.isStart) {
        if (drag.blockId) snapIntoOverlappedSlot(workspace, drag.blockId, drag.group);
        scheduleOrphans();
      }
    }
    checkUndo();
    if (e.isUiEvent || e.type === Blockly.Events.FINISHED_LOADING) return;
    scheduleOrphans();
    if (e.type === Blockly.Events.VAR_CREATE || e.type === Blockly.Events.VAR_DELETE || e.type === Blockly.Events.VAR_RENAME) {
      queueMicrotask(refreshVariablesFlyout);
    }
    for (const cb of [...changeListeners]) cb();
  };
  workspace.addChangeListener(onWorkspaceEvent);

  /* ---------------- delete area ---------------- */

  const deleteArea = new ToolboxDeleteArea();
  workspace.getComponentManager().addComponent(
    {
      component: deleteArea,
      weight: 1,
      capabilities: [Blockly.ComponentManager.Capability.DELETE_AREA, Blockly.ComponentManager.Capability.DRAG_TARGET],
    },
    true,
  );
  workspace.recordDragTargets();

  /* ---------------- accessibility ---------------- */

  const stopLabels = watchBlockLabels(workspace, () => (flyout.isVisible() ? flyout.getWorkspace() : null));

  /* ---------------- load / save ---------------- */

  const load = (state: unknown | null, options?: { layout?: boolean }) => {
    if (disposed) return;
    const target = state ?? defaultState();
    if (!target || typeof target !== "object" || Array.isArray(target)) {
      throw new Error("The blocks could not be loaded: the saved state is not a Blockly workspace.");
    }
    closeFlyout();
    workspace.hideChaff();
    Blockly.Events.disable();
    try {
      Blockly.serialization.workspaces.load(target as Record<string, unknown>, workspace);
      if (options?.layout) {
        Blockly.renderManagement.triggerQueuedRenders(workspace);
        arrangeStacks();
      }
    } catch (err) {
      Blockly.utils.dom.stopTextWidthCache();
      throw err;
    } finally {
      workspace.setResizesEnabled(true);
      Blockly.Events.enable();
      Blockly.Events.setGroup(false);
      workspace.clearUndo();
      Blockly.renderManagement.triggerQueuedRenders(workspace);
      markOrphans(workspace);
      scrollToStart();
      checkUndo();
    }
  };

  const save = (): unknown => Blockly.serialization.workspaces.save(workspace);

  /* ---------------- editing commands ---------------- */

  const deleteAll = () => {
    if (disposed) return;
    closeFlyout();
    const blocks = workspace.getTopBlocks(false).filter((b) => b.isDeletable());
    if (blocks.length === 0) return;
    Blockly.Events.setGroup(true);
    try {
      for (const block of blocks) {
        if (!block.isDisposed()) block.dispose(false, true);
      }
    } finally {
      Blockly.Events.setGroup(false);
    }
  };

  /** Moves every top stack into rows, left to right, wrapping at the visible width. */
  function arrangeStacks(): void {
    const tops = workspace.getTopBlocks(true);
    if (tops.length === 0) return;
    const rank = (b: Blockly.BlockSvg) => (b.type === "basic_on_start" ? 0 : isContainer(b.type) ? 1 : 2);
    const ordered = tops
      .map((block, index) => ({ block, index }))
      .sort((a, b) => rank(a.block) - rank(b.block) || a.index - b.index)
      .map((entry) => entry.block);
    const view = workspace.getMetricsManager().getViewMetrics(true);
    const maxWidth = Math.max(view.width - (2 * EDGE_PX) / workspace.scale, 320);
    workspace.setResizesEnabled(false);
    try {
      let x = 0;
      let y = 0;
      let rowHeight = 0;
      for (const block of ordered) {
        const size = block.getHeightWidth();
        if (x > 0 && x + size.width > maxWidth) {
          x = 0;
          y += rowHeight + FORMAT_GAP;
          rowHeight = 0;
        }
        const pos = block.getRelativeToSurfaceXY();
        block.moveBy(x - pos.x, y - pos.y, ["cleanup"]);
        x += size.width + FORMAT_GAP;
        rowHeight = Math.max(rowHeight, size.height);
      }
    } finally {
      workspace.setResizesEnabled(true);
    }
  }

  /** "Format Code": stacks in rows, left to right, wrapping at the visible width. */
  const formatCode = () => {
    if (disposed) return;
    Blockly.renderManagement.triggerQueuedRenders(workspace);
    if (workspace.getTopBlocks(false).length === 0) return;
    workspace.hideChaff();
    Blockly.Events.setGroup(true);
    try {
      arrangeStacks();
    } finally {
      Blockly.Events.setGroup(false);
    }
    scrollToStart();
  };
  // Blockly's own "clean up" (keyboard shortcut) uses the same layout.
  workspace.cleanUp = formatCode;

  const requestDeleteAll = () => {
    const count = deletableBlockCount(workspace);
    if (count === 0) return;
    if (count <= 3) {
      deleteAll();
      return;
    }
    const message = (Blockly.Msg["DELETE_ALL_BLOCKS"] ?? "Delete all %1 blocks?").replace("%1", String(count));
    void confirmDialog({ title: "Delete All Blocks", message, confirmLabel: "Delete", danger: true }).then((ok) => {
      if (ok && !disposed) deleteAll();
    });
  };

  const snapshot = () => {
    downloadBlocksSnapshot(workspace)
      .then((saved) => {
        if (!saved) toast("There are no blocks to capture.", "info");
      })
      .catch(() => toast("The snapshot could not be created.", "warning"));
  };

  const showHelp = (block: Blockly.BlockSvg) => {
    const spec = getBlockSpec(block.type);
    const category = spec ? getCategory(spec.category) : null;
    const description = spec?.description || Blockly.Tooltip.getTooltipOfObject(block) || "No description is available for this block.";
    showBlockHelp(blockText(block), description, category?.name ?? "Blocks", category?.color ?? block.getColour());
  };

  const detachMenus = attachContextMenus(workspace, { formatCode, requestDeleteAll, snapshot, showHelp });

  /* ---------------- flyout buttons ---------------- */

  const createVariable = async () => {
    const taken = workspace
      .getVariableMap()
      .getAllVariables()
      .map((v) => v.getName());
    const name = await promptVariableName(taken);
    if (!name || disposed) return;
    workspace.getVariableMap().createVariable(name, "");
    // An open Variables flyout refreshes itself on the variable event; otherwise open it.
    if (!flyout.isVisible() || open?.kind !== "category" || open.id !== "variables") openCategory("variables");
  };

  /** Places a block below everything else, at the left of the visible area, and scrolls to it. */
  const placeNewBlock = (block: Blockly.BlockSvg) => {
    const view = workspace.getMetricsManager().getViewMetrics(true);
    const others = workspace.getTopBlocks(false).filter((b) => b !== block);
    const x = view.left + EDGE_PX / workspace.scale;
    const y = others.length === 0 ? view.top + EDGE_PX / workspace.scale : Math.max(...others.map((b) => b.getBoundingRectangle().bottom)) + FORMAT_GAP;
    const pos = block.getRelativeToSurfaceXY();
    block.moveBy(x - pos.x, y - pos.y, ["create"]);
    workspace.scrollBoundsIntoView(block.getBoundingRectangle(), EDGE_PX);
  };

  const createFunction = async () => {
    const [noReturn, withReturn] = Blockly.Procedures.allProcedures(workspace);
    const taken = [...noReturn, ...withReturn].map((p) => p[0]);
    const definition = await promptFunction(taken);
    if (!definition || disposed) return;
    closeFlyout();
    const map = workspace.getVariableMap();
    Blockly.Events.setGroup(true);
    try {
      const params = definition.params.map((p) => {
        const existing = map.getAllVariables().find((v) => v.getName() === p.name);
        const variable = existing ?? map.createVariable(p.name, p.type);
        return { name: variable.getName(), id: variable.getId(), type: p.type };
      });
      const state: Blockly.serialization.blocks.State = {
        type: "procedures_defnoreturn",
        fields: { NAME: definition.name },
      };
      if (params.length > 0) state.extraState = { params };
      const block = Blockly.serialization.blocks.append(state, workspace, { recordUndo: true }) as Blockly.BlockSvg;
      Blockly.renderManagement.triggerQueuedRenders(workspace);
      placeNewBlock(block);
      block.select();
    } finally {
      Blockly.Events.setGroup(false);
    }
  };

  workspace.registerButtonCallback("CREATE_VARIABLE", () => void createVariable());
  workspace.registerButtonCallback("CREATE_FUNCTION", () => void createFunction());

  /* ---------------- first program ---------------- */

  load(null);

  /* ---------------- API ---------------- */

  return {
    workspace,
    load,
    save,
    toTypeScript: () => blocksToTs(workspace),
    toPython: () => blocksToPy(workspace),
    undo: () => {
      if (disposed) return;
      closeFlyout();
      workspace.undo(false);
      checkUndo();
    },
    redo: () => {
      if (disposed) return;
      closeFlyout();
      workspace.undo(true);
      checkUndo();
    },
    canUndo: () => undoState().canUndo,
    canRedo: () => undoState().canRedo,
    zoomIn: () => {
      if (!disposed) workspace.zoomCenter(1);
    },
    zoomOut: () => {
      if (!disposed) workspace.zoomCenter(-1);
    },
    openCategory,
    showSearch,
    closeFlyout: () => {
      if (!disposed) closeFlyout();
    },
    resize: () => {
      if (disposed) return;
      Blockly.svgResize(workspace);
      if (pendingInitialScroll) scrollToStart();
    },
    onChange: (cb) => {
      changeListeners.add(cb);
      return () => changeListeners.delete(cb);
    },
    onUndoStackChange: (cb) => {
      undoListeners.add(cb);
      return () => undoListeners.delete(cb);
    },
    deleteAll,
    formatCode,
    getOpenFlyout: () => open,
    onFlyoutChange: (cb) => {
      flyoutListeners.add(cb);
      return () => flyoutListeners.delete(cb);
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      if (orphanFrame) cancelAnimationFrame(orphanFrame);
      orphanFrame = 0;
      changeListeners.clear();
      undoListeners.clear();
      flyoutListeners.clear();
      offVisibility();
      stopLabels();
      detachMenus();
      deleteArea.setHighlight(false);
      workspace.removeChangeListener(onWorkspaceEvent);
      workspace.getComponentManager().removeComponent(DELETE_AREA_ID);
      Blockly.WidgetDiv.hide();
      Blockly.DropDownDiv.hideWithoutAnimation();
      Blockly.Tooltip.hide();
      workspace.dispose();
      host.classList.remove("cb-blocks-host");
      disposeDialogs();
    },
  };
}
