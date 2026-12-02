/** Serial (#002050, under Advanced) and Serial › more. */
import type { CategoryId, ShadowSpec } from "../../contracts";
import {
  type CatalogBlockSpec,
  type DropdownOptions,
  arrayOf,
  def,
  dropdown,
  eventJson,
  input,
  num,
  reporterJson,
  statementJson,
  txt,
} from "./helpers";

const C: CategoryId = "serial";
const MORE: CategoryId = "serial_more";

const SERIAL_PINS: DropdownOptions = ["P0", "P1", "P2", "P8", "P12", "P13", "P14", "P15", "P16", "USB_TX", "USB_RX"].map(
  (p) => [p, `SerialPin.${p}`],
);

const BAUD_RATES: DropdownOptions = ["115200", "57600", "38400", "31250", "28800", "19200", "14400", "9600", "4800", "2400", "1200"].map(
  (b) => [b, `BaudRate.BaudRate${b}`],
);

const DELIMITERS: DropdownOptions = [
  ["new line ( )", "Delimiters.NewLine"],
  [",", "Delimiters.Comma"],
  ["$", "Delimiters.Dollar"],
  [":", "Delimiters.Colon"],
  [".", "Delimiters.Fullstop"],
  ["#", "Delimiters.Hash"],
  ["carriage return ( )", "Delimiters.CarriageReturn"],
  ["space", "Delimiters.Space"],
  ["tab ( )", "Delimiters.Tab"],
  ["|", "Delimiters.Pipe"],
  [";", "Delimiters.SemiColon"],
];

const newLine = (): ShadowSpec => ({ type: "serial_delimiters", fields: { DELIMITER: "Delimiters.NewLine" } });

export const SERIAL_BLOCKS: CatalogBlockSpec[] = [
  def({
    type: "serial_write_line",
    category: C,
    json: statementJson("serial write line %1", [input("TEXT", "String")]),
    shadows: { TEXT: txt("") },
    ts: "serial.writeLine($TEXT)",
    py: "serial.write_line($TEXT)",
    description: "Print a line of text to the serial port",
    snippet: "write line text",
  }),
  def({
    type: "serial_write_number",
    category: C,
    json: statementJson("serial write number %1", [input("VALUE", "Number")]),
    shadows: { VALUE: num(0) },
    ts: "serial.writeNumber($VALUE)",
    py: "serial.write_number($VALUE)",
    description: "Print a numeric value to the serial port",
    snippet: "write number value",
  }),
  def({
    type: "serial_write_value",
    category: C,
    json: statementJson("serial write value %1 = %2", [input("NAME", "String"), input("VALUE", "Number")]),
    shadows: { NAME: txt("x"), VALUE: num(0) },
    ts: "serial.writeValue($NAME, $VALUE)",
    py: "serial.write_value($NAME, $VALUE)",
    description: "Write a name:value pair as a line to the serial port.",
    snippet: "write value name value",
  }),
  def({
    type: "serial_write_string",
    category: C,
    json: statementJson("serial write string %1", [input("TEXT", "String")]),
    shadows: { TEXT: txt("") },
    ts: "serial.writeString($TEXT)",
    py: "serial.write_string($TEXT)",
    description: "Send a piece of text through the serial connection.",
    snippet: "write string text",
  }),
  def({
    type: "serial_write_numbers",
    category: C,
    json: statementJson("serial write numbers %1", [input("VALUES", "Array")]),
    shadows: { VALUES: arrayOf([num(0), num(1)]) },
    ts: "serial.writeNumbers($VALUES)",
    py: "serial.write_numbers($VALUES)",
    description: "Print an array of numeric values as CSV to the serial port",
    snippet: "write numbers values",
  }),
  def({
    type: "serial_read_line",
    category: C,
    json: reporterJson("serial read line", [], "String"),
    ts: "serial.readLine()",
    py: "serial.read_line()",
    description: "Read a line of text from the serial port.",
    snippet: "read line",
  }),
  def({
    type: "serial_read_until",
    category: C,
    json: reporterJson("serial read until %1", [input("DELIMITER", "String")], "String"),
    shadows: { DELIMITER: newLine() },
    ts: "serial.readUntil($DELIMITER)",
    py: "serial.read_until($DELIMITER)",
    description: "Read a text from the serial port until a delimiter is found.",
    snippet: "read until delimiter",
  }),
  def({
    type: "serial_on_data_received",
    category: C,
    json: eventJson("serial on data received %1", [input("DELIMITERS", "String")]),
    shadows: { DELIMITERS: newLine() },
    ts: "serial.onDataReceived($DELIMITERS, function () {\n$HANDLER\n})",
    py: "def on_data_received():\n$HANDLER\nserial.on_data_received($DELIMITERS, on_data_received)",
    description: "Registers an event to be fired when one of the delimiter is matched.",
    snippet: "on data received delimiters",
    topLevel: true,
  }),
  def({
    type: "serial_read_string",
    category: C,
    json: reporterJson("serial read string", [], "String"),
    ts: "serial.readString()",
    py: "serial.read_string()",
    description: "Read the buffered received data as a string",
    snippet: "read string",
  }),
  def({
    type: "serial_redirect",
    category: C,
    json: statementJson("serial redirect to TX %1 RX %2 at baud rate %3", [
      dropdown("TX", SERIAL_PINS),
      dropdown("RX", SERIAL_PINS),
      dropdown("RATE", BAUD_RATES),
    ]),
    fields: { TX: "SerialPin.P0", RX: "SerialPin.P1", RATE: "BaudRate.BaudRate115200" },
    ts: "serial.redirect($TX, $RX, $RATE)",
    py: "serial.redirect($TX, $RX, $RATE)",
    description: "Set the serial input and output to use pins instead of the USB connection.",
    snippet: "redirect tx rx rate",
  }),
  def({
    type: "serial_redirect_to_usb",
    category: C,
    json: statementJson("serial redirect to USB"),
    ts: "serial.redirectToUSB()",
    py: "serial.redirect_to_usb()",
    description: "Direct the serial input and output to use the USB connection.",
    snippet: "redirect to USB",
  }),

  /* ---------------- hidden helper ---------------- */

  def({
    type: "serial_delimiters",
    category: C,
    json: reporterJson("%1", [dropdown("DELIMITER", DELIMITERS)], "String"),
    ts: "serial.delimiters($DELIMITER)",
    py: "serial.delimiters($DELIMITER)",
    description: "Returns the delimiter corresponding string",
    hidden: true,
  }),
];

