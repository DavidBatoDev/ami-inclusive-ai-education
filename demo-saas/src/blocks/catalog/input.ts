/** Input (#d400d4) and Input › more. */
import type { CategoryId } from "../../contracts";
import { GESTURES } from "../../shared/microbit";
import {
  type CatalogBlockSpec,
  type DropdownOptions,
  def,
  dropdown,
  eventJson,
  input,
  num,
  reporterJson,
  statementJson,
} from "./helpers";

const C: CategoryId = "input";
const MORE: CategoryId = "input_more";
const V2 = "micro:bit (V2)";

const BUTTONS: DropdownOptions = [
  ["A", "Button.A"],
  ["B", "Button.B"],
  ["A+B", "Button.AB"],
];

const GESTURE_OPTIONS: DropdownOptions = GESTURES.map((g) => [g.label, `Gesture.${g.name}`]);

const TOUCH_PINS: DropdownOptions = [
  ["P0", "TouchPin.P0"],
  ["P1", "TouchPin.P1"],
  ["P2", "TouchPin.P2"],
];

const DIMENSIONS: DropdownOptions = [
  ["x", "Dimension.X"],
  ["y", "Dimension.Y"],
  ["z", "Dimension.Z"],
  ["strength", "Dimension.Strength"],
];

const SOUND_TYPES: DropdownOptions = [
  ["loud", "DetectedSound.Loud"],
  ["quiet", "DetectedSound.Quiet"],
];

