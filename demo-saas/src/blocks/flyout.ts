/**
 * The dark category flyout: a Blockly vertical flyout owned by the workspace (no Blockly
 * toolbox), shown programmatically for a category or a search. It overlays the workspace's
 * left edge at full height with a flat dark background, a title row (category icon + name)
 * and dotted-underlined group headings, and closes itself when the workspace is clicked.
 */
import * as Blockly from "blockly/core";
import type { CategoryId, ShadowSpec } from "../contracts";
import { getCategory } from "./categories";
import {
  type CatalogBlockSpec,
  flyoutEntries,
  getBlockSpec,
  MAKE_FUNCTION_LABEL,
  MAKE_VARIABLE_LABEL,
  searchBlocks,
  splitPreset,
  BLOCKS,
} from "./catalog";
import { svgEl } from "./fields/shared";

export const FLYOUT_REGISTRY_NAME = "codebitFlyout";
export const TITLE_KIND = "cbtitle";
export const HEADING_KIND = "cbheading";
export const BUTTON_CLASS = "cbFlyoutButton";

/* Layout, in workspace units (the flyout uses the workspace scale, 0.9 by default). */
const MARGIN_LEFT = 16;
const MARGIN_RIGHT = 20;
const MARGIN_TOP = 12;
const MARGIN_BOTTOM = 24;
const GAP_AFTER_TITLE = 24;
const GAP_BEFORE_HEADING = 36;
const GAP_AFTER_HEADING = 22;
const GAP_BETWEEN_BLOCKS = 17;
const GAP_BETWEEN_REPORTERS = 10;
const GAP_AFTER_BUTTON = 24;
/** Minimum on-screen width of the flyout, in pixels. */
const MIN_WIDTH_PX = 232;

const TITLE_FONT = 24.5;
const TITLE_ICON = 24.5;
const HEADING_FONT = 15.5;

const SEARCH_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true">' +
  '<path fill-rule="evenodd" d="M8.5 2a6.5 6.5 0 0 1 5.17 10.44l4.2 4.2-1.24 1.24-4.2-4.2A6.5 6.5 0 1 1 8.5 2zm0 1.8a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4z"/></svg>';

type SeparatorAxisY = ConstructorParameters<typeof Blockly.FlyoutSeparator>[1];
const AXIS_Y = "y" as unknown as SeparatorAxisY;

function measureText(text: SVGTextElement, fallbackChars: number, fontSize: number): number {
  try {
    const width = text.getComputedTextLength();
    if (width > 0) return width;
  } catch {
    // Not rendered (hidden container): estimate below.
  }
  return fallbackChars * fontSize * 0.56;
}

/**
 * Base for the decorative flyout rows. They behave like separators for keyboard navigation
 * (never focused) but draw content and report their own size.
 */
abstract class DecorativeRow extends Blockly.FlyoutSeparator {
  protected readonly group: SVGGElement;
  protected rowWidth = 0;
  protected rowHeight = 0;
  private posX = 0;
  private posY = 0;

  constructor(workspace: Blockly.WorkspaceSvg, className: string) {
    super(0, AXIS_Y);
    this.group = svgEl("g", { class: className }, workspace.getCanvas());
    this.group.setAttribute("aria-hidden", "true");
  }

  override getBoundingRectangle(): Blockly.utils.Rect {
    return new Blockly.utils.Rect(this.posY, this.posY + this.rowHeight, this.posX, this.posX + this.rowWidth);
  }

  override moveBy(dx: number, dy: number): void {
    this.posX += dx;
    this.posY += dy;
    this.group.setAttribute("transform", `translate(${this.posX},${this.posY})`);
  }

  dispose(): void {
    this.group.remove();
  }
}

