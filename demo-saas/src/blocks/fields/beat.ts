/**
 * field_beat: a dropdown of beat fractions with fraction labels (1, 1/2, 1/4, 1/8, 1/16, 2, 4).
 * Value: "BeatFraction.Whole".
 */
import * as Blockly from "blockly/core";
import { BEATS } from "../../shared/microbit";

export interface FieldBeatConfig extends Blockly.FieldDropdownFromJsonConfig {
  value?: string;
}

export function beatOptions(): Blockly.MenuOption[] {
  return BEATS.map((b): Blockly.MenuOption => [b.label, `BeatFraction.${b.name}`, `${b.label} beat`]);
}

export class FieldBeat extends Blockly.FieldDropdown {
  constructor(value?: string, config?: Blockly.FieldDropdownConfig) {
    super(beatOptions(), undefined, config);
    if (value) this.setValue(value);
  }

  static override fromJson(options: FieldBeatConfig): FieldBeat {
    return new FieldBeat(options.value, options);
  }
}