export const INPUT_BLOCKS: CatalogBlockSpec[] = [
  /*
   * py custom: handler name = "on_button_pressed_" + lower-case member (a, b, ab):
   *   def on_button_pressed_a():
   *       <HANDLER>
   *   input.on_button_pressed(Button.A, on_button_pressed_a)
   */
  def({
    type: "input_on_button_pressed",
    category: C,
    json: eventJson("on button %1 pressed", [dropdown("BUTTON", BUTTONS)]),
    ts: "input.onButtonPressed($BUTTON, function () {\n$HANDLER\n})",
    py: "custom",
    description: "Do something when a button (A, B or both A+B) is pushed and released again.",
    snippet: "on button pressed button",
    topLevel: true,
  }),
  /*
   * py custom: handler name = "on_gesture_" + snake-case member (shake, logo_up, three_g ...):
   *   def on_gesture_shake():
   *       <HANDLER>
   *   input.on_gesture(Gesture.SHAKE, on_gesture_shake)
   */
  def({
    type: "input_on_gesture",
    category: C,
    json: eventJson("on %1", [dropdown("GESTURE", GESTURE_OPTIONS)]),
    ts: "input.onGesture($GESTURE, function () {\n$HANDLER\n})",
    py: "custom",
    description: "Do something when when a gesture is done (like shaking the micro:bit).",
    snippet: "on gesture gesture",
    topLevel: true,
  }),
  /*
   * custom: EVENT picks the API.
   *   pressed  -> TS: input.onPinPressed(TouchPin.P0, function () {\n<HANDLER>\n})
   *               Py: def on_pin_pressed_p0():\n    <HANDLER>\ninput.on_pin_pressed(TouchPin.P0, on_pin_pressed_p0)
   *   released -> TS: input.onPinReleased(TouchPin.P0, function () {\n<HANDLER>\n})
   *               Py: def on_pin_released_p0():\n    <HANDLER>\ninput.on_pin_released(TouchPin.P0, on_pin_released_p0)
   * Decompile input.onPinPressed to this block; input.onPinReleased to input_on_pin_released.
   */
  def({
    type: "input_on_pin_pressed",
    category: C,
    json: eventJson("on pin %1 %2", [
      dropdown("NAME", TOUCH_PINS),
      dropdown("EVENT", [
        ["pressed", "TouchButtonEvent.Pressed"],
        ["released", "TouchButtonEvent.Released"],
      ]),
    ]),
    ts: "custom",
    py: "custom",
    description: "Do something when a pin is touched and released again (while also touching the GND pin).",
    snippet: "on pin pressed name",
    topLevel: true,
    code: "input.onPinPressed(TouchPin.P0, function () {\n    \n})",
  }),
  def({
    type: "input_button_is_pressed",
    category: C,
    json: reporterJson("button %1 is pressed", [dropdown("BUTTON", BUTTONS)], "Boolean"),
    ts: "input.buttonIsPressed($BUTTON)",
    py: "input.button_is_pressed($BUTTON)",
    description: "Get the button state (pressed or not) for A and B.",
    snippet: "button is pressed button",
  }),
  def({
    type: "input_acceleration",
    category: C,
    json: reporterJson("acceleration (mg) %1", [dropdown("DIMENSION", DIMENSIONS)], "Number"),
    ts: "input.acceleration($DIMENSION)",
    py: "input.acceleration($DIMENSION)",
    description:
      "Get the acceleration value in milli-gravitys (when the board is laying flat with the screen up, x=0, y=0 and z=-1024)",
    snippet: "acceleration dimension",
  }),
  def({
    type: "input_pin_is_pressed",
    category: C,
    json: reporterJson("pin %1 is pressed", [dropdown("NAME", TOUCH_PINS)], "Boolean"),
    ts: "input.pinIsPressed($NAME)",
    py: "input.pin_is_pressed($NAME)",
    description: "Get the pin state (pressed or not). Requires to hold the ground to close the circuit.",
    snippet: "pin is pressed name",
  }),
  def({
    type: "input_light_level",
    category: C,
    json: reporterJson("light level", [], "Number"),
    ts: "input.lightLevel()",
    py: "input.light_level()",
    description: "Reads the light level applied to the LED screen in a range from 0 (dark) to 255 bright.",
    snippet: "light level",
  }),
  def({
    type: "input_compass_heading",
    category: C,
    json: reporterJson("compass heading (°)", [], "Number"),
    ts: "input.compassHeading()",
    py: "input.compass_heading()",
    description: "Get the current compass heading in degrees.",
    snippet: "compass heading",
  }),
  def({
    type: "input_temperature",
    category: C,
    json: reporterJson("temperature (°C)", [], "Number"),
    ts: "input.temperature()",
    py: "input.temperature()",
    description: "Gets the temperature in Celsius degrees (°C).",
    snippet: "temperature",
  }),
  def({
    type: "input_is_gesture",
    category: C,
    json: reporterJson("is %1 gesture", [dropdown("GESTURE", GESTURE_OPTIONS)], "Boolean"),
    ts: "input.isGesture($GESTURE)",
    py: "input.is_gesture($GESTURE)",
    description: "Tests if a gesture is currently detected.",
    snippet: "is gesture gesture",
  }),
  /*
   * py custom: handler name = "on_sound_" + loud | quiet:
   *   def on_sound_loud():
   *       <HANDLER>
   *   input.on_sound(DetectedSound.LOUD, on_sound_loud)
   */
  def({
    type: "input_on_sound",
    category: C,
    group: V2,
    json: eventJson("on %1 sound", [dropdown("SOUND", SOUND_TYPES)]),
    ts: "input.onSound($SOUND, function () {\n$HANDLER\n})",
    py: "custom",
    description: "Registers an event that runs when a loud or quiet sound is detected",
    snippet: "on sound sound",
    topLevel: true,
  }),
  /*
   * py custom: handler name = "on_logo_" + pressed | released | touched | long_pressed:
   *   def on_logo_pressed():
   *       <HANDLER>
   *   input.on_logo_event(TouchButtonEvent.PRESSED, on_logo_pressed)
   */
  def({
    type: "input_on_logo_event",
    category: C,
    group: V2,
    json: eventJson("on logo %1", [
      dropdown("ACTION", [
        ["pressed", "TouchButtonEvent.Pressed"],
        ["released", "TouchButtonEvent.Released"],
        ["touched", "TouchButtonEvent.Touched"],
        ["long pressed", "TouchButtonEvent.LongPressed"],
      ]),
    ]),
    ts: "input.onLogoEvent($ACTION, function () {\n$HANDLER\n})",
    py: "custom",
    description: "Do something when the logo is touched and released again.",
    snippet: "on logo event action",
    topLevel: true,
  }),
  def({
    type: "input_logo_is_pressed",
    category: C,
    group: V2,
    json: reporterJson("logo is pressed", [], "Boolean"),
    ts: "input.logoIsPressed()",
    py: "input.logo_is_pressed()",
    description: "Get the logo state (pressed or not).",
    snippet: "logo is pressed",
  }),
  def({
    type: "input_sound_level",
    category: C,
    group: V2,
    json: reporterJson("sound level", [], "Number"),
    ts: "input.soundLevel()",
    py: "input.sound_level()",
    description: "Reads the loudness through the microphone from 0 (silent) to 255 (loud)",
    snippet: "sound level",
  }),
];

