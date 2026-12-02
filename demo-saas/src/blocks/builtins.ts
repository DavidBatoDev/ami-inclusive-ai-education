/**
 * micro:bit-editor-style versions of Blockly's built-in blocks:
 *  - controls_if with a round ⊕ at the bottom (adds "else", then "else if") and ⊖ on the
 *    else / else-if rows; extraState { elseIfCount?, hasElse? }, inputs IF0..n, DO0..n, ELSE.
 *  - lists_create_with ("array of 0 1 ⊖ ⊕", "empty array ⊕"); extraState { itemCount }, inputs ADD0..n.
 *  - text_join ("join "Hello" "World" ⊖ ⊕"); extraState { itemCount }, inputs ADD0..n.
 *  - text: a single white pill with the string in quotes (field TEXT).
 *  - procedures: no mutator gear, no default comment, "call <name>" call blocks with inline
 *    arguments, and typed parameters: extraState.params[i].type is the TypeScript type
 *    ("number" | "string" | "boolean" | "number[]") chosen in the Edit Function dialog.
 * Serialization (input names and extraState) is the same as Blockly's own blocks.
 */
import * as Blockly from "blockly/core";

type MutatingBlock = Blockly.BlockSvg & {
  saveExtraState?: () => unknown;
};

/* ------------------------------------------------------------------ */
/* Round + / − buttons                                                 */
/* ------------------------------------------------------------------ */

const BUTTON_SIZE = 22;

