/**
 * Accessible names for blocks: every block's SVG root gets role="button" and
 * aria-label="<visible block text> block" ("show icon block", "on button A pressed block"),
 * in the flyout (top-level blocks) and on the workspace (every non-shadow block), followed by
 * the values it is set to ("pause (ms) block, 500"; "show leds block, LEDs .#.#./#####/…"),
 * so assistive tech (and Ami) can tell what a block does now, not only what it is.
 * Flyout buttons get role="button" with their text. Blockly rewrites roles while it renders and
 * focuses blocks, so a MutationObserver re-applies the labels after every change.
 */
import * as Blockly from "blockly/core";
import { getBlockSpec } from "./catalog";
import { FieldArrow, FieldIcon, FieldLeds, isPictureField } from "./fields";
import { BUTTON_CLASS } from "./flyout";

const HAS_WORD = /[\p{L}\p{N}]/u;

/**
 * The block's own visible words: labels and dropdown texts, without input values or child blocks.
 * Label words of a shadow child are included too ("play tone for until done"), because helper
 * shadows like the playables read as part of their parent block.
 */
export function blockText(block: Blockly.Block): string {
  const words: string[] = [];
  const add = (field: Blockly.Field) => {
    const text = field.getText().replace(/ /g, " ").trim();
    if (text) words.push(text);
  };
  for (const input of block.inputList) {
    if (!input.isVisible()) continue;
    for (const field of input.fieldRow) {
      if (field.isVisible() && !isPictureField(field)) add(field);
    }
    const child = input.connection?.targetBlock();
    if (child?.isShadow()) {
      for (const inner of child.inputList) {
        for (const field of inner.fieldRow) {
          if (field instanceof Blockly.FieldLabel && field.isVisible()) add(field);
        }
      }
    }
  }
  const text = words.join(" ").replace(/\s+/g, " ").trim();
  if (HAS_WORD.test(text)) return text;
  const spec = getBlockSpec(block.type);
  return spec?.snippet ?? (text || block.type.replace(/_/g, " "));
}

/** A picture field's value in words: the LED rows ("LEDs .#.#./#####/…") or the icon's name. */
function pictureValue(field: Blockly.Field): string {
  if (field instanceof FieldLeds) {
    const value = String(field.getValue() ?? "");
    if (!value.includes("#")) return "LEDs all off";
    const cols = Math.max(1, Math.round(value.length / 5));
    const rows: string[] = [];
    for (let r = 0; r < 5; r++) rows.push(value.slice(r * cols, (r + 1) * cols));
    return `LEDs ${rows.join("/")}`;
  }
  if (field instanceof FieldIcon || field instanceof FieldArrow) {
    return String(field.getValue() ?? "").split(".").pop() ?? "";
  }
  return "";
}

/**
 * What the block is set to: its pictures, and the values of its shadow inputs (numbers, texts,
 * dropdowns), e.g. ["500"] for pause, ["LEDs .#.#./#####/#####/.###./..#.."] for show leds.
 * Real child blocks are left out: they are labelled themselves.
 */
export function blockValues(block: Blockly.Block): string[] {
  const values: string[] = [];
  for (const input of block.inputList) {
    if (!input.isVisible()) continue;
    for (const field of input.fieldRow) {
      if (field.isVisible() && isPictureField(field)) {
        const v = pictureValue(field);
        if (v) values.push(v);
      }
    }
    const child = input.connection?.targetBlock();
    if (!child?.isShadow()) continue;
    for (const inner of child.inputList) {
      for (const field of inner.fieldRow) {
        if (!field.isVisible() || field instanceof Blockly.FieldLabel) continue;
        const v = isPictureField(field) ? pictureValue(field) : field.getText().replace(/ /g, " ").trim();
        if (v) values.push(v);
      }
    }
  }
  return values;
}

