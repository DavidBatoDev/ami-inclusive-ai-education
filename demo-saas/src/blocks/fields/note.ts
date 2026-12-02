/**
 * field_note: a white round field showing the note name ("Middle C"). Clicking it opens a
 * two-octave piano keyboard; the arrows switch between the low/middle and middle/high octaves.
 * Value: the frequency in Hz as a string ("262").
 */
import * as Blockly from "blockly/core";
import { NOTES, type NoteInfo, noteLabel } from "../../shared/microbit";
import { htmlEl, popupColours, tagDropDown, untagDropDown } from "./shared";

export interface FieldNoteConfig extends Blockly.FieldTextInputConfig {
  value?: string | number;
}

const EDITOR_CLASS = "cbPianoEditor";
const WHITE_KEY_WIDTH = 28;
const BLACK_KEY_WIDTH = 18;
/** Semitone indexes (0 = C) of the black keys. */
const BLACK = new Set([1, 3, 6, 8, 10]);
/** Two pages of two octaves each: [low + middle], [middle + high]. */
const PAGES = 2;

function octaveOf(index: number): number {
  return Math.floor(index / 12);
}

export class FieldNote extends Blockly.FieldTextInput {
  private page = 1;

  constructor(value?: string, config?: Blockly.FieldTextInputConfig) {
    super(value ?? "262", undefined, config);
  }

  static override fromJson(options: FieldNoteConfig): FieldNote {
    return new FieldNote(options.value === undefined ? undefined : String(options.value), options);
  }

  protected override doClassValidation_(newValue?: unknown): string | null {
    const n = typeof newValue === "number" ? newValue : Number(String(newValue ?? "").trim());
    if (!Number.isFinite(n) || n < 0) return null;
    return String(Math.round(n));
  }

  protected override getText_(): string {
    return noteLabel(Number(this.getValue() ?? 0));
  }

  override getAriaValue(): string {
    return this.getText_();
  }

  protected override showEditor_(): void {
    const freq = Number(this.getValue() ?? 262);
    const index = NOTES.findIndex((n) => n.freq === freq);
    if (index >= 0) this.page = octaveOf(index) === 0 ? 0 : 1;
    Blockly.DropDownDiv.clearContent();
    const content = Blockly.DropDownDiv.getContentDiv();
    this.buildPiano(content);
    tagDropDown(EDITOR_CLASS);
    const colours = popupColours(this);
    if (colours) Blockly.DropDownDiv.setColour(colours.primary, colours.border);
    Blockly.DropDownDiv.showPositionedByField<string>(this, () => untagDropDown(EDITOR_CLASS));
    setTimeout(() => {
      content.querySelector<HTMLButtonElement>(".cbPiano__key--selected, .cbPiano__key")?.focus({ preventScroll: true });
    }, 50);
  }

  private buildPiano(content: HTMLElement): void {
    content.textContent = "";
    const root = htmlEl("div", "cbPiano", content);
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", "Note picker");

    const bar = htmlEl("div", "cbPiano__bar", root);
    const prev = htmlEl("button", "cbPiano__nav", bar, "‹");
    prev.type = "button";
    prev.setAttribute("aria-label", "Lower notes");
    prev.disabled = this.page === 0;
    const label = htmlEl("span", "cbPiano__label", bar, noteLabel(Number(this.getValue() ?? 262)));
    label.setAttribute("aria-live", "polite");
    const next = htmlEl("button", "cbPiano__nav", bar, "›");
    next.type = "button";
    next.setAttribute("aria-label", "Higher notes");
    next.disabled = this.page === PAGES - 1;
    prev.addEventListener("click", () => {
      this.page = Math.max(0, this.page - 1);
      this.buildPiano(content);
    });
    next.addEventListener("click", () => {
      this.page = Math.min(PAGES - 1, this.page + 1);
      this.buildPiano(content);
    });

    const keys = htmlEl("div", "cbPiano__keys", root);
    const notes: NoteInfo[] = NOTES.slice(this.page * 12, this.page * 12 + 24);
    const whiteCount = notes.filter((_, i) => !BLACK.has(i % 12)).length;
    keys.style.width = `${whiteCount * WHITE_KEY_WIDTH}px`;
    const current = Number(this.getValue() ?? 0);
    let whiteIndex = 0;
    const buttons: HTMLButtonElement[] = [];
    notes.forEach((note, i) => {
      const black = BLACK.has(i % 12);
      const key = htmlEl("button", `cbPiano__key ${black ? "cbPiano__key--black" : "cbPiano__key--white"}`, keys);
      key.type = "button";
      key.title = note.label;
      key.setAttribute("aria-label", note.label);
      if (note.freq === current) {
        key.classList.add("cbPiano__key--selected");
        key.setAttribute("aria-pressed", "true");
      }
      if (black) {
        key.style.left = `${whiteIndex * WHITE_KEY_WIDTH - BLACK_KEY_WIDTH / 2}px`;
      } else {
        key.style.left = `${whiteIndex * WHITE_KEY_WIDTH}px`;
        whiteIndex++;
      }
      const show = () => {
        label.textContent = note.label;
      };
      key.addEventListener("pointerenter", show);
      key.addEventListener("focus", show);
      key.addEventListener("pointerleave", () => {
        label.textContent = noteLabel(Number(this.getValue() ?? 262));
      });
      key.addEventListener("click", () => {
        this.setValue(String(note.freq));
        Blockly.DropDownDiv.hideIfOwner<string>(this, true);
      });
      key.addEventListener("keydown", (ev) => {
        if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
        ev.preventDefault();
        buttons[i + (ev.key === "ArrowLeft" ? -1 : 1)]?.focus();
      });
      buttons.push(key);
    });
  }
}