export const INPUT_MORE_BLOCKS: CatalogBlockSpec[] = [
  def({
    type: "input_calibrate_compass",
    category: MORE,
    json: statementJson("calibrate compass"),
    ts: "input.calibrateCompass()",
    py: "input.calibrate_compass()",
    description: "Obsolete, compass calibration is automatic.",
    snippet: "calibrate compass",
  }),
  def({
    type: "input_magnetic_force",
    category: MORE,
    json: reporterJson("magnetic force (µT) %1", [dropdown("DIMENSION", DIMENSIONS)], "Number"),
    ts: "input.magneticForce($DIMENSION)",
    py: "input.magnetic_force($DIMENSION)",
    description: "Get the magnetic force value in micro-Teslas (µT).",
    snippet: "magnetic force dimension",
  }),
  def({
    type: "input_rotation",
    category: MORE,
    json: reporterJson(
      "rotation (°) %1",
      [
        dropdown("KIND", [
          ["pitch", "Rotation.Pitch"],
          ["roll", "Rotation.Roll"],
        ]),
      ],
      "Number",
    ),
    ts: "input.rotation($KIND)",
    py: "input.rotation($KIND)",
    description: "The pitch or roll of the device, rotation along the x-axis or y-axis, in degrees.",
    snippet: "rotation kind",
  }),
  def({
    type: "input_running_time",
    category: MORE,
    json: reporterJson("running time (ms)", [], "Number"),
    ts: "input.runningTime()",
    py: "input.running_time()",
    description: "Gets the number of milliseconds elapsed since power on.",
    snippet: "running time",
  }),
  def({
    type: "input_running_time_micros",
    category: MORE,
    json: reporterJson("running time (micros)", [], "Number"),
    ts: "input.runningTimeMicros()",
    py: "input.running_time_micros()",
    description: "Gets the number of microseconds elapsed since power on.",
    snippet: "running time micros",
  }),
  /*
   * py custom: handler name = "on_pin_released_" + p0 | p1 | p2:
   *   def on_pin_released_p0():
   *       <HANDLER>
   *   input.on_pin_released(TouchPin.P0, on_pin_released_p0)
   */
  def({
    type: "input_on_pin_released",
    category: MORE,
    json: eventJson("on pin %1 released", [dropdown("NAME", TOUCH_PINS)]),
    ts: "input.onPinReleased($NAME, function () {\n$HANDLER\n})",
    py: "custom",
    description: "Do something when a pin is released.",
    snippet: "on pin released name",
    topLevel: true,
  }),
  def({
    type: "input_set_accelerometer_range",
    category: MORE,
    json: statementJson("set accelerometer range %1", [
      dropdown("RANGE", [
        ["1g", "AcceleratorRange.OneG"],
        ["2g", "AcceleratorRange.TwoG"],
        ["4g", "AcceleratorRange.FourG"],
        ["8g", "AcceleratorRange.EightG"],
      ]),
    ]),
    ts: "input.setAccelerometerRange($RANGE)",
    py: "input.set_accelerometer_range($RANGE)",
    description: "Sets the accelerometer measurement range in gravities.",
    snippet: "set accelerometer range range",
  }),
  def({
    type: "input_set_sound_threshold",
    category: MORE,
    group: V2,
    json: statementJson("set %1 sound threshold to %2", [
      dropdown("SOUND", [
        ["loud", "SoundThreshold.Loud"],
        ["quiet", "SoundThreshold.Quiet"],
      ]),
      input("THRESHOLD", "Number"),
    ]),
    shadows: { THRESHOLD: num(128) },
    ts: "input.setSoundThreshold($SOUND, $THRESHOLD)",
    py: "input.set_sound_threshold($SOUND, $THRESHOLD)",
    description: "Sets the threshold for a sound type.",
    snippet: "set sound threshold sound threshold",
  }),
];
