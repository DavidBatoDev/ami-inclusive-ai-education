/** Pins (#b22222, under Advanced) and Pins › more. */
import type { CategoryId } from "../../contracts";
import {
  type CatalogBlockSpec,
  type DropdownOptions,
  bool,
  def,
  dropdown,
  eventJson,
  input,
  num,
  reporterJson,
  slider,
  statementJson,
} from "./helpers";

const C: CategoryId = "pins";
const MORE: CategoryId = "pins_more";

const EDGE_PINS = ["P0", "P1", "P2", "P3", "P4", "P5", "P6", "P7", "P8", "P9", "P10", "P11", "P12", "P13", "P14", "P15", "P16", "P19", "P20"];

const pinOptions = (enumName: string, pins: string[]): DropdownOptions => pins.map((p) => [p, `${enumName}.${p}`]);

const DIGITAL_PINS = pinOptions("DigitalPin", EDGE_PINS);
const ANALOG_PINS = pinOptions("AnalogPin", EDGE_PINS);
const ANALOG_READ_PINS = pinOptions("AnalogPin", ["P0", "P1", "P2", "P3", "P4", "P10"]);

const PULSE_VALUES: DropdownOptions = [
  ["high", "PulseValue.High"],
  ["low", "PulseValue.Low"],
];

const NUMBER_FORMATS: DropdownOptions = [
  "Int8LE", "UInt8LE", "Int16LE", "UInt16LE", "Int32LE",
  "Int8BE", "UInt8BE", "Int16BE", "UInt16BE", "Int32BE",
  "UInt32LE", "UInt32BE", "Float32LE", "Float64LE", "Float32BE", "Float64BE",
].map((f) => [f, `NumberFormat.${f}`]);

