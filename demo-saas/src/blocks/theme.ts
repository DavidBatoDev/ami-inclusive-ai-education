/**
 * Blockly theme matching the micro:bit editor: light grey-blue workspace, dark flyout,
 * light grey scrollbars, yellow selection, bold monospace block text.
 */
import * as Blockly from "blockly/core";
import { BLOCK_FONT_FAMILY } from "./renderer";

export const THEME_NAME = "codebit";

/** Workspace background (also used by the JavaScript/Python views). */
export const WORKSPACE_BACKGROUND = "#ecf0f1";
/** Flyout background and opacity. */
export const FLYOUT_BACKGROUND = "#4b4b4b";
export const FLYOUT_OPACITY = 1;
/** Grid crosses. */
export const GRID_COLOUR = "#d8dde0";
export const GRID_SPACING = 45;
export const GRID_LENGTH = 7;
/** Default zoom so block sizes match the reference editor. */
export const START_SCALE = 0.9;

let theme: Blockly.Theme | null = null;

/** The shared theme instance (created on first use). */
export function getTheme(): Blockly.Theme {
  if (theme) return theme;
  theme = Blockly.Theme.defineTheme(THEME_NAME, {
    name: THEME_NAME,
    base: Blockly.Themes.Classic,
    componentStyles: {
      workspaceBackgroundColour: WORKSPACE_BACKGROUND,
      toolboxBackgroundColour: "#ffffff",
      toolboxForegroundColour: "rgba(0, 0, 0, 0.87)",
      flyoutBackgroundColour: FLYOUT_BACKGROUND,
      flyoutForegroundColour: "#ffffff",
      flyoutOpacity: FLYOUT_OPACITY,
      scrollbarColour: "#c8c8c8",
      scrollbarOpacity: 1,
      insertionMarkerColour: "#000000",
      insertionMarkerOpacity: 0.2,
      cursorColour: "#ffa200",
      markerColour: "#4285f4",
      selectedGlowColour: "#fff200",
      selectedGlowOpacity: 1,
    },
    fontStyle: {
      family: BLOCK_FONT_FAMILY,
      weight: "bold",
      size: 12,
    },
    startHats: false,
  });
  return theme;
}
