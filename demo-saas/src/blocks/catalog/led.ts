/** LED (#5c2d91) and LED › more. */
import type { CategoryId } from "../../contracts";
import { type CatalogBlockSpec, bool, def, dropdown, input, num, reporterJson, slider, statementJson } from "./helpers";

const C: CategoryId = "led";
const MORE: CategoryId = "led_more";

const XY = [input("X", "Number"), input("Y", "Number")];
const XY_SHADOWS = { X: slider(0, "0..4"), Y: slider(0, "0..4") };

export const LED_BLOCKS: CatalogBlockSpec[] = [
  def({
    type: "led_plot",
    category: C,
    json: statementJson("plot x %1 y %2", XY),
    shadows: XY_SHADOWS,
    ts: "led.plot($X, $Y)",
    py: "led.plot($X, $Y)",
    description:
      "Turn on the specified LED using x, y coordinates (x is horizontal, y is vertical). (0,0) is upper left.",
    snippet: "plot x y",
  }),
  def({
    type: "led_toggle",
    category: C,
    json: statementJson("toggle x %1 y %2", XY),
    shadows: XY_SHADOWS,
    ts: "led.toggle($X, $Y)",
    py: "led.toggle($X, $Y)",
    description: "Toggles a particular pixel",
    snippet: "toggle x y",
  }),
  def({
    type: "led_unplot",
    category: C,
    json: statementJson("unplot x %1 y %2", XY),
    shadows: XY_SHADOWS,
    ts: "led.unplot($X, $Y)",
    py: "led.unplot($X, $Y)",
    description:
      "Turn off the specified LED using x, y coordinates (x is horizontal, y is vertical). (0,0) is upper left.",
    snippet: "unplot x y",
  }),
  def({
    type: "led_point",
    category: C,
    json: reporterJson("point x %1 y %2", XY, "Boolean"),
    shadows: XY_SHADOWS,
    ts: "led.point($X, $Y)",
    py: "led.point($X, $Y)",
    description: "Get the on/off state of the specified LED using x, y coordinates. (0,0) is upper left.",
    snippet: "point x y",
  }),
  def({
    type: "led_plot_bar_graph",
    category: C,
    json: statementJson("plot bar graph of %1 up to %2", [input("VALUE", "Number"), input("HIGH", "Number")]),
    shadows: { VALUE: num(0), HIGH: num(0) },
    ts: "led.plotBarGraph($VALUE, $HIGH)",
    py: "led.plot_bar_graph($VALUE, $HIGH)",
    description:
      "Displays a vertical bar graph based on the value and high value. If high is 0, the chart gets adjusted automatically.",
    snippet: "plot bar graph value high",
  }),
];

export const LED_MORE_BLOCKS: CatalogBlockSpec[] = [
  def({
    type: "led_plot_brightness",
    category: MORE,
    json: statementJson("plot x %1 y %2 brightness %3", [...XY, input("BRIGHTNESS", "Number")]),
    shadows: { ...XY_SHADOWS, BRIGHTNESS: slider(255, "0..255") },
    ts: "led.plotBrightness($X, $Y, $BRIGHTNESS)",
    py: "led.plot_brightness($X, $Y, $BRIGHTNESS)",
    description:
      "Turn on the specified LED with specific brightness using x, y coordinates (x is horizontal, y is vertical). (0,0) is upper left.",
    snippet: "plot brightness x y brightness",
  }),
  def({
    type: "led_point_brightness",
    category: MORE,
    json: reporterJson("point x %1 y %2 brightness", XY, "Number"),
    shadows: XY_SHADOWS,
    ts: "led.pointBrightness($X, $Y)",
    py: "led.point_brightness($X, $Y)",
    description: "Get the brightness state of the specified LED using x, y coordinates. (0,0) is upper left.",
    snippet: "point brightness x y",
  }),
  def({
    type: "led_brightness",
    category: MORE,
    json: reporterJson("brightness", [], "Number"),
    ts: "led.brightness()",
    py: "led.brightness()",
    description: "Get the screen brightness from 0 (off) to 255 (full bright).",
    snippet: "brightness",
  }),
  def({
    type: "led_set_brightness",
    category: MORE,
    json: statementJson("set brightness %1", [input("VALUE", "Number")]),
    shadows: { VALUE: slider(255, "0..255") },
    ts: "led.setBrightness($VALUE)",
    py: "led.set_brightness($VALUE)",
    description: "Set the screen brightness from 0 (off) to 255 (full bright).",
    snippet: "set brightness value",
  }),
  def({
    type: "led_enable",
    category: MORE,
    json: statementJson("led enable %1", [input("ON", "Boolean")]),
    shadows: { ON: bool(false) },
    ts: "led.enable($ON)",
    py: "led.enable($ON)",
    description: "Turns on or off the display",
    snippet: "enable on",
  }),
  def({
    type: "led_stop_animation",
    category: MORE,
    json: statementJson("stop animation"),
    ts: "led.stopAnimation()",
    py: "led.stop_animation()",
    description: "Cancels the current animation and clears other pending animations.",
    snippet: "stop animation",
  }),
  def({
    type: "led_set_display_mode",
    category: MORE,
    json: statementJson("set display mode %1", [
      dropdown("MODE", [
        ["black and white", "DisplayMode.BlackAndWhite"],
        ["greyscale", "DisplayMode.Greyscale"],
      ]),
    ]),
    ts: "led.setDisplayMode($MODE)",
    py: "led.set_display_mode($MODE)",
    description: "Sets the display mode between black and white and greyscale for rendering LEDs.",
    snippet: "set display mode mode",
  }),
];