/** Category icon + name, white, at the top of the flyout. */
class FlyoutTitle extends DecorativeRow {
  constructor(workspace: Blockly.WorkspaceSvg, text: string, iconMarkup: string, colour: string) {
    super(workspace, "cbFlyoutTitle");
    let textX = 0;
    if (iconMarkup) {
      const parsed = new DOMParser().parseFromString(iconMarkup, "image/svg+xml").documentElement;
      if (parsed && parsed.nodeName.toLowerCase() === "svg") {
        const icon = document.importNode(parsed, true) as unknown as SVGSVGElement;
        icon.setAttribute("width", String(TITLE_ICON));
        icon.setAttribute("height", String(TITLE_ICON));
        icon.setAttribute("x", "0");
        icon.setAttribute("y", "0");
        icon.setAttribute("class", "cbFlyoutTitle__icon");
        icon.style.color = colour;
        this.group.appendChild(icon);
        textX = TITLE_ICON + 8;
      }
    }
    const label = svgEl(
      "text",
      { class: "cbFlyoutTitle__text", x: textX, y: TITLE_ICON / 2, "dominant-baseline": "central" },
      this.group,
    );
    label.textContent = text;
    this.rowWidth = textX + measureText(label, text.length, TITLE_FONT);
    this.rowHeight = TITLE_ICON;
  }
}

/** Group heading ("Melody", "Conditionals"): white bold text over a dotted underline. */
class FlyoutHeading extends DecorativeRow {
  constructor(workspace: Blockly.WorkspaceSvg, text: string) {
    super(workspace, "cbFlyoutHeading");
    const baseline = HEADING_FONT;
    const label = svgEl("text", { class: "cbFlyoutHeading__text", x: 0, y: baseline }, this.group);
    label.textContent = text;
    const width = measureText(label, text.length, HEADING_FONT);
    const underlineY = baseline + 10;
    svgEl("line", { class: "cbFlyoutHeading__line", x1: 0, x2: width, y1: underlineY, y2: underlineY }, this.group);
    this.rowWidth = width;
    this.rowHeight = underlineY + 1;
  }
}

interface TitleInfo {
  kind: string;
  text: string;
  icon: string;
  colour: string;
}

interface HeadingInfo {
  kind: string;
  text: string;
}

class TitleInflater implements Blockly.IFlyoutInflater {
  load(state: object, flyout: Blockly.IFlyout): Blockly.FlyoutItem {
    const info = state as TitleInfo;
    return new Blockly.FlyoutItem(new FlyoutTitle(flyout.getWorkspace(), info.text, info.icon, info.colour), TITLE_KIND);
  }
  gapForItem(): number {
    return 0;
  }
  disposeItem(item: Blockly.FlyoutItem): void {
    const element = item.getElement();
    if (element instanceof DecorativeRow) element.dispose();
  }
  getType(): string {
    return TITLE_KIND;
  }
}

class HeadingInflater implements Blockly.IFlyoutInflater {
  load(state: object, flyout: Blockly.IFlyout): Blockly.FlyoutItem {
    const info = state as HeadingInfo;
    return new Blockly.FlyoutItem(new FlyoutHeading(flyout.getWorkspace(), info.text), HEADING_KIND);
  }
  gapForItem(): number {
    return 0;
  }
  disposeItem(item: Blockly.FlyoutItem): void {
    const element = item.getElement();
    if (element instanceof DecorativeRow) element.dispose();
  }
  getType(): string {
    return HEADING_KIND;
  }
}

/**
 * The editor's flyout. Overlays the workspace (auto-closing), draws a flat background and
 * reports visibility changes so the HTML toolbox can highlight the open category.
 */
export class CodebitFlyout extends Blockly.VerticalFlyout {
  static override registryName = FLYOUT_REGISTRY_NAME;

  private visibilityListeners = new Set<(visible: boolean) => void>();
  private showing = false;

  onVisibilityChange(listener: (visible: boolean) => void): () => void {
    this.visibilityListeners.add(listener);
    return () => this.visibilityListeners.delete(listener);
  }

  private emit(visible: boolean): void {
    for (const listener of [...this.visibilityListeners]) listener(visible);
  }

