/**
 * Right-click menus, as in the reference editor.
 * Workspace: Add Comment, Paste, Delete All Blocks, Format Code, Collapse Blocks,
 * Expand Blocks, Snapshot. Block: Duplicate, Add Comment, Delete Block, Help.
 * Editor-specific actions are looked up per workspace, so the items are registered once.
 */
import * as Blockly from "blockly/core";

export interface EditorMenuActions {
  formatCode(): void;
  /** Deletes every block, asking first when there are more than three. */
  requestDeleteAll(): void;
  snapshot(): void;
  showHelp(block: Blockly.BlockSvg): void;
}

const actions = new WeakMap<Blockly.WorkspaceSvg, EditorMenuActions>();

function actionsFor(scope: Blockly.ContextMenuRegistry.Scope): EditorMenuActions | undefined {
  const ws = scope.workspace ?? scope.block?.workspace;
  if (!ws) return undefined;
  return actions.get(ws.isFlyout && ws.targetWorkspace ? ws.targetWorkspace : ws);
}

/** Top blocks that would be deleted by "Delete All Blocks" (shadows excluded). */
export function deletableBlockCount(ws: Blockly.WorkspaceSvg): number {
  return ws.getAllBlocks(false).filter((b) => b.isDeletable() && !b.isShadow()).length;
}

const WS = Blockly.ContextMenuRegistry.ScopeType.WORKSPACE;
const BLOCK = Blockly.ContextMenuRegistry.ScopeType.BLOCK;

function replace(item: Blockly.ContextMenuRegistry.RegistryItem): void {
  const registry = Blockly.ContextMenuRegistry.registry;
  if (registry.getItem(item.id)) registry.unregister(item.id);
  registry.register(item);
}

function remove(id: string): void {
  const registry = Blockly.ContextMenuRegistry.registry;
  if (registry.getItem(id)) registry.unregister(id);
}

function reweight(id: string, weight: number): void {
  const item = Blockly.ContextMenuRegistry.registry.getItem(id);
  if (item) item.weight = weight;
}

let registered = false;

function registerItems(): void {
  if (registered) return;
  registered = true;

  // Workspace menu (the reference menu has no Undo/Redo rows; the bottom bar and shortcuts do that).
  if (!Blockly.ContextMenuRegistry.registry.getItem("commentCreate")) Blockly.ContextMenuItems.registerCommentOptions();
  remove("undoWorkspace");
  remove("redoWorkspace");
  reweight("commentCreate", 3);
  replace({
    id: "cbPaste",
    scopeType: WS,
    weight: 4,
    displayText: () => "Paste",
    associatedKeyboardShortcut: "paste",
    preconditionFn: (scope) => {
      const data = Blockly.clipboard.getLastCopiedData();
      return data && scope.workspace && !scope.workspace.isFlyout ? "enabled" : "disabled";
    },
    callback: (scope, _open, _select, location) => {
      const ws = scope.workspace;
      const data = Blockly.clipboard.getLastCopiedData();
      if (!ws || !data) return;
      const point = Blockly.utils.svgMath.screenToWsCoordinates(ws, new Blockly.utils.Coordinate(location.x, location.y));
      Blockly.clipboard.paste(data, ws, point);
    },
  });
  remove("workspaceDelete");
  replace({
    id: "cbDeleteAll",
    scopeType: WS,
    weight: 5,
    displayText: () => "Delete All Blocks",
    preconditionFn: (scope) => (scope.workspace && deletableBlockCount(scope.workspace) > 0 ? "enabled" : "disabled"),
    callback: (scope) => {
      scope.workspace?.cancelCurrentGesture();
      actionsFor(scope)?.requestDeleteAll();
    },
  });
  remove("cleanWorkspace");
  replace({
    id: "cbFormatCode",
    scopeType: WS,
    weight: 6,
    displayText: () => "Format Code",
    preconditionFn: (scope) => (scope.workspace && scope.workspace.getTopBlocks(false).length > 0 ? "enabled" : "disabled"),
    callback: (scope) => actionsFor(scope)?.formatCode(),
  });
  reweight("collapseWorkspace", 7);
  reweight("expandWorkspace", 8);
  replace({
    id: "cbSnapshot",
    scopeType: WS,
    weight: 9,
    displayText: () => "Snapshot",
    preconditionFn: (scope) => (scope.workspace && scope.workspace.getTopBlocks(false).length > 0 ? "enabled" : "disabled"),
    callback: (scope) => actionsFor(scope)?.snapshot(),
  });

  // Block menu.
  reweight("blockDuplicate", 1);
  reweight("blockComment", 2);
  reweight("blockDelete", 3);
  // Count only the blocks a person placed: shadow values (the white number pills) don't count.
  const deleteItem = Blockly.ContextMenuRegistry.registry.getItem("blockDelete");
  if (deleteItem) {
    deleteItem.displayText = (scope: Blockly.ContextMenuRegistry.Scope) => {
      const block = scope.block;
      if (!block) return Blockly.Msg["DELETE_BLOCK"] ?? "Delete Block";
      const real = (b: Blockly.Block) => b.getDescendants(false).filter((d) => !d.isShadow()).length;
      const next = block.getNextBlock();
      const count = real(block) - (next ? real(next) : 0);
      return count <= 1 ? (Blockly.Msg["DELETE_BLOCK"] ?? "Delete Block") : (Blockly.Msg["DELETE_X_BLOCKS"] ?? "Delete %1 Blocks").replace("%1", String(count));
    };
  }
  remove("blockInline");
  remove("blockCollapseExpand");
  remove("blockDisable");
  remove("blockHelp");
  replace({
    id: "cbBlockHelp",
    scopeType: BLOCK,
    weight: 4,
    displayText: () => Blockly.Msg["HELP"] ?? "Help",
    preconditionFn: (scope) => (scope.block ? "enabled" : "hidden"),
    callback: (scope) => {
      if (scope.block) actionsFor(scope)?.showHelp(scope.block);
    },
  });
}

/** Connects a workspace to the editor actions its menus use. */
export function attachContextMenus(ws: Blockly.WorkspaceSvg, editorActions: EditorMenuActions): () => void {
  registerItems();
  actions.set(ws, editorActions);
  return () => {
    actions.delete(ws);
  };
}
