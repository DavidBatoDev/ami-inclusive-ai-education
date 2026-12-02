/**
 * field_icon / field_arrow: a compact 5x5 LED preview on the block with a ▾, opening a grid of
 * every icon (or arrow) drawn as LED previews. Labels are the accessible names and tooltips.
 * Values: "IconNames.Heart", "ArrowNames.North".
 */
import * as Blockly from "blockly/core";
import { FieldGridDropdown, type FieldGridDropdownFromJsonConfig } from "@blockly/field-grid-dropdown";
import { ARROW_LABELS, ARROW_NAMES, ARROWS, ICON_LABELS, ICON_NAMES, ICONS } from "../../shared/microbit";
import { ledPatternDataUri, tagDropDown, untagDropDown } from "./shared";

/** On-block preview size (workspace units). */
const PREVIEW_SIZE = 30;
const EDITOR_CLASS = "cbIconGrid";

export interface FieldIconConfig extends FieldGridDropdownFromJsonConfig {
  value?: string;
}

function imageOptions(
  names: readonly string[],
  patterns: Record<string, string>,
  labels: Record<string, string>,
  enumName: string,
): Blockly.MenuOption[] {
  return names.map((name): Blockly.MenuOption => {
    const label = labels[name] ?? name;
    return [
      { src: ledPatternDataUri(patterns[name] ?? ".".repeat(25)), width: PREVIEW_SIZE, height: PREVIEW_SIZE, alt: label },
      `${enumName}.${name}`,
      label,
    ];
  });
}

let iconOptionsCache: Blockly.MenuOption[] | null = null;
let arrowOptionsCache: Blockly.MenuOption[] | null = null;

export function iconOptions(): Blockly.MenuOption[] {
  iconOptionsCache ??= imageOptions(ICON_NAMES, ICONS, ICON_LABELS, "IconNames");
  return iconOptionsCache;
}

export function arrowOptions(): Blockly.MenuOption[] {
  arrowOptionsCache ??= imageOptions(ARROW_NAMES, ARROWS, ARROW_LABELS, "ArrowNames");
  return arrowOptionsCache;
}

/** Shared behaviour: tooltips on grid items and our own popup styling. */
abstract class LedPictureField extends FieldGridDropdown {
  protected override showEditor_(e?: MouseEvent): void {
    super.showEditor_(e);
    const content = Blockly.DropDownDiv.getContentDiv();
    tagDropDown(EDITOR_CLASS);
    for (const item of Array.from(content.querySelectorAll<HTMLButtonElement>(".blocklyFieldGridItem"))) {
      const label = item.getAttribute("aria-label");
      if (label) item.title = label;
      item.type = "button";
    }
  }

  protected override dropdownDispose_(): void {
    untagDropDown(EDITOR_CLASS);
    super.dropdownDispose_();
  }
}

export class FieldIcon extends LedPictureField {
  constructor(value?: string, config?: FieldIconConfig) {
    super(iconOptions(), undefined, { ...config, columns: 5 });
    if (value) this.setValue(value);
  }

  static override fromJson(options: FieldIconConfig): FieldIcon {
    return new FieldIcon(options.value, options);
  }
}

export class FieldArrow extends LedPictureField {
  constructor(value?: string, config?: FieldIconConfig) {
    super(arrowOptions(), undefined, { ...config, columns: 4 });
    if (value) this.setValue(value);
  }

  static override fromJson(options: FieldIconConfig): FieldArrow {
    return new FieldArrow(options.value, options);
  }
}