  override show(flyoutDef: Blockly.utils.toolbox.FlyoutDefinition | string): void {
    this.showing = true;
    try {
      super.show(flyoutDef);
    } finally {
      this.showing = false;
    }
    this.scrollToStart();
    this.emit(true);
  }

  override hide(): void {
    const wasVisible = this.isVisible();
    super.hide();
    if (wasVisible && !this.showing) this.emit(false);
  }

  /** Blockly also hides the flyout directly (a drag out of it): the toolbox must hear that too. */
  override setVisible(visible: boolean): void {
    const wasVisible = this.isVisible();
    super.setVisible(visible);
    if (wasVisible && !visible && !this.showing) this.emit(false);
  }

  override position(): void {
    if (!this.isVisible() || !this.targetWorkspace.isVisible()) return;
    const viewMetrics = this.targetWorkspace.getMetricsManager().getViewMetrics();
    this.height_ = viewMetrics.height;
    const width = this.getWidth();
    this.svgBackground_?.setAttribute("d", `M0,0 h${width} v${this.height_} h${-width} z`);
    this.positionAt_(width, this.height_, this.getX(), this.getY());
  }

  protected override layout_(contents: Blockly.FlyoutItem[]): void {
    this.workspace_.scale = this.targetWorkspace.scale;
    let cursorY = MARGIN_TOP;
    for (const item of contents) {
      const element = item.getElement();
      const rect = element.getBoundingRectangle();
      element.moveBy(MARGIN_LEFT - rect.left, cursorY - rect.top);
      cursorY += element.getBoundingRectangle().getHeight();
    }
  }

  protected override reflowInternal_(): void {
    this.workspace_.scale = this.getFlyoutScale();
    const contentWidth = this.getContents().reduce(
      (max, item) => Math.max(max, item.getElement().getBoundingRectangle().right),
      0,
    );
    const scale = this.workspace_.scale;
    const width = Math.max(MIN_WIDTH_PX, (contentWidth + MARGIN_RIGHT) * scale + Blockly.Scrollbar.scrollbarThickness);
    if (this.getWidth() !== width) {
      this.width_ = width;
      this.position();
      this.targetWorkspace.resizeContents();
      this.targetWorkspace.recordDragTargets();
    }
  }
}

let registered = false;

/** Registers the flyout class, the custom inflaters and the button metrics (idempotent). */
export function registerFlyout(): void {
  if (registered) return;
  registered = true;
  Blockly.registry.register(Blockly.registry.Type.FLYOUTS_VERTICAL_TOOLBOX, FLYOUT_REGISTRY_NAME, CodebitFlyout, true);
  Blockly.registry.register(Blockly.registry.Type.FLYOUT_INFLATER, TITLE_KIND, TitleInflater, true);
  Blockly.registry.register(Blockly.registry.Type.FLYOUT_INFLATER, HEADING_KIND, HeadingInflater, true);
  // "Make a Variable..." button: 14px text, 46px tall at the default zoom.
  Blockly.FlyoutButton.TEXT_MARGIN_X = 19;
  Blockly.FlyoutButton.TEXT_MARGIN_Y = 17;
  Blockly.FlyoutButton.BORDER_RADIUS = 4;
}

/* ------------------------------------------------------------------ */
/* Contents                                                            */
/* ------------------------------------------------------------------ */

type BlockState = Blockly.serialization.blocks.State;
type ConnectionState = Blockly.serialization.blocks.ConnectionState;
type FlyoutItemInfo = Blockly.utils.toolbox.FlyoutItemInfo;

function fieldState(fields: Record<string, unknown>): Record<string, unknown> | undefined {
  return Object.keys(fields).length > 0 ? fields : undefined;
}