export const SERIAL_MORE_BLOCKS: CatalogBlockSpec[] = [
  def({
    type: "serial_set_tx_buffer_size",
    category: MORE,
    json: statementJson("serial set tx buffer size to %1", [input("SIZE", "Number")]),
    shadows: { SIZE: num(32) },
    ts: "serial.setTxBufferSize($SIZE)",
    py: "serial.set_tx_buffer_size($SIZE)",
    description: "Sets the size of the TX buffer",
    snippet: "set tx buffer size size",
  }),
  def({
    type: "serial_set_rx_buffer_size",
    category: MORE,
    json: statementJson("serial set rx buffer size to %1", [input("SIZE", "Number")]),
    shadows: { SIZE: num(32) },
    ts: "serial.setRxBufferSize($SIZE)",
    py: "serial.set_rx_buffer_size($SIZE)",
    description: "Sets the size of the RX buffer",
    snippet: "set rx buffer size size",
  }),
  def({
    type: "serial_read_buffer",
    category: MORE,
    json: reporterJson("serial read buffer %1", [input("LENGTH", "Number")], null),
    shadows: { LENGTH: num(0) },
    ts: "serial.readBuffer($LENGTH)",
    py: "serial.read_buffer($LENGTH)",
    description: "Read multiple characters from the receive buffer. If length is positive, pauses until enough characters are present.",
    snippet: "read buffer length",
  }),
  def({
    type: "serial_write_buffer",
    category: MORE,
    json: statementJson("serial write buffer %1", [input("BUFFER")]),
    ts: "serial.writeBuffer($BUFFER)",
    py: "serial.write_buffer($BUFFER)",
    description: "Send a buffer through serial connection",
    snippet: "write buffer buffer",
    code: "serial.writeBuffer(serial.readBuffer(0))",
  }),
  def({
    type: "serial_set_write_line_padding",
    category: MORE,
    json: statementJson("serial set write line padding to %1", [input("SIZE", "Number")]),
    shadows: { SIZE: num(0) },
    ts: "serial.setWriteLinePadding($SIZE)",
    py: "serial.set_write_line_padding($SIZE)",
    description: "Sets the padding of the write line, so that each line has the same length.",
    snippet: "set write line padding size",
  }),
  def({
    type: "serial_set_baud_rate",
    category: MORE,
    group: "Configuration",
    json: statementJson("serial set baud rate %1", [dropdown("RATE", BAUD_RATES)]),
    ts: "serial.setBaudRate($RATE)",
    py: "serial.set_baud_rate($RATE)",
    description: "Set the baud rate of the serial port",
    snippet: "set baud rate rate",
  }),
];