export const PINS_BLOCKS: CatalogBlockSpec[] = [
  def({
    type: "pins_digital_read_pin",
    category: C,
    json: reporterJson("digital read pin %1", [dropdown("NAME", DIGITAL_PINS)], "Number"),
    ts: "pins.digitalReadPin($NAME)",
    py: "pins.digital_read_pin($NAME)",
    description: "Read the specified pin or connector as either 0 or 1",
    snippet: "digital read pin name",
  }),
  def({
    type: "pins_digital_write_pin",
    category: C,
    json: statementJson("digital write pin %1 to %2", [dropdown("NAME", DIGITAL_PINS), input("VALUE", "Number")]),
    shadows: { VALUE: slider(0, "0..1") },
    ts: "pins.digitalWritePin($NAME, $VALUE)",
    py: "pins.digital_write_pin($NAME, $VALUE)",
    description: "Set a pin or connector value to either 0 or 1.",
    snippet: "digital write pin name value",
  }),
  def({
    type: "pins_analog_read_pin",
    category: C,
    json: reporterJson("analog read pin %1", [dropdown("NAME", ANALOG_READ_PINS)], "Number"),
    ts: "pins.analogReadPin($NAME)",
    py: "pins.analog_read_pin($NAME)",
    description: "Read the connector value as analog, that is, as a value comprised between 0 and 1023.",
    snippet: "analog read pin name",
  }),
  def({
    type: "pins_analog_write_pin",
    category: C,
    json: statementJson("analog write pin %1 to %2", [dropdown("NAME", ANALOG_PINS), input("VALUE", "Number")]),
    shadows: { VALUE: slider(1023, "0..1023") },
    ts: "pins.analogWritePin($NAME, $VALUE)",
    py: "pins.analog_write_pin($NAME, $VALUE)",
    description: "Set the connector value as analog. Value must be comprised between 0 and 1023.",
    snippet: "analog write pin name value",
  }),
  def({
    type: "pins_map",
    category: C,
    json: reporterJson(
      "map %1 from low %2 high %3 to low %4 high %5",
      [
        input("VALUE", "Number"),
        input("FROM_LOW", "Number"),
        input("FROM_HIGH", "Number"),
        input("TO_LOW", "Number"),
        input("TO_HIGH", "Number"),
      ],
      "Number",
      { inline: false },
    ),
    shadows: { VALUE: num(0), FROM_LOW: num(0), FROM_HIGH: num(1023), TO_LOW: num(0), TO_HIGH: num(4) },
    ts: "pins.map($VALUE, $FROM_LOW, $FROM_HIGH, $TO_LOW, $TO_HIGH)",
    py: "pins.map($VALUE, $FROM_LOW, $FROM_HIGH, $TO_LOW, $TO_HIGH)",
    description:
      "Map a number from one range to another. That is, a value of from low would get mapped to to low, a value of from high to to high, values in-between to values in-between, etc.",
    snippet: "map value fromLow fromHigh toLow toHigh",
  }),
  def({
    type: "pins_analog_set_period",
    category: C,
    json: statementJson("analog set period pin %1 to (µs) %2", [dropdown("PIN", ANALOG_PINS), input("MICROS", "Number")]),
    shadows: { MICROS: num(20000) },
    ts: "pins.analogSetPeriod($PIN, $MICROS)",
    py: "pins.analog_set_period($PIN, $MICROS)",
    description:
      "Configure the pulse-width modulation (PWM) period of the analog output in microseconds. If this pin is not configured as an analog output (using analog write pin), the operation has no effect.",
    snippet: "analog set period pin micros",
  }),
  def({
    type: "pins_set_audio_pin",
    category: C,
    json: statementJson("set audio pin %1", [dropdown("NAME", ANALOG_PINS)]),
    ts: "pins.setAudioPin($NAME)",
    py: "pins.set_audio_pin($NAME)",
    description: "Set the pin used when using analog pitch or music.",
    snippet: "set audio pin name",
  }),
  def({
    type: "pins_set_audio_pin_enabled",
    category: C,
    json: statementJson("set audio pin enabled %1", [input("ENABLED", "Boolean")]),
    shadows: { ENABLED: bool(false) },
    ts: "pins.setAudioPinEnabled($ENABLED)",
    py: "pins.set_audio_pin_enabled($ENABLED)",
    description: "Sets whether or not audio will be output using a pin on the edge connector.",
    snippet: "set audio pin enabled enabled",
  }),
  def({
    type: "pins_servo_write_pin",
    category: C,
    group: "Servo",
    json: statementJson("servo write pin %1 to %2", [dropdown("NAME", ANALOG_PINS), input("VALUE", "Number")]),
    shadows: { VALUE: slider(180, "0..180") },
    ts: "pins.servoWritePin($NAME, $VALUE)",
    py: "pins.servo_write_pin($NAME, $VALUE)",
    description:
      "Write a value to the servo, controlling the shaft accordingly. On a standard servo, this will set the angle of the shaft (in degrees), moving the shaft to that orientation. On a continuous rotation servo, this will set the speed of the servo (with 0 being full-speed in one direction, 180 being full speed in the other, and a value near 90 being no movement).",
    snippet: "servo write pin name value",
  }),
  def({
    type: "pins_servo_set_pulse",
    category: C,
    group: "Servo",
    json: statementJson("servo set pulse pin %1 to (µs) %2", [dropdown("NAME", ANALOG_PINS), input("MICROS", "Number")]),
    shadows: { MICROS: num(1500) },
    ts: "pins.servoSetPulse($NAME, $MICROS)",
    py: "pins.servo_set_pulse($NAME, $MICROS)",
    description:
      "Configure the IO pin as an analog/pwm output and set a pulse width. The period is 20 ms period and the pulse width is set based on the value given in microseconds or 1/1000 milliseconds.",
    snippet: "servo set pulse name micros",
  }),
];