function shadowState(shadow: ShadowSpec): BlockState {
  const { fields, extraState } = splitPreset(shadow.fields);
  const state: BlockState = { type: shadow.type };
  const f = fieldState(fields);
  if (f) state.fields = f;
  if (extraState) state.extraState = extraState;
  if (shadow.inputs && Object.keys(shadow.inputs).length > 0) {
    state.inputs = Object.fromEntries(Object.entries(shadow.inputs).map(([name, s]) => [name, connectionState(s)]));
  }
  return state;
}

function connectionState(shadow: ShadowSpec): ConnectionState {
  const state = shadowState(shadow);
  return shadow.block ? { block: state } : { shadow: state };
}

/** Blockly JSON for the flyout copy of a catalog entry (presets and default shadows applied). */
export function specBlockState(spec: CatalogBlockSpec): BlockState {
  const { fields, extraState } = splitPreset(spec.fields);
  const state: BlockState = { type: spec.type };
  const f = fieldState(fields);
  if (f) state.fields = f;
  if (extraState) state.extraState = extraState;
  if (spec.shadows && Object.keys(spec.shadows).length > 0) {
    state.inputs = Object.fromEntries(Object.entries(spec.shadows).map(([name, s]) => [name, connectionState(s)]));
  }
  return state;
}

function blockInfo(state: BlockState): FlyoutItemInfo {
  const info: Blockly.utils.toolbox.BlockInfo = { kind: "block", type: state.type };
  if (state.fields) info.fields = state.fields;
  if (state.extraState !== undefined) info.extraState = state.extraState;
  if (state.inputs) info.inputs = state.inputs;
  return info;
}

function sep(gap: number): FlyoutItemInfo {
  const info: Blockly.utils.toolbox.SeparatorInfo = { kind: "sep", gap, id: undefined, cssconfig: undefined };
  return info;
}

function title(text: string, icon: string, colour: string): FlyoutItemInfo {
  const info: TitleInfo = { kind: TITLE_KIND, text, icon, colour };
  return info;
}

function heading(text: string): FlyoutItemInfo {
  const info: HeadingInfo = { kind: HEADING_KIND, text };
  return info;
}

function button(text: string, callbackKey: string): FlyoutItemInfo {
  const info = { kind: "button", text, callbackkey: callbackKey, "web-class": BUTTON_CLASS };
  return info;
}

type Row =
  | { kind: "title"; info: FlyoutItemInfo }
  | { kind: "heading"; info: FlyoutItemInfo }
  | { kind: "button"; info: FlyoutItemInfo }
  | { kind: "block"; info: FlyoutItemInfo; reporter: boolean };

function isReporter(type: string): boolean {
  const spec = getBlockSpec(type);
  if (spec?.builtin) return type === "variables_get" || type === "math_number" || type === "text" || type === "logic_boolean";
  return !!spec && "output" in spec.json;
}

/** Joins rows with the reference editor spacing. */
function assemble(rows: Row[]): FlyoutItemInfo[] {
  const out: FlyoutItemInfo[] = [];
  rows.forEach((row, i) => {
    out.push(row.info);
    const next = rows[i + 1];
    if (!next) {
      out.push(sep(MARGIN_BOTTOM));
      return;
    }
    let gap = GAP_BETWEEN_BLOCKS;
    if (row.kind === "title") gap = next.kind === "heading" ? GAP_BEFORE_HEADING - 6 : GAP_AFTER_TITLE;
    else if (next.kind === "heading") gap = GAP_BEFORE_HEADING;
    else if (row.kind === "heading") gap = GAP_AFTER_HEADING;
    else if (row.kind === "button") gap = GAP_AFTER_BUTTON;
    else if (row.kind === "block" && next.kind === "block" && row.reporter && next.reporter) gap = GAP_BETWEEN_REPORTERS;
    out.push(sep(gap));
  });
  return out;
}

function blockRow(state: BlockState): Row {
  return { kind: "block", info: blockInfo(state), reporter: isReporter(state.type) };
}