/** "<block text> block", then what it is set to: "pause (ms) block, 500". */
export function blockAriaLabel(block: Blockly.Block): string {
  const values = blockValues(block);
  return `${blockText(block)} block${values.length ? `, ${values.join(", ")}` : ""}`;
}

function setAttr(el: Element, name: string, value: string): void {
  if (el.getAttribute(name) !== value) el.setAttribute(name, value);
}

/**
 * A field the visitor opens or edits gets its own name, so it can be pointed at instead of its whole
 * block: "Heart picture" (icon), "LED picture", "North arrow", "A dropdown". Plain labels stay unnamed.
 */
function fieldLabel(field: Blockly.Field): string {
  if (field instanceof FieldLeds) return "LED picture";
  if (field instanceof FieldIcon) return `${pictureValue(field) || "icon"} picture`;
  if (field instanceof FieldArrow) return `${pictureValue(field) || "direction"} arrow`;
  if (field instanceof Blockly.FieldDropdown) {
    const text = field.getText().replace(/ /g, " ").trim();
    return text ? `${text} dropdown` : "";
  }
  return "";
}

function labelFields(block: Blockly.Block): void {
  for (const input of block.inputList) {
    if (!input.isVisible()) continue;
    for (const field of input.fieldRow) {
      const root = field.isVisible() ? field.getSvgRoot() : null;
      const label = root ? fieldLabel(field) : "";
      if (!root || !label) continue;
      setAttr(root, "role", "button");
      setAttr(root, "aria-haspopup", "true");
      setAttr(root, "aria-label", label);
    }
  }
}

function labelWorkspace(workspace: Blockly.WorkspaceSvg, topOnly: boolean): void {
  const blocks = topOnly ? workspace.getTopBlocks(false) : workspace.getAllBlocks(false);
  for (const block of blocks) {
    if (block.isDisposed()) continue;
    // Editable pickers live on blocks and their shadows (a dropdown input), on the workspace only.
    if (!topOnly) labelFields(block);
    if (block.isShadow()) continue;
    const root = block.getSvgRoot();
    if (!root) continue;
    setAttr(root, "role", "button");
    setAttr(root, "aria-label", blockAriaLabel(block));
  }
}

function labelButtons(workspace: Blockly.WorkspaceSvg): void {
  for (const group of Array.from(workspace.getCanvas().querySelectorAll(`.${BUTTON_CLASS}`))) {
    const text = group.textContent?.trim() ?? "";
    if (!text) continue;
    setAttr(group, "role", "button");
    setAttr(group, "aria-label", text);
  }
}

/** Labels the workspace and flyout now. */
export function labelBlocks(workspace: Blockly.WorkspaceSvg, flyoutWorkspace: Blockly.WorkspaceSvg | null): void {
  labelWorkspace(workspace, false);
  if (flyoutWorkspace) {
    labelWorkspace(flyoutWorkspace, true);
    labelButtons(flyoutWorkspace);
  }
}

/**
 * Keeps labels current: relabels on the next animation frame after any DOM change under
 * the injection div that touches structure, roles, labels or text.
 */
export function watchBlockLabels(
  workspace: Blockly.WorkspaceSvg,
  getFlyoutWorkspace: () => Blockly.WorkspaceSvg | null,
): () => void {
  let frame = 0;
  const run = () => {
    frame = 0;
    if (!workspace.rendered) return;
    labelBlocks(workspace, getFlyoutWorkspace());
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(run);
  };
  const observer = new MutationObserver(schedule);
  observer.observe(workspace.getInjectionDiv(), {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["role", "aria-label"],
  });
  // Field edits (an LED toggled, a dropdown value picked) can leave the DOM structure unchanged:
  // relabel on Blockly's own change events too, so names always carry current values.
  const onChange = (event: Blockly.Events.Abstract) => {
    if (!event.isUiEvent) schedule();
  };
  workspace.addChangeListener(onChange);
  schedule();
  return () => {
    workspace.removeChangeListener(onChange);
    observer.disconnect();
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };
}
