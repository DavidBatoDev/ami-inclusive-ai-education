/**
 * The "codebit" block renderer: Blockly's zelos renderer tuned to the pxt look of the micro:bit
 * editor (flat-topped event blocks, 4px corners, compact C-block arms, bold monospace text,
 * white number/text pills, hexagonal booleans, darker-shade outlines).
 *
 * The one structural difference from zelos: the label of a statement input ("do", "else")
 * sits on its own row above the C-block mouth instead of inside the arm, so the arm keeps
 * its compact width.
 */
import * as Blockly from "blockly/core";

export const RENDERER_NAME = "codebit";

/** Block text font stack (bold, white). */
export const BLOCK_FONT_FAMILY = '"Monaco", "Menlo", "Ubuntu Mono", "Consolas", "source-code-pro", monospace';

class CodebitConstants extends Blockly.zelos.ConstantProvider {
  constructor() {
    super(4);
    this.FIELD_TEXT_FONTFAMILY = BLOCK_FONT_FAMILY;
    this.FIELD_TEXT_FONTWEIGHT = "bold";
    this.FIELD_TEXT_FONTSIZE = 12;
    this.SELECTED_GLOW_COLOUR = "#fff200";
    // Event blocks (no previous/next connection) have flat tops.
    this.ADD_START_HATS = false;
  }
}

/** True when the input carries at least one visible field with text. */
function hasVisibleLabel(input: Blockly.Input): boolean {
  return input.fieldRow.some((field) => field.isVisible() && (field.getText() ?? "").trim() !== "");
}

class CodebitRenderInfo extends Blockly.zelos.RenderInfo {
  /**
   * Same as the base implementation, except that the fields of a statement input are laid out
   * on their own row above the statement mouth (pxt style "repeat 4 times" / "do" / mouth).
   */
  protected override createRows_(): void {
    const constants = this.constants_;
    this.populateTopRow_();
    this.rows.push(this.topRow);
    let activeRow = new Blockly.blockRendering.InputRow(constants);
    this.inputRows.push(activeRow);

    for (const icon of this.block_.getIcons()) {
      const iconInfo = new Blockly.blockRendering.Icon(constants, icon);
      if (!this.isCollapsed || icon.isShownWhenCollapsed()) activeRow.elements.push(iconInfo);
    }

    const startRow = (): void => {
      this.rows.push(activeRow);
      activeRow = new Blockly.blockRendering.InputRow(constants);
      this.inputRows.push(activeRow);
    };

    let lastInput: Blockly.Input | undefined;
    for (const input of this.block_.inputList) {
      if (!input.isVisible()) continue;
      const isStatement = input instanceof Blockly.inputs.StatementInput;
      if (isStatement && !this.isCollapsed && hasVisibleLabel(input)) {
        // Label row of the statement input.
        if (lastInput !== undefined || activeRow.elements.length > 0) startRow();
        for (const field of input.fieldRow) {
          activeRow.elements.push(new Blockly.blockRendering.Field(constants, field, input));
        }
        activeRow.minHeight = Math.max(activeRow.minHeight, constants.DUMMY_INPUT_MIN_HEIGHT);
        activeRow.hasDummyInput = true;
        if (activeRow.align === null) activeRow.align = input.align;
        startRow();
        this.addInput_(input, activeRow);
        lastInput = input;
        continue;
      }
      if (lastInput !== undefined && this.shouldStartNewRow_(input, lastInput)) startRow();
      for (const field of input.fieldRow) {
        activeRow.elements.push(new Blockly.blockRendering.Field(constants, field, input));
      }
      this.addInput_(input, activeRow);
      lastInput = input;
    }

    if (this.isCollapsed) {
      activeRow.hasJaggedEdge = true;
      activeRow.elements.push(new Blockly.blockRendering.JaggedEdge(constants));
    }
    if (activeRow.elements.length || activeRow.hasDummyInput) this.rows.push(activeRow);
    this.populateBottomRow_();
    this.rows.push(this.bottomRow);
  }
}

export class CodebitRenderer extends Blockly.zelos.Renderer {
  protected override makeConstants_(): Blockly.zelos.ConstantProvider {
    return new CodebitConstants();
  }

  protected override makeRenderInfo_(block: Blockly.BlockSvg): Blockly.zelos.RenderInfo {
    return new CodebitRenderInfo(this, block);
  }
}

let registered = false;

/** Registers the renderer with Blockly (idempotent). */
export function registerRenderer(): void {
  if (registered) return;
  registered = true;
  Blockly.blockRendering.register(RENDERER_NAME, CodebitRenderer);
}
