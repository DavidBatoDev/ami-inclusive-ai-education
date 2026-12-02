/**
 * Custom Blockly fields, registered under the CustomFieldType names of contracts.ts.
 */
import * as Blockly from "blockly/core";
import type { CustomFieldType } from "../../contracts";
import { FieldBeat } from "./beat";
import { FieldArrow, FieldIcon } from "./iconPicker";
import { FieldLeds, FieldLedsBig } from "./leds";
import { FieldMelody } from "./melody";
import { FieldNote } from "./note";
import { FieldSlider } from "./slider";

export { FieldBeat, beatOptions } from "./beat";
export { FieldArrow, FieldIcon, arrowOptions, iconOptions } from "./iconPicker";
export { FieldLeds, FieldLedsBig } from "./leds";
export { FieldMelody, MELODY_NOTES } from "./melody";
export { FieldNote } from "./note";
export { FieldSlider } from "./slider";
export { ledPatternDataUri, normalizeLeds } from "./shared";

const FIELDS: Record<CustomFieldType, Blockly.fieldRegistry.RegistrableField> = {
  field_leds: FieldLeds,
  field_leds_big: FieldLedsBig,
  field_icon: FieldIcon,
  field_arrow: FieldArrow,
  field_note: FieldNote,
  field_melody: FieldMelody,
  field_slider: FieldSlider,
  field_beat: FieldBeat,
};

let registered = false;

/** Registers every custom field with Blockly (idempotent; replaces same-named registrations). */
export function registerCustomFields(): void {
  if (registered) return;
  registered = true;
  for (const [type, fieldClass] of Object.entries(FIELDS)) {
    if (Blockly.registry.hasItem(Blockly.registry.Type.FIELD, type)) Blockly.fieldRegistry.unregister(type);
    Blockly.fieldRegistry.register(type, fieldClass);
  }
}

/** Fields whose value is a picture rather than words (left out of block labels). */
export function isPictureField(field: Blockly.Field): boolean {
  return (
    field instanceof FieldLeds ||
    field instanceof FieldIcon ||
    field instanceof FieldArrow ||
    field instanceof FieldMelody ||
    field instanceof Blockly.FieldImage
  );
}