export const PINS_MORE_BLOCKS: CatalogBlockSpec[] = [
  def({
    type: "pins_digital_pin",
    category: MORE,
    json: reporterJson("digital pin %1", [dropdown("PIN", DIGITAL_PINS)], "Number"),
    ts: "$PIN",
    py: "$PIN",
    order: "MEMBER",
    description: "Returns the digital pin number.",
    snippet: "DigitalPin",
    code: "DigitalPin.P0",
  }),
  def({
    type: "pins_analog_pin",
    category: MORE,
    json: reporterJson("analog pin %1", [dropdown("PIN", ANALOG_PINS)], "Number"),
    ts: "$PIN",
    py: "$PIN",
    order: "MEMBER",
    description: "Returns the analog pin number.",
    snippet: "AnalogPin",
    code: "AnalogPin.P0",
  }),
  def({
    type: "pins_set_pull",
    category: MORE,
    json: statementJson("set pull pin %1 to %2", [
      dropdown("NAME", DIGITAL_PINS),
      dropdown("PULL", [
        ["up", "PinPullMode.PullUp"],
        ["down", "PinPullMode.PullDown"],
        ["none", "PinPullMode.PullNone"],
      ]),
    ]),
    ts: "pins.setPull($NAME, $PULL)",
    py: "pins.set_pull($NAME, $PULL)",
    description: "Configure the pull direction of a pin.",
    snippet: "set pull name pull",
  }),
  def({
    type: "pins_analog_pitch",
    category: MORE,
    json: statementJson("analog pitch %1 for (ms) %2", [input("FREQUENCY", "Number"), input("MS", "Number")]),
    shadows: { FREQUENCY: num(0), MS: num(0) },
    ts: "pins.analogPitch($FREQUENCY, $MS)",
    py: "pins.analog_pitch($FREQUENCY, $MS)",
    description:
      "Emit a Pulse-width modulation (PWM) signal to the current pitch pin. Use analog set pitch pin to define the pitch pin.",
    snippet: "analog pitch frequency ms",
  }),
  def({
    type: "pins_set_events",
    category: MORE,
    json: statementJson("set pin %1 to emit %2 events", [
      dropdown("NAME", DIGITAL_PINS),
      dropdown("TYPE", [
        ["edge", "PinEventType.Edge"],
        ["pulse", "PinEventType.Pulse"],
        ["touch", "PinEventType.Touch"],
        ["none", "PinEventType.None"],
      ]),
    ]),
    ts: "pins.setEvents($NAME, $TYPE)",
    py: "pins.set_events($NAME, $TYPE)",
    description: "Configure the events emitted by this pin. Events can be subscribed to using on event from.",
    snippet: "set events name type",
  }),
  def({
    type: "pins_analog_set_pitch_pin",
    category: MORE,
    json: statementJson("analog set pitch pin %1", [dropdown("NAME", ANALOG_PINS)]),
    ts: "pins.analogSetPitchPin($NAME)",
    py: "pins.analog_set_pitch_pin($NAME)",
    description: "Set the pin used when using analog pitch or music.",
    snippet: "analog set pitch pin name",
  }),
  /*
   * py custom: handler name = "on_pulsed_" + pin + "_" + high | low:
   *   def on_pulsed_p0_high():
   *       <HANDLER>
   *   pins.on_pulsed(DigitalPin.P0, PulseValue.HIGH, on_pulsed_p0_high)
   */
  def({
    type: "pins_on_pulsed",
    category: MORE,
    group: "Pulse",
    json: eventJson("on pin %1 pulsed %2", [dropdown("NAME", DIGITAL_PINS), dropdown("PULSE", PULSE_VALUES)]),
    ts: "pins.onPulsed($NAME, $PULSE, function () {\n$HANDLER\n})",
    py: "custom",
    description:
      "Configure the specified pin as digital input and generate events where the timestamp is the duration that this pin was either high or low.",
    snippet: "on pulsed name pulse",
    topLevel: true,
  }),
  def({
    type: "pins_pulse_duration",
    category: MORE,
    group: "Pulse",
    json: reporterJson("pulse duration (µs)", [], "Number"),
    ts: "pins.pulseDuration()",
    py: "pins.pulse_duration()",
    description: "Get the duration of the last pulse in microseconds. This function should be called from an on pin pulsed handler.",
    snippet: "pulse duration",
  }),
  def({
    type: "pins_pulse_in",
    category: MORE,
    group: "Pulse",
    json: reporterJson("pulse in (µs) pin %1 pulsed %2", [dropdown("NAME", DIGITAL_PINS), dropdown("VALUE", PULSE_VALUES)], "Number"),
    ts: "pins.pulseIn($NAME, $VALUE)",
    py: "pins.pulse_in($NAME, $VALUE)",
    description: "Return the duration of a pulse at a pin in microseconds.",
    snippet: "pulse in name value",
  }),
  def({
    type: "pins_i2c_read_number",
    category: MORE,
    group: "I2C",
    json: reporterJson(
      "i2c read number at address %1 of format %2 repeated %3",
      [input("ADDRESS", "Number"), dropdown("FORMAT", NUMBER_FORMATS), input("REPEATED", "Boolean")],
      "Number",
    ),
    shadows: { ADDRESS: num(0), REPEATED: bool(false) },
    ts: "pins.i2cReadNumber($ADDRESS, $FORMAT, $REPEATED)",
    py: "pins.i2c_read_number($ADDRESS, $FORMAT, $REPEATED)",
    description: "Read one number from 7-bit I2C address.",
    snippet: "i2c read number address format repeated",
  }),
  def({
    type: "pins_i2c_write_number",
    category: MORE,
    group: "I2C",
    json: statementJson(
      "i2c write number at address %1 with value %2 of format %3 repeated %4",
      [input("ADDRESS", "Number"), input("VALUE", "Number"), dropdown("FORMAT", NUMBER_FORMATS), input("REPEATED", "Boolean")],
      { inline: false },
    ),
    shadows: { ADDRESS: num(0), VALUE: num(0), REPEATED: bool(false) },
    ts: "pins.i2cWriteNumber($ADDRESS, $VALUE, $FORMAT, $REPEATED)",
    py: "pins.i2c_write_number($ADDRESS, $VALUE, $FORMAT, $REPEATED)",
    description: "Write one number to a 7-bit I2C address.",
    snippet: "i2c write number address value format repeated",
  }),
  def({
    type: "pins_spi_frequency",
    category: MORE,
    group: "SPI",
    json: statementJson("spi frequency %1", [input("FREQUENCY", "Number")]),
    shadows: { FREQUENCY: num(1000000) },
    ts: "pins.spiFrequency($FREQUENCY)",
    py: "pins.spi_frequency($FREQUENCY)",
    description: "Set the SPI frequency",
    snippet: "spi frequency frequency",
  }),
  def({
    type: "pins_spi_format",
    category: MORE,
    group: "SPI",
    json: statementJson("spi format bits %1 mode %2", [input("BITS", "Number"), input("MODE", "Number")]),
    shadows: { BITS: num(8), MODE: num(3) },
    ts: "pins.spiFormat($BITS, $MODE)",
    py: "pins.spi_format($BITS, $MODE)",
    description: "Set the SPI bits and mode",
    snippet: "spi format bits mode",
  }),
  def({
    type: "pins_spi_write",
    category: MORE,
    group: "SPI",
    json: reporterJson("spi write %1", [input("VALUE", "Number")], "Number"),
    shadows: { VALUE: num(0) },
    ts: "pins.spiWrite($VALUE)",
    py: "pins.spi_write($VALUE)",
    description: "Write to the SPI slave and return the response",
    snippet: "spi write value",
  }),
  def({
    type: "pins_spi_pins",
    category: MORE,
    group: "SPI",
    json: statementJson("spi set pins MOSI %1 MISO %2 SCK %3", [
      dropdown("MOSI", DIGITAL_PINS),
      dropdown("MISO", DIGITAL_PINS),
      dropdown("SCK", DIGITAL_PINS),
    ]),
    ts: "pins.spiPins($MOSI, $MISO, $SCK)",
    py: "pins.spi_pins($MOSI, $MISO, $SCK)",
    description: "Set the MOSI, MISO, SCK pins used by the SPI connection",
    snippet: "spi pins mosi miso sck",
  }),
  def({
    type: "pins_touch_set_mode",
    category: MORE,
    group: "micro:bit (V2)",
    json: statementJson("set %1 to touch mode %2", [
      dropdown("NAME", [
        ["P0", "TouchTarget.P0"],
        ["P1", "TouchTarget.P1"],
        ["P2", "TouchTarget.P2"],
        ["logo", "TouchTarget.LOGO"],
      ]),
      dropdown("MODE", [
        ["capacitive", "TouchTargetMode.Capacitive"],
        ["resistive", "TouchTargetMode.Resistive"],
      ]),
    ]),
    ts: "pins.touchSetMode($NAME, $MODE)",
    py: "pins.touch_set_mode($NAME, $MODE)",
    description: "Sets the touch mode for the specified pin or logo.",
    snippet: "touch set mode name mode",
  }),
];
