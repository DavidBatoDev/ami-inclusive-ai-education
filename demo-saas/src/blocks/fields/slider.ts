/**
 * field_slider: a number field that, while edited, shows a slider under it (parameter name,
 * current value, and a track in the block colour) limited to the field's min/max.
 * Value: a number.
 */
import * as Blockly from "blockly/core";
import { htmlEl, popupColours, tagDropDown, untagDropDown } from "./shared";

export interface FieldSliderConfig extends Blockly.FieldNumberFromJsonConfig {
  min?: number;
  max?: number;
  precision?: number;
}

const EDITOR_CLASS = "cbSliderEditor";

export class FieldSlider extends Blockly.FieldNumber {
  private sliderInput: HTMLInputElement | null = null;
  private valueLabel: HTMLElement | null = null;
  private sliderEvents: Blockly.browserEvents.Data[] = [];

  constructor(
    value?: string | number,
    min?: string | number | null,
    max?: string | number | null,
    precision?: string | number | null,
    validator?: Blockly.FieldNumberValidator | null,
    config?: Blockly.FieldNumberConfig,
  ) {
    super(value, min, max, precision, validator, config);
  }

  static override fromJson(options: FieldSliderConfig): FieldSlider {
    return new FieldSlider(options.value, options.min, options.max, options.precision, undefined, options);
  }

  /** The name of the input this slider's block is plugged into ("x", "volume"). */
  private paramName(): string {
    const block = this.getSourceBlock();
    const input = block?.outputConnection?.targetConnection?.getParentInput();
    return input ? input.name.toLowerCase().replace(/_/g, " ") : "value";
  }

  protected override showEditor_(e?: Event): void {
    // Show the inline number editor without stealing focus; the slider owns focus.
    super.showEditor_(e, true, false);

    Blockly.DropDownDiv.clearContent();
    const content = Blockly.DropDownDiv.getContentDiv();
    const wrapper = htmlEl("div", "cbSlider", content);
    const head = htmlEl("div", "cbSlider__head", wrapper);
    const name = this.paramName();
    htmlEl("span", "cbSlider__name", head, name);
    this.valueLabel = htmlEl("span", "cbSlider__value", head, String(this.getValue() ?? 0));

    const slider = htmlEl("input", "cbSlider__input", wrapper);
    slider.type = "range";
    slider.min = String(this.getMin());
    slider.max = String(this.getMax());
    slider.step = String(this.getPrecision() || 1);
    slider.value = String(this.getValue() ?? 0);
    slider.setAttribute("aria-label", name);
    const colours = popupColours(this);
    if (colours) wrapper.style.setProperty("--cb-slider-colour", colours.primary);
    this.sliderInput = slider;
    this.updateTrack();

    this.sliderEvents.push(
      Blockly.browserEvents.conditionalBind(slider, "input", this, this.onSliderInput),
      Blockly.browserEvents.conditionalBind(slider, "keydown", this, this.onSliderKeyDown),
    );

    tagDropDown(EDITOR_CLASS);
    Blockly.DropDownDiv.setColour("#ffffff", "#dddddd");
    Blockly.DropDownDiv.showPositionedByField(this, this.disposeSlider.bind(this));
    setTimeout(() => this.sliderInput?.focus({ preventScroll: true }), 250);
  }

  private onSliderKeyDown(e: KeyboardEvent): void {
    if (e.key !== "Enter" && e.key !== "Escape") return;
    Blockly.WidgetDiv.hideIfOwner(this);
    Blockly.DropDownDiv.hideIfOwner(this);
    e.stopPropagation();
  }

  private onSliderInput(): void {
    const slider = this.sliderInput;
    if (!slider) return;
    const oldValue = this.getValue();
    this.setEditorValue_(slider.value, false);
    const block = this.getSourceBlock();
    if (block) {
      const IntermediateChange = Blockly.Events.get(Blockly.Events.BLOCK_FIELD_INTERMEDIATE_CHANGE);
      Blockly.Events.fire(new IntermediateChange(block, this.name ?? null, oldValue, this.getValue()));
    }
    this.resizeEditor_();
    this.updateTrack();
  }

  /** Fills the track up to the thumb with the block colour. */
  private updateTrack(): void {
    const slider = this.sliderInput;
    if (!slider) return;
    const min = Number(slider.min);
    const max = Number(slider.max);
    const value = Number(slider.value);
    const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
    slider.style.setProperty("--cb-slider-fill", `${pct}%`);
    if (this.valueLabel) this.valueLabel.textContent = String(this.getValue() ?? value);
  }

  protected override render_(): void {
    super.render_();
    if (this.sliderInput) {
      this.sliderInput.value = String(this.getValue() ?? 0);
      this.updateTrack();
    }
  }

  private disposeSlider(): void {
    for (const data of this.sliderEvents) Blockly.browserEvents.unbind(data);
    this.sliderEvents = [];
    this.sliderInput = null;
    this.valueLabel = null;
    untagDropDown(EDITOR_CLASS);
  }
}
