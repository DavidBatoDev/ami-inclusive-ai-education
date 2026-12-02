/**
 * field_melody: an 8-step melody. On the block it is a white pill with a ♫ glyph and eight small
 * squares coloured by note (white when the step is a rest). Clicking it opens an 8x8 grid
 * (notes C..C5 from bottom to top, one column per step) with the melody's tempo.
 * Value: eight space-separated steps, "-" for a rest ("C D E F G A B C5", "- - - - - - - -").
 */
import * as Blockly from "blockly/core";
import { htmlEl, svgEl, tagDropDown, untagDropDown } from "./shared";

export interface FieldMelodyConfig extends Blockly.FieldConfig {
  value?: string;
}

const STEPS = 8;
const EDITOR_CLASS = "cbMelodyEditor";

/** Notes of the editor, low to high, with their colours. */
export const MELODY_NOTES: readonly { note: string; colour: string }[] = [
  { note: "C", colour: "#ff3d3d" },
  { note: "D", colour: "#ff8f1f" },
  { note: "E", colour: "#ffd21f" },
  { note: "F", colour: "#47c747" },
  { note: "G", colour: "#1fc2c2" },
  { note: "A", colour: "#2d8cff" },
  { note: "B", colour: "#8f4fe0" },
  { note: "C5", colour: "#ff4fb0" },
];

const NOTE_SET = new Set(MELODY_NOTES.map((n) => n.note));
const COLOUR_OF = new Map(MELODY_NOTES.map((n) => [n.note, n.colour]));

/* On-block geometry (workspace units). */
const PILL_HEIGHT = 32;
const PAD_X = 10;
const GLYPH_WIDTH = 18;
const STEP_WIDTH = 10;
const STEP_HEIGHT = 18;
const STEP_GAP = 2.5;

function parseSteps(value: string): string[] {
  const steps = value
    .trim()
    .split(/\s+/)
    .filter((s) => s.length > 0)
    .map((s) => (NOTE_SET.has(s) ? s : "-"));
  while (steps.length < STEPS) steps.push("-");
  return steps.slice(0, STEPS);
}

export class FieldMelody extends Blockly.Field<string> {
  override EDITABLE = true;
  override SERIALIZABLE = true;

  private pill: SVGRectElement | null = null;
  private stepRects: SVGRectElement[] = [];

  constructor(value?: string, validator?: Blockly.FieldValidator<string> | null, config?: Blockly.FieldConfig) {
    super(Blockly.Field.SKIP_SETUP);
    if (config) this.configure_(config);
    this.setValue(value ?? Array(STEPS).fill("-").join(" "));
    if (validator) this.setValidator(validator);
  }

  static fromJson(options: FieldMelodyConfig): FieldMelody {
    return new FieldMelody(options.value, undefined, options);
  }

  protected override doClassValidation_(newValue?: unknown): string | null {
    if (typeof newValue !== "string") return null;
    return parseSteps(newValue).join(" ");
  }

  private steps(): string[] {
    return parseSteps(this.getValue() ?? "");
  }

  protected override initView(): void {
    const group = this.fieldGroup_;
    if (!group) return;
    Blockly.utils.dom.addClass(group, "cbMelodyField");
    this.pill = svgEl("rect", { class: "cbMelodyField__pill", x: 0, y: 0, height: PILL_HEIGHT, rx: PILL_HEIGHT / 2 }, group);
    // Beamed eighth notes glyph.
    const glyph = svgEl("g", { class: "cbMelodyField__glyph", transform: `translate(${PAD_X}, ${PILL_HEIGHT / 2 - 8})` }, group);
    svgEl("path", { d: "M5 3 L16 0 V12.5 A2.6 2.2 0 1 1 14 10.3 V4 L7 6 V14.5 A2.6 2.2 0 1 1 5 12.3 Z" }, glyph);
    this.stepRects = [];
    for (let i = 0; i < STEPS; i++) {
      const x = PAD_X + GLYPH_WIDTH + 4 + i * (STEP_WIDTH + STEP_GAP);
      this.stepRects.push(
        svgEl(
          "rect",
          {
            class: "cbMelodyField__step",
            x,
            y: (PILL_HEIGHT - STEP_HEIGHT) / 2,
            width: STEP_WIDTH,
            height: STEP_HEIGHT,
            rx: 2.5,
          },
          group,
        ),
      );
    }
  }

  protected override render_(): void {
    const steps = this.steps();
    this.stepRects.forEach((rect, i) => {
      const note = steps[i] ?? "-";
      const colour = COLOUR_OF.get(note);
      rect.style.fill = colour ?? "#ffffff";
      rect.classList.toggle("cbMelodyField__step--rest", !colour);
    });
    const width = PAD_X * 2 + GLYPH_WIDTH + 4 + STEPS * STEP_WIDTH + (STEPS - 1) * STEP_GAP;
    this.pill?.setAttribute("width", String(width));
    this.size_ = new Blockly.utils.Size(width, PILL_HEIGHT);
  }

