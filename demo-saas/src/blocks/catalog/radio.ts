/** Radio (#e3008c) and Radio › more. */
import type { CategoryId } from "../../contracts";
import {
  type CatalogBlockSpec,
  bool,
  def,
  dropdown,
  eventJson,
  input,
  num,
  reporterJson,
  statementJson,
  txt,
  variableField,
} from "./helpers";
import { eventSourceShadow, eventValueShadow } from "./control";

const C: CategoryId = "radio";
const MORE: CategoryId = "radio_more";

export const RADIO_BLOCKS: CatalogBlockSpec[] = [
  def({
    type: "radio_set_group",
    category: C,
    group: "Group",
    json: statementJson("radio set group %1", [input("ID", "Number")]),
    shadows: { ID: num(1) },
    ts: "radio.setGroup($ID)",
    py: "radio.set_group($ID)",
    description:
      "Sets the group id for radio communications. A micro:bit can only listen to one group ID at any time.",
    snippet: "set group id",
  }),
  def({
    type: "radio_send_number",
    category: C,
    group: "Send",
    json: statementJson("radio send number %1", [input("VALUE", "Number")]),
    shadows: { VALUE: num(0) },
    ts: "radio.sendNumber($VALUE)",
    py: "radio.send_number($VALUE)",
    description: "Broadcasts a number over radio to any connected micro:bit in the group.",
    snippet: "send number value",
  }),
  def({
    type: "radio_send_value",
    category: C,
    group: "Send",
    json: statementJson("radio send value %1 = %2", [input("NAME", "String"), input("VALUE", "Number")]),
    shadows: { NAME: txt("name"), VALUE: num(0) },
    ts: "radio.sendValue($NAME, $VALUE)",
    py: "radio.send_value($NAME, $VALUE)",
    description:
      "Broadcasts a name / value pair along with the device serial number and running time to any connected micro:bit in the group. The name can include no more than 8 characters.",
    snippet: "send value name value",
  }),
  def({
    type: "radio_send_string",
    category: C,
    group: "Send",
    json: statementJson("radio send string %1", [input("MSG", "String")]),
    shadows: { MSG: txt("") },
    ts: "radio.sendString($MSG)",
    py: "radio.send_string($MSG)",
    description:
      "Broadcasts a string along with the device serial number and running time to any connected micro:bit in the group.",
    snippet: "send string msg",
  }),
  def({
    type: "radio_on_received_number",
    category: C,
    group: "Receive",
    json: eventJson("on radio received %1", [variableField("RECEIVEDNUMBER", "receivedNumber")]),
    ts: "radio.onReceivedNumber(function ($RECEIVEDNUMBER) {\n$HANDLER\n})",
    py: "def on_received_number($RECEIVEDNUMBER):\n$HANDLER\nradio.on_received_number(on_received_number)",
    description: "Registers code to run when the radio receives a number.",
    snippet: "on received number receivedNumber",
    topLevel: true,
  }),
  def({
    type: "radio_on_received_value",
    category: C,
    group: "Receive",
    json: eventJson("on radio received %1 %2", [variableField("NAME", "name"), variableField("VALUE", "value")]),
    ts: "radio.onReceivedValue(function ($NAME, $VALUE) {\n$HANDLER\n})",
    py: "def on_received_value($NAME, $VALUE):\n$HANDLER\nradio.on_received_value(on_received_value)",
    description: "Registers code to run when the radio receives a key value pair.",
    snippet: "on received value name value",
    topLevel: true,
  }),
  def({
    type: "radio_on_received_string",
    category: C,
    group: "Receive",
    json: eventJson("on radio received %1", [variableField("RECEIVEDSTRING", "receivedString")]),
    ts: "radio.onReceivedString(function ($RECEIVEDSTRING) {\n$HANDLER\n})",
    py: "def on_received_string($RECEIVEDSTRING):\n$HANDLER\nradio.on_received_string(on_received_string)",
    description: "Registers code to run when the radio receives a string.",
    snippet: "on received string receivedString",
    topLevel: true,
  }),
  def({
    type: "radio_received_packet",
    category: C,
    group: "Receive",
    json: reporterJson(
      "received packet %1",
      [
        dropdown("TYPE", [
          ["signal strength", "RadioPacketProperty.SignalStrength"],
          ["time", "RadioPacketProperty.Time"],
          ["serial number", "RadioPacketProperty.SerialNumber"],
        ]),
      ],
      "Number",
    ),
    ts: "radio.receivedPacket($TYPE)",
    py: "radio.received_packet($TYPE)",
    description: "Returns properties of the last radio packet received.",
    snippet: "received packet type",
  }),
];

export const RADIO_MORE_BLOCKS: CatalogBlockSpec[] = [
  def({
    type: "radio_set_transmit_power",
    category: MORE,
    json: statementJson("radio set transmit power %1", [input("POWER", "Number")]),
    shadows: { POWER: num(7) },
    ts: "radio.setTransmitPower($POWER)",
    py: "radio.set_transmit_power($POWER)",
    description: "Change the output power level of the transmitter to the given value.",
    snippet: "set transmit power power",
  }),
  def({
    type: "radio_set_transmit_serial_number",
    category: MORE,
    json: statementJson("radio set transmit serial number %1", [input("TRANSMIT", "Boolean")]),
    shadows: { TRANSMIT: bool(true) },
    ts: "radio.setTransmitSerialNumber($TRANSMIT)",
    py: "radio.set_transmit_serial_number($TRANSMIT)",
    description: "Set the radio to transmit the serial number in each message.",
    snippet: "set transmit serial number transmit",
  }),
  def({
    type: "radio_set_frequency_band",
    category: MORE,
    json: statementJson("radio set frequency band %1", [input("BAND", "Number")]),
    shadows: { BAND: num(0) },
    ts: "radio.setFrequencyBand($BAND)",
    py: "radio.set_frequency_band($BAND)",
    description: "Change the transmission and reception band of the radio to the given channel",
    snippet: "set frequency band band",
  }),
  def({
    type: "radio_raise_event",
    category: MORE,
    json: statementJson("radio raise event from source %1 with value %2", [
      input("SRC", "Number"),
      input("VALUE", "Number"),
    ]),
    shadows: { SRC: eventSourceShadow(), VALUE: eventValueShadow() },
    ts: "radio.raiseEvent($SRC, $VALUE)",
    py: "radio.raise_event($SRC, $VALUE)",
    description: "Sends an event over radio to neighboring devices",
    snippet: "raise event src value",
  }),
];
