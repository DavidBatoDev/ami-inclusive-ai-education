/**
 * field_leds / field_leds_big: an LED matrix drawn directly on the block (5x5 or 10x5 rounded
 * squares). Off LEDs use a darker shade of the block colour, lit LEDs are white. Clicking an
 * LED on the workspace toggles it; keyboard activation opens an accessible grid of toggles.
 * Value: one '#'/'.' character per LED, rows top to bottom.
 */
import * as Blockly from "blockly/core";
import { darken, eventPoint, htmlEl, LED_ON, normalizeLeds, popupColours, svgEl, tagDropDown, untagDropDown } from "./shared";

export interface FieldLedsConfig extends Blockly.FieldConfig {
  value?: string;
}

/** Size of one LED square and the gaps between squares, in workspace units. */
const CELL = 24;
const GAP = 8;
const GAP_Y = 6;
const RADIUS = 4;
/** Space around the matrix inside the block, measured from the reference "show leds" block. */
const PAD_X = 7;
const PAD_TOP = 6;
const PAD_BOTTOM = 20;
const ROWS = 5;
const EDITOR_CLASS = "cbLedEditor";

export class FieldLeds extends Blockly.Field<string> {
  override EDITABLE = true;
  override SERIALIZABLE = true;

  protected readonly cols: number;
  private cells: SVGRectElement[] = [];

  constructor(value?: string, cols = 5, validator?: Blockly.FieldValidator<string> | null, config?: Blockly.FieldConfig) {
    super(Blockly.Field.SKIP_SETUP);
    this.cols = cols;
    if (config) this.configure_(config);
    this.setValue(value ?? ".".repeat(cols * ROWS));
    if (validator) this.setValidator(validator);
  }

  static fromJson(options: FieldLedsConfig): FieldLeds {
    return new FieldLeds(options.value, 5, undefined, options);
  }

  private get length(): number {
    return this.cols * ROWS;
  }

  protected override doClassValidation_(newValue?: unknown): string | null {
    if (typeof newValue !== "string") return null;
    return normalizeLeds(newValue, this.length);
  }

  protected override initView(): void {
    const group = this.fieldGroup_;
    if (!group) return;
    Blockly.utils.dom.addClass(group, "cbLedField");
    this.cells = [];
    for (let i = 0; i < this.length; i++) {
      const x = PAD_X + (i % this.cols) * (CELL + GAP);
      const y = PAD_TOP + Math.floor(i / this.cols) * (CELL + GAP_Y);
      this.cells.push(
        svgEl("rect", { class: "cbLedCell", x, y, width: CELL, height: CELL, rx: RADIUS, ry: RADIUS }, group),
      );
    }
  }

  protected override render_(): void {
    this.paint();
    this.size_ = new Blockly.utils.Size(
      PAD_X * 2 + this.cols * CELL + (this.cols - 1) * GAP,
      PAD_TOP + PAD_BOTTOM + ROWS * CELL + (ROWS - 1) * GAP_Y,
    );
  }

  override applyColour(): void {
    this.paint();
  }

  /** Off-LED colour: a darker shade of the block. */
  private offColour(): string {
    const block = this.getSourceBlock();
    const base = block instanceof Blockly.BlockSvg ? block.getColour() : "#1e90ff";
    return darken(base, 0.3);
  }

  private paint(): void {
    const value = this.getValue() ?? "";
    const off = this.offColour();
    this.cells.forEach((cell, i) => {
      const on = value[i] === "#";
      // Inline style: the renderer CSS paints direct rect children of editable fields white.
      cell.style.fill = on ? LED_ON : off;
      cell.classList.toggle("cbLedCell--on", on);
    });
  }

  /** "" so collapsed blocks and text summaries do not print the raw pattern. */
  protected override getText_(): string {
    return "";
  }

  override getAriaValue(): string {
    const lit = (this.getValue() ?? "").split("").filter((c) => c === "#").length;
    return `${lit} of ${this.length} LEDs on`;
  }

  private toggle(index: number): void {
    const value = this.getValue() ?? "";
    if (index < 0 || index >= value.length) return;
    const next = value.slice(0, index) + (value[index] === "#" ? "." : "#") + value.slice(index + 1);
    this.setValue(next);
  }

  private cellAt(x: number, y: number): number {
    return this.cells.findIndex((cell) => {
      const r = cell.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    });
  }

  protected override showEditor_(e?: Event): void {
    const point = eventPoint(e);
    if (point) {
      const index = this.cellAt(point.x, point.y);
      if (index >= 0) this.toggle(index);
      return;
    }
    this.showGridEditor();
  }

  /** Keyboard editor: a grid of toggle buttons in the drop-down. */
  private showGridEditor(): void {
    Blockly.DropDownDiv.clearContent();
    const content = Blockly.DropDownDiv.getContentDiv();
    const grid = htmlEl("div", "cbLedEditor__grid", content);
    grid.style.gridTemplateColumns = `repeat(${this.cols}, 24px)`;
    grid.setAttribute("role", "group");
    grid.setAttribute("aria-label", "LED grid");
    const buttons: HTMLButtonElement[] = [];
    const refresh = () => {
      const value = this.getValue() ?? "";
      buttons.forEach((b, i) => {
        const on = value[i] === "#";
        b.classList.toggle("cbLedEditor__led--on", on);
        b.setAttribute("aria-pressed", String(on));
      });
    };
    for (let i = 0; i < this.length; i++) {
      const button = htmlEl("button", "cbLedEditor__led", grid);
      button.type = "button";
      button.setAttribute("aria-label", `LED x ${i % this.cols} y ${Math.floor(i / this.cols)}`);
      button.addEventListener("click", () => {
        this.toggle(i);
        refresh();
      });
      button.addEventListener("keydown", (ev) => {
        const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -this.cols, ArrowDown: this.cols };
        const delta = moves[ev.key];
        if (delta === undefined) return;
        ev.preventDefault();
        buttons[i + delta]?.focus();
      });
      buttons.push(button);
    }
    refresh();
    tagDropDown(EDITOR_CLASS);
    const colours = popupColours(this);
    if (colours) Blockly.DropDownDiv.setColour(colours.primary, colours.border);
    Blockly.DropDownDiv.showPositionedByField<string>(this, () => untagDropDown(EDITOR_CLASS));
    setTimeout(() => buttons[0]?.focus({ preventScroll: true }), 50);
  }
}

/** 10x5 matrix used by "create big image". */
export class FieldLedsBig extends FieldLeds {
  constructor(value?: string, validator?: Blockly.FieldValidator<string> | null, config?: Blockly.FieldConfig) {
    super(value, 10, validator, config);
  }

  static override fromJson(options: FieldLedsConfig): FieldLedsBig {
    return new FieldLedsBig(options.value, undefined, options);
  }
}