  protected override getText_(): string {
    return this.steps()
      .map((s) => (s === "-" ? "rest" : s))
      .join(" ");
  }

  override getAriaValue(): string {
    return `melody ${this.getText_()}`;
  }

  /** The math_number block plugged into the TEMPO input of the melody block, if any. */
  private tempoBlock(): Blockly.Block | null {
    const block = this.getSourceBlock();
    const tempo = block?.getInputTargetBlock("TEMPO");
    return tempo && tempo.type === "math_number" ? tempo : null;
  }

  protected override showEditor_(): void {
    Blockly.DropDownDiv.clearContent();
    const content = Blockly.DropDownDiv.getContentDiv();
    const root = htmlEl("div", "cbMelody", content);
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", "Melody editor");

    const grid = htmlEl("div", "cbMelody__grid", root);
    const cells: HTMLButtonElement[][] = [];
    const paint = () => {
      const steps = this.steps();
      cells.forEach((row, r) => {
        const note = MELODY_NOTES[MELODY_NOTES.length - 1 - r];
        row.forEach((cell, c) => {
          const on = !!note && steps[c] === note.note;
          cell.style.background = on && note ? note.colour : "";
          cell.classList.toggle("cbMelody__cell--on", on);
          cell.setAttribute("aria-pressed", String(on));
        });
      });
    };
    for (let r = 0; r < MELODY_NOTES.length; r++) {
      const note = MELODY_NOTES[MELODY_NOTES.length - 1 - r];
      if (!note) continue;
      const rowEl = htmlEl("div", "cbMelody__row", grid);
      rowEl.setAttribute("role", "group");
      rowEl.setAttribute("aria-label", note.note);
      const rowLabel = htmlEl("span", "cbMelody__note", rowEl, note.note);
      rowLabel.style.color = note.colour;
      const row: HTMLButtonElement[] = [];
      for (let c = 0; c < STEPS; c++) {
        const cell = htmlEl("button", "cbMelody__cell", rowEl);
        cell.type = "button";
        cell.setAttribute("aria-label", `${note.note}, step ${c + 1}`);
        cell.style.setProperty("--note", note.colour);
        cell.addEventListener("click", () => {
          const steps = this.steps();
          steps[c] = steps[c] === note.note ? "-" : note.note;
          this.setValue(steps.join(" "));
          paint();
        });
        cell.addEventListener("keydown", (ev) => {
          const moves: Record<string, [number, number]> = {
            ArrowLeft: [0, -1],
            ArrowRight: [0, 1],
            ArrowUp: [-1, 0],
            ArrowDown: [1, 0],
          };
          const move = moves[ev.key];
          if (!move) return;
          ev.preventDefault();
          cells[r + move[0]]?.[c + move[1]]?.focus();
        });
        row.push(cell);
      }
      cells.push(row);
    }
    paint();

    const footer = htmlEl("div", "cbMelody__footer", root);
    const tempo = this.tempoBlock();
    const tempoLabel = htmlEl("label", "cbMelody__tempo", footer, "Tempo");
    const tempoInput = htmlEl("input", "cbMelody__tempoInput", tempoLabel);
    tempoInput.type = "number";
    tempoInput.min = "4";
    tempoInput.max = "400";
    tempoInput.setAttribute("aria-label", "Tempo (bpm)");
    tempoInput.value = tempo ? String(tempo.getFieldValue("NUM") ?? 120) : "120";
    tempoInput.disabled = !tempo || !tempo.isEditable();
    htmlEl("span", "cbMelody__bpm", tempoLabel, "bpm");
    tempoInput.addEventListener("change", () => {
      const value = Math.round(Number(tempoInput.value));
      const target = this.tempoBlock();
      if (!target || !Number.isFinite(value)) return;
      const clamped = Math.min(400, Math.max(4, value));
      tempoInput.value = String(clamped);
      target.setFieldValue(String(clamped), "NUM");
    });
    const clear = htmlEl("button", "cbMelody__button cbMelody__button--secondary", footer, "Clear");
    clear.type = "button";
    clear.addEventListener("click", () => {
      this.setValue(Array(STEPS).fill("-").join(" "));
      paint();
    });
    const done = htmlEl("button", "cbMelody__button", footer, "Done");
    done.type = "button";
    done.addEventListener("click", () => Blockly.DropDownDiv.hideIfOwner<string>(this, true));

    tagDropDown(EDITOR_CLASS);
    Blockly.DropDownDiv.setColour("#ffffff", "#dddddd");
    Blockly.DropDownDiv.showPositionedByField<string>(this, () => untagDropDown(EDITOR_CLASS));
    setTimeout(() => cells[0]?.[0]?.focus({ preventScroll: true }), 50);
  }
}
