/** `radio` namespace: groups, send / receive numbers, values, strings, buffers and events between boards. */
import type { BoardRuntime, RadioPacket } from "../board";
import { ID } from "../enums";
import type { Handler } from "../scheduler";

const MAX_STRING = 19;
const MAX_NAME = 8;

export function createRadio(board: BoardRuntime) {
  const bus = board.bus;
  const state = {
    group: 0,
    band: 7,
    power: 6,
    transmitSerial: false,
    last: null as RadioPacket | null,
  };

  function packet(kind: RadioPacket["kind"], fields: Partial<RadioPacket>): RadioPacket {
    return {
      kind,
      group: state.group,
      band: state.band,
      num: 0,
      name: "",
      text: "",
      bytes: [],
      time: board.runningTimeMs(),
      serial: state.transmitSerial ? board.serialNumber : 0,
      signal: -42 - (7 - state.power) * 4,
      ...fields,
    };
  }

  function send(p: RadioPacket): void {
    board.sched.check();
    board.radioSend(p);
  }

  board.radioReceiver = (p: RadioPacket) => {
    if (p.group !== state.group || p.band !== state.band) return;
    if (p.kind === "event") {
      board.raise(p.num, Number(p.text) || 0);
      return;
    }
    state.last = p;
    switch (p.kind) {
      case "number":
        bus.fireKey("radio:number", [p.num]);
        break;
      case "value":
        bus.fireKey("radio:value", [p.name, p.num]);
        break;
      case "string":
        bus.fireKey("radio:string", [p.text]);
        break;
      case "buffer":
        bus.fireKey("radio:buffer", [Uint8Array.from(p.bytes)]);
        break;
    }
    bus.fireKey("radio:packet", [
      {
        receivedNumber: p.num,
        receivedString: p.kind === "value" ? p.name : p.text,
        receivedBuffer: Uint8Array.from(p.bytes),
        time: p.time,
        serial: p.serial,
        signal: p.signal,
      },
    ]);
    board.raise(ID.RADIO, 1);
  };

  function listen(key: string, handler: Handler): void {
    if (typeof handler === "function") bus.listenKey(key, handler);
  }

  const radio = {
    setGroup(id: number): void {
      state.group = Math.trunc(Number(id)) & 0xff;
    },
    sendNumber(value: number): void {
      send(packet("number", { num: Number(value) || 0 }));
    },
    sendValue(name: string, value: number): void {
      send(packet("value", { name: String(name ?? "").slice(0, MAX_NAME), num: Number(value) || 0 }));
    },
    sendString(msg: string): void {
      send(packet("string", { text: String(msg ?? "").slice(0, MAX_STRING) }));
    },
    sendBuffer(msg: ArrayLike<number>): void {
      send(packet("buffer", { bytes: Array.from(msg ?? []).slice(0, 19).map((b) => Number(b) & 0xff) }));
    },
    onReceivedNumber(handler: Handler): void {
      listen("radio:number", handler);
    },
    onReceivedValue(handler: Handler): void {
      listen("radio:value", handler);
    },
    onReceivedString(handler: Handler): void {
      listen("radio:string", handler);
    },
    onReceivedBuffer(handler: Handler): void {
      listen("radio:buffer", handler);
    },
    onDataPacketReceived(handler: Handler): void {
      listen("radio:packet", handler);
    },
    receivedPacket(type: number): number {
      const p = state.last;
      if (!p) return 0;
      switch (Math.trunc(Number(type))) {
        case 0:
          return p.time;
        case 1:
          return p.serial;
        default:
          return p.signal;
      }
    },
    receivedNumber(): number {
      return state.last ? state.last.num : 0;
    },
    receivedString(): string {
      const p = state.last;
      return p ? (p.kind === "value" ? p.name : p.text) : "";
    },
    receivedSignalStrength(): number {
      return state.last ? state.last.signal : 0;
    },
    receivedSerial(): number {
      return state.last ? state.last.serial : 0;
    },
    receivedTime(): number {
      return state.last ? state.last.time : 0;
    },
    setTransmitPower(power: number): void {
      state.power = Math.max(0, Math.min(7, Math.trunc(Number(power)) || 0));
    },
    setTransmitSerialNumber(transmit: boolean): void {
      state.transmitSerial = !!transmit;
    },
    setFrequencyBand(band: number): void {
      state.band = Math.max(0, Math.min(83, Math.trunc(Number(band)) || 0));
    },
    raiseEvent(src: number, value: number): void {
      send(packet("event", { num: Math.trunc(Number(src)) || 0, text: String(Math.trunc(Number(value)) || 0) }));
    },
    writeReceivedPacketToSerial(): void {
      const p = state.last;
      if (!p) return;
      const parts = [`t:${p.time}`, `s:${p.serial}`];
      if (p.kind === "value") parts.push(`n:${p.name}`, `v:${p.num}`);
      else if (p.kind === "string") parts.push(`n:${p.text}`);
      else parts.push(`v:${p.num}`);
      board.serialWrite(`{${parts.join(",")}}\r\n`);
    },
    on(): void {
      /* The simulated radio is always on. */
    },
    off(): void {
      /* The simulated radio stays available to the other board. */
    },
  };
  return radio;
}