function buttonUri(kind: "plus" | "minus"): string {
  const bar = kind === "plus" ? '<path d="M12 7v10M7 12h10"/>' : '<path d="M7 12h10"/>';
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">` +
    `<g fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round">` +
    `<circle cx="12" cy="12" r="9.6"/>${bar}</g></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const PLUS_URI = buttonUri("plus");
const MINUS_URI = buttonUri("minus");

function extraStateText(block: MutatingBlock): string {
  const state = block.saveExtraState?.();
  return state ? JSON.stringify(state) : "";
}

/** Runs a shape change as one undoable "mutation" event group. */
function mutate(block: MutatingBlock, change: () => void): void {
  if (block.isInFlyout || !block.workspace) return;
  Blockly.Events.setGroup(true);
  try {
    const before = extraStateText(block);
    change();
    const after = extraStateText(block);
    if (before !== after) {
      Blockly.Events.fire(new Blockly.Events.BlockChange(block, "mutation", null, before, after));
    }
  } finally {
    Blockly.Events.setGroup(false);
  }
}

function plusMinus(kind: "plus" | "minus", alt: string, onClick: (field: Blockly.FieldImage) => void): Blockly.FieldImage {
  const field = new Blockly.FieldImage(kind === "plus" ? PLUS_URI : MINUS_URI, BUTTON_SIZE, BUTTON_SIZE, alt, onClick);
  return field;
}

/* ------------------------------------------------------------------ */
/* controls_if                                                          */
/* ------------------------------------------------------------------ */

type IfBlock = MutatingBlock & {
  elseIfCount_: number;
  hasElse_: boolean;
  updateShape_(): void;
  addPart_(): void;
  removeElseIf_(index: number): void;
  removeElse_(): void;
};

interface IfState {
  elseIfCount?: number;
  hasElse?: boolean;
}

function defineIf(colour: string): void {
  Blockly.Blocks["controls_if"] = {
    init(this: IfBlock) {
      this.elseIfCount_ = 0;
      this.hasElse_ = false;
      this.setColour(colour);
      this.appendValueInput("IF0").setCheck("Boolean").appendField(Blockly.Msg["CONTROLS_IF_MSG_IF"] ?? "if");
      this.appendDummyInput("THEN0").appendField(Blockly.Msg["CONTROLS_IF_MSG_THEN"] ?? "then");
      this.appendStatementInput("DO0");
      this.setInputsInline(true);
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.updateShape_();
      this.setTooltip(() => {
        if (!this.elseIfCount_ && !this.hasElse_) return Blockly.Msg["CONTROLS_IF_TOOLTIP_1"] ?? "";
        if (!this.elseIfCount_ && this.hasElse_) return Blockly.Msg["CONTROLS_IF_TOOLTIP_2"] ?? "";
        if (this.elseIfCount_ && !this.hasElse_) return Blockly.Msg["CONTROLS_IF_TOOLTIP_3"] ?? "";
        return Blockly.Msg["CONTROLS_IF_TOOLTIP_4"] ?? "";
      });
    },

    saveExtraState(this: IfBlock): IfState | null {
      if (!this.elseIfCount_ && !this.hasElse_) return null;
      const state: IfState = {};
      if (this.elseIfCount_) state.elseIfCount = this.elseIfCount_;
      if (this.hasElse_) state.hasElse = true;
      return state;
    },

    loadExtraState(this: IfBlock, state: IfState | null) {
      this.elseIfCount_ = Math.max(0, Number(state?.elseIfCount ?? 0) || 0);
      this.hasElse_ = !!state?.hasElse;
      this.updateShape_();
    },

    /**
     * Adds/removes else-if and else inputs to match the state. Existing inputs (and the blocks
     * plugged into them) are kept; only surplus inputs at the end are removed.
     */
    updateShape_(this: IfBlock) {
      this.removeInput("BUTTONS", true);
      let current = 0;
      while (this.getInput(`IF${current + 1}`)) current++;
      while (current > this.elseIfCount_) {
        this.removeInput(`IF${current}`);
        this.removeInput(`THEN${current}`);
        this.removeInput(`DO${current}`);
        current--;
      }
      while (current < this.elseIfCount_) {
        current++;
        const index = current;
        this.appendValueInput(`IF${index}`)
          .setCheck("Boolean")
          .appendField(Blockly.Msg["CONTROLS_IF_MSG_ELSEIF"] ?? "else if");
        this.appendDummyInput(`THEN${index}`)
          .appendField(Blockly.Msg["CONTROLS_IF_MSG_THEN"] ?? "then")
          .appendField(plusMinus("minus", "Remove else if", () => mutate(this, () => this.removeElseIf_(index))));
        this.appendStatementInput(`DO${index}`);
        if (this.getInput("ELSE_LABEL")) {
          this.moveInputBefore(`IF${index}`, "ELSE_LABEL");
          this.moveInputBefore(`THEN${index}`, "ELSE_LABEL");
          this.moveInputBefore(`DO${index}`, "ELSE_LABEL");
        }
      }
      const hasElseInput = !!this.getInput("ELSE");
      if (this.hasElse_ && !hasElseInput) {
        this.appendDummyInput("ELSE_LABEL").appendField(Blockly.Msg["CONTROLS_IF_MSG_ELSE"] ?? "else");
        this.appendDummyInput("ELSE_MINUS")
          .setAlign(Blockly.inputs.Align.RIGHT)
          .appendField(plusMinus("minus", "Remove else", () => mutate(this, () => this.removeElse_())));
        this.appendStatementInput("ELSE");
      } else if (!this.hasElse_ && hasElseInput) {
        this.removeInput("ELSE_LABEL", true);
        this.removeInput("ELSE_MINUS", true);
        this.removeInput("ELSE");
      }
      this.appendDummyInput("BUTTONS").appendField(
        plusMinus("plus", this.hasElse_ ? "Add else if" : "Add else", () => mutate(this, () => this.addPart_())),
      );
    },

    addPart_(this: IfBlock) {
      if (!this.hasElse_) this.hasElse_ = true;
      else this.elseIfCount_++;
      this.updateShape_();
    },

    removeElse_(this: IfBlock) {
      const target = this.getInput("ELSE")?.connection?.targetBlock();
      target?.unplug(true);
      this.hasElse_ = false;
      this.updateShape_();
      if (target instanceof Blockly.BlockSvg) target.bumpNeighbours();
    },

    /** Removes else-if `index` (1-based), shifting the following branches up. */
    removeElseIf_(this: IfBlock, index: number) {
      const removedCondition = this.getInputTargetBlock(`IF${index}`);
      const removedBody = this.getInputTargetBlock(`DO${index}`);
      removedCondition?.unplug(true);
      removedBody?.unplug(true);
      for (let i = index + 1; i <= this.elseIfCount_; i++) {
        for (const prefix of ["IF", "DO"]) {
          const from = this.getInput(`${prefix}${i}`)?.connection?.targetConnection ?? null;
          const to = this.getInput(`${prefix}${i - 1}`)?.connection ?? null;
          if (from && to) to.connect(from);
        }
      }
      this.elseIfCount_--;
      this.updateShape_();
      for (const orphan of [removedCondition, removedBody]) {
        if (orphan instanceof Blockly.BlockSvg) orphan.bumpNeighbours();
      }
    },
  };
}

/* ------------------------------------------------------------------ */
/* lists_create_with / text_join                                        */
/* ------------------------------------------------------------------ */

type ItemsBlock = MutatingBlock & {
  itemCount_: number;
  updateShape_(): void;
  plus_(): void;
  minus_(): void;
};

interface ItemsState {
  itemCount?: number;
}

interface ItemsBlockOptions {
  type: string;
  colour: string;
  output: string;
  /** Label before the first item ("array of", "join"). */
  label: () => string;
  /** Label when there are no items ("empty array", "join"). */
  emptyLabel: () => string;
  /** Fewest items the − button allows. */
  minItems: number;
  defaultCount: number;
  check: string | null;
  tooltip: () => string;
  /** Shadow for an item added with ⊕, based on the existing first item. */
  newItemShadow: (block: Blockly.Block) => Blockly.serialization.blocks.State | null;
}

function defineItemsBlock(opts: ItemsBlockOptions): void {
  Blockly.Blocks[opts.type] = {
    init(this: ItemsBlock) {
      this.itemCount_ = opts.defaultCount;
      this.setColour(opts.colour);
      this.setOutput(true, opts.output);
      this.setInputsInline(true);
      this.setTooltip(opts.tooltip);
      this.updateShape_();
    },

    saveExtraState(this: ItemsBlock): ItemsState {
      return { itemCount: this.itemCount_ };
    },

    loadExtraState(this: ItemsBlock, state: ItemsState | null) {
      this.itemCount_ = Math.max(0, Number(state?.itemCount ?? opts.defaultCount) || 0);
      this.updateShape_();
    },

    /**
     * Adds/removes ADDn inputs to match the item count. Existing inputs (and the blocks
     * plugged into them) are kept; only surplus inputs at the end are removed.
     */
    updateShape_(this: ItemsBlock) {
      this.removeInput("BUTTONS", true);
      if (this.itemCount_ === 0) {
        if (!this.getInput("EMPTY")) this.appendDummyInput("EMPTY").appendField(opts.emptyLabel());
      } else {
        this.removeInput("EMPTY", true);
      }
      let current = 0;
      while (this.getInput(`ADD${current}`)) current++;
      while (current > this.itemCount_) {
        current--;
        this.removeInput(`ADD${current}`);
      }
      while (current < this.itemCount_) {
        const input = this.appendValueInput(`ADD${current}`);
        if (opts.check) input.setCheck(opts.check);
        if (current === 0) input.appendField(opts.label());
        current++;
      }
      const buttons = this.appendDummyInput("BUTTONS");
      if (this.itemCount_ > opts.minItems) {
        buttons.appendField(plusMinus("minus", "Remove item", () => mutate(this, () => this.minus_())));
      }
      buttons.appendField(plusMinus("plus", "Add item", () => mutate(this, () => this.plus_())));
    },

    plus_(this: ItemsBlock) {
      const shadow = opts.newItemShadow(this);
      this.itemCount_++;
      this.updateShape_();
      const connection = this.getInput(`ADD${this.itemCount_ - 1}`)?.connection;
      if (shadow && connection && !connection.targetConnection) connection.setShadowState(shadow);
    },

    minus_(this: ItemsBlock) {
      if (this.itemCount_ <= opts.minItems) return;
      const last = this.getInputTargetBlock(`ADD${this.itemCount_ - 1}`);
      if (last && !last.isShadow()) last.unplug(true);
      this.itemCount_--;
      this.updateShape_();
      if (last instanceof Blockly.BlockSvg && !last.isDisposed()) last.bumpNeighbours();
    },
  };
}

function firstItemShadow(block: Blockly.Block, fallback: Blockly.serialization.blocks.State | null): Blockly.serialization.blocks.State | null {
  const first = block.getInputTargetBlock("ADD0");
  if (first && (first.type === "math_number" || first.type === "text" || first.type === "logic_boolean")) {
    if (first.type === "math_number") return { type: "math_number", fields: { NUM: 0 } };
    if (first.type === "text") return { type: "text", fields: { TEXT: "" } };
    return { type: "logic_boolean", fields: { BOOL: "TRUE" } };
  }
  return fallback;
}

/* ------------------------------------------------------------------ */
/* text                                                                 */
/* ------------------------------------------------------------------ */

const OPEN_QUOTE = "“";
const CLOSE_QUOTE = "”";
const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * Text input that shows its value between quotes (the editor edits the bare string). The quotes are
 * drawn lighter and slightly raised, like the reference editor's text pills; they keep the
 * monospace width Blockly measured, so the pill size is unchanged.
 */
export class FieldQuotedText extends Blockly.FieldTextInput {
  protected override getText_(): string | null {
    if (this.isBeingEdited_) return super.getText_();
    return `${OPEN_QUOTE}${String(this.getValue() ?? "")}${CLOSE_QUOTE}`;
  }

  protected override render_(): void {
    const element = this.textElement_;
    const node = this.textContent_;
    // Put Blockly's own text node back before it updates and measures it.
    if (element && node && node.parentNode !== element) element.replaceChildren(node);
    super.render_();
    this.decorateQuotes();
  }

  private decorateQuotes(): void {
    const element = this.textElement_;
    const node = this.textContent_;
    if (!element || !node || this.isBeingEdited_) return;
    const text = node.nodeValue ?? "";
    if (text.length < 2 || !text.startsWith(OPEN_QUOTE) || !text.endsWith(CLOSE_QUOTE)) return;
    const span = (content: string, quote: boolean, dy: number) => {
      const tspan = document.createElementNS(SVG_NS, "tspan");
      if (quote) tspan.setAttribute("class", "cbTextQuote");
      if (dy !== 0) tspan.setAttribute("dy", String(dy));
      tspan.textContent = content;
      return tspan;
    };
    element.replaceChildren(span(OPEN_QUOTE, true, -2), span(text.slice(1, -1), false, 2), span(CLOSE_QUOTE, true, -2));
  }
}

function defineText(colour: string): void {
  Blockly.Blocks["text"] = {
    init(this: Blockly.BlockSvg) {
      this.appendDummyInput().appendField(new FieldQuotedText(""), "TEXT");
      this.setOutput(true, "String");
      this.setColour(colour);
      this.setTooltip(Blockly.Msg["TEXT_TEXT_TOOLTIP"] ?? "");
    },
  };
}

/* ------------------------------------------------------------------ */
/* procedures                                                           */
/* ------------------------------------------------------------------ */

/** TypeScript type of each parameter, in order. */
const PARAM_TYPES = Symbol("paramTypes");

type ProcedureDefBlock = Blockly.BlockSvg & {
  [PARAM_TYPES]?: string[];
  saveExtraState?: (doFullSerialization?: boolean) => ProcedureState | null;
  loadExtraState?: (state: ProcedureState) => void;
};

interface ProcedureParam {
  name: string;
  id?: string;
  type?: string;
}

interface ProcedureState {
  params?: ProcedureParam[];
  hasStatements?: boolean;
}

/** Parameter types of a function definition block (defaults to "number"). */
export function getParamTypes(block: Blockly.Block): string[] {
  return [...((block as ProcedureDefBlock)[PARAM_TYPES] ?? [])];
}

interface BlockDefinitionObject {
  init?: (this: Blockly.BlockSvg) => void;
  saveExtraState?: (this: Blockly.BlockSvg, doFullSerialization?: boolean) => unknown;
  loadExtraState?: (this: Blockly.BlockSvg, state: unknown) => void;
  [key: string]: unknown;
}

function definition(type: string): BlockDefinitionObject | null {
  const def: unknown = Blockly.Blocks[type];
  return def && typeof def === "object" ? (def as BlockDefinitionObject) : null;
}

function patchProcedureDefinition(type: string, colour: string): void {
  const def = definition(type);
  if (!def || def.__codebitPatched) return;
  def.__codebitPatched = true;
  const init = def.init;
  def.init = function (this: Blockly.BlockSvg) {
    init?.call(this);
    if (this.hasIcon(Blockly.icons.MutatorIcon.TYPE)) this.removeIcon(Blockly.icons.MutatorIcon.TYPE);
    if (this.hasIcon(Blockly.icons.CommentIcon.TYPE)) this.removeIcon(Blockly.icons.CommentIcon.TYPE);
    this.setColour(colour);
  };
  const save = def.saveExtraState;
  def.saveExtraState = function (this: Blockly.BlockSvg, doFullSerialization?: boolean) {
    const state = (save?.call(this, doFullSerialization) ?? null) as ProcedureState | null;
    const types = (this as ProcedureDefBlock)[PARAM_TYPES] ?? [];
    if (state?.params) {
      state.params = state.params.map((p, i) => ({ ...p, type: types[i] ?? "number" }));
    }
    return state;
  };
  const load = def.loadExtraState;
  def.loadExtraState = function (this: Blockly.BlockSvg, state: unknown) {
    const s = (state ?? {}) as ProcedureState;
    (this as ProcedureDefBlock)[PARAM_TYPES] = (s.params ?? []).map((p) => p.type ?? "number");
    load?.call(this, state);
  };
}

function patchProcedureCall(type: string, colour: string): void {
  const def = definition(type);
  if (!def || def.__codebitPatched) return;
  def.__codebitPatched = true;
  const init = def.init;
  def.init = function (this: Blockly.BlockSvg) {
    init?.call(this);
    const prefix = Blockly.Msg["PROCEDURES_CALL_PREFIX"] ?? "call";
    this.getInput("TOPROW")?.insertFieldAt(0, prefix);
    this.setInputsInline(true);
    this.setColour(colour);
  };
}

/* ------------------------------------------------------------------ */
/* registration                                                         */
/* ------------------------------------------------------------------ */

export interface BuiltinColours {
  logic: string;
  arrays: string;
  text: string;
  functions: string;
}

/** Defines the micro:bit-editor-style replacements. Call after Blockly.Msg has its overrides. */
export function defineBuiltinOverrides(colours: BuiltinColours): void {
  defineIf(colours.logic);
  defineItemsBlock({
    type: "lists_create_with",
    colour: colours.arrays,
    output: "Array",
    label: () => Blockly.Msg["LISTS_CREATE_WITH_INPUT_WITH"] ?? "array of",
    emptyLabel: () => Blockly.Msg["LISTS_CREATE_EMPTY_TITLE"] ?? "empty array",
    minItems: 0,
    defaultCount: 0,
    check: null,
    tooltip: () => Blockly.Msg["LISTS_CREATE_WITH_TOOLTIP"] ?? "",
    newItemShadow: (block) => firstItemShadow(block, { type: "math_number", fields: { NUM: 0 } }),
  });
  defineItemsBlock({
    type: "text_join",
    colour: colours.text,
    output: "String",
    label: () => Blockly.Msg["TEXT_JOIN_TITLE_CREATEWITH"] ?? "join",
    emptyLabel: () => Blockly.Msg["TEXT_JOIN_TITLE_CREATEWITH"] ?? "join",
    minItems: 1,
    defaultCount: 2,
    check: null,
    tooltip: () => Blockly.Msg["TEXT_JOIN_TOOLTIP"] ?? "",
    newItemShadow: () => ({ type: "text", fields: { TEXT: "" } }),
  });
  defineText(colours.text);
  patchProcedureDefinition("procedures_defnoreturn", colours.functions);
  patchProcedureDefinition("procedures_defreturn", colours.functions);
  patchProcedureCall("procedures_callnoreturn", colours.functions);
  patchProcedureCall("procedures_callreturn", colours.functions);
}

/** Types replaced or patched here (the generic built-in recolouring skips them). */
export const OVERRIDDEN_TYPES = new Set([
  "controls_if",
  "lists_create_with",
  "text_join",
  "text",
  "procedures_defnoreturn",
  "procedures_defreturn",
  "procedures_callnoreturn",
  "procedures_callreturn",
]);

/** Wraps a built-in block's init so it uses `colour` (idempotent). */
export function recolourBuiltin(type: string, colour: string): void {
  const def = definition(type);
  if (!def) return;
  const key = "__codebitColour";
  if (def[key]) {
    def[key] = colour;
    return;
  }
  def[key] = colour;
  const init = def.init;
  def.init = function (this: Blockly.BlockSvg) {
    init?.call(this);
    const current = definition(type)?.[key];
    if (typeof current === "string") this.setColour(current);
  };
}