function variablesRows(workspace: Blockly.WorkspaceSvg): Row[] {
  const rows: Row[] = [{ kind: "button", info: button(MAKE_VARIABLE_LABEL, "CREATE_VARIABLE") }];
  const variables = workspace
    .getVariableMap()
    // Every variable, including function parameters (typed), so parameters can be used in bodies.
    .getAllVariables()
    .sort((a, b) => a.getName().localeCompare(b.getName(), undefined, { sensitivity: "base" }));
  const first = variables[0];
  if (!first) return rows;
  for (const v of variables) {
    rows.push(blockRow({ type: "variables_get", fields: { VAR: { id: v.getId() } } }));
  }
  const templates = BLOCKS.filter((s) => s.category === "variables" && s.type !== "variables_get");
  for (const spec of templates) {
    const state = specBlockState(spec);
    state.fields = { ...(state.fields ?? {}), VAR: { id: first.getId() } };
    rows.push(blockRow(state));
  }
  return rows;
}

function functionsRows(workspace: Blockly.WorkspaceSvg): Row[] {
  const rows: Row[] = [{ kind: "button", info: button(MAKE_FUNCTION_LABEL, "CREATE_FUNCTION") }];
  const [noReturn, withReturn] = Blockly.Procedures.allProcedures(workspace);
  const all = [...noReturn, ...withReturn].sort((a, b) => a[0].localeCompare(b[0]));
  for (const [name, params, hasReturn] of all) {
    rows.push(
      blockRow({
        type: hasReturn ? "procedures_callreturn" : "procedures_callnoreturn",
        extraState: { name, params },
      }),
    );
  }
  if (all.length > 0) {
    const ret = BLOCKS.find((s) => s.type === "functions_return");
    if (ret) rows.push(blockRow(specBlockState(ret)));
  }
  return rows;
}

function catalogRows(categoryId: CategoryId): Row[] {
  const rows: Row[] = [];
  for (const entry of flyoutEntries(categoryId)) {
    if (entry.kind === "label") rows.push({ kind: "heading", info: heading(entry.text) });
    else if (entry.kind === "block") rows.push(blockRow(specBlockState(entry.spec)));
  }
  return rows;
}

/** Flyout contents for a toolbox category. */
export function categoryContents(categoryId: CategoryId, workspace: Blockly.WorkspaceSvg): FlyoutItemInfo[] {
  const info = getCategory(categoryId);
  const rows: Row[] = [{ kind: "title", info: title(info.name, info.icon, info.color) }];
  if (info.kind === "variables") rows.push(...variablesRows(workspace));
  else if (info.kind === "functions") rows.push(...functionsRows(workspace));
  else rows.push(...catalogRows(categoryId));
  return assemble(rows);
}

const SEARCH_EXCLUDED = new Set(["procedures_callnoreturn", "procedures_callreturn", "procedures_defreturn", "procedures_ifreturn"]);

/** Catalog entries matching a query: block words first, then descriptions. */
export function searchSpecs(query: string): CatalogBlockSpec[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const results = searchBlocks(q).filter((s) => !SEARCH_EXCLUDED.has(s.type));
  const seen = new Set(results);
  const words = q.split(/\s+/);
  for (const spec of BLOCKS) {
    if (spec.hidden || seen.has(spec) || SEARCH_EXCLUDED.has(spec.type)) continue;
    const description = spec.description.toLowerCase();
    if (words.every((w) => description.includes(w))) {
      results.push(spec);
      seen.add(spec);
    }
  }
  return results;
}

/** Flyout contents for a search. */
export function searchContents(query: string): FlyoutItemInfo[] {
  const rows: Row[] = [{ kind: "title", info: title("Search", SEARCH_ICON, "#ffffff") }];
  const specs = searchSpecs(query);
  if (specs.length === 0) {
    rows.push({ kind: "heading", info: heading("No blocks found") });
  } else {
    for (const spec of specs) rows.push(blockRow(specBlockState(spec)));
  }
  return assemble(rows);
}
