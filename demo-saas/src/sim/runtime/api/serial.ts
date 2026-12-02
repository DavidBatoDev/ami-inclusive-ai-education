/** `serial` namespace and `console`: output goes to the board's serial console. */
import type { BoardRuntime } from "../board";
import type { Handler } from "../scheduler";

const DELIMITER_CHARS: Record<number, string> = {
  10: "\n",
  44: ",",
  36: "$",
  58: ":",
  46: ".",
  35: "#",
  13: "\r",
  32: " ",
  9: "\t",
  124: "|",
  59: ";",
};

function text(v: unknown): string {
  return v === undefined || v === null ? "" : String(v);
}

function formatValue(v: unknown): string {
  if (typeof v === "object" && v !== null) {
    try {
      return JSON.stringify(v);
    } catch {
      return String(v);
    }
  }
  return String(v);
}

export function createSerial(board: BoardRuntime) {
  const config = {
    baudRate: 115200,
    txBuffer: 32,
    rxBuffer: 32,
    /** Kept for programs that read it back; the simulator console shows lines without padding. */
    padding: 32,
    redirected: false,
  };

  const serial = {
    writeLine(value: string): void {
      board.serialWrite(`${text(value)}\r\n`);
    },
    writeString(value: string): void {
      board.serialWrite(text(value));
    },
    writeNumber(value: number): void {
      board.serialWrite(String(Number(value)));
    },
    writeValue(name: string, value: number): void {
      const n = text(name);
      board.serialWrite(`${n ? `${n}:` : ""}${Number(value)}\r\n`);
    },
    writeNumbers(values: ArrayLike<number>): void {
      board.serialWrite(`${Array.from(values ?? []).map((v) => String(Number(v))).join(",")}\r\n`);
    },
    writeBuffer(buffer: ArrayLike<number>): void {
      board.serialWrite(String.fromCharCode(...Array.from(buffer ?? []).map((b) => Number(b) & 0xff)));
    },
    readLine(): string {
      return "";
    },
    readUntil(_delimiter: string): string {
      return "";
    },
    readString(): string {
      return "";
    },
    readBuffer(_length: number): Uint8Array {
      return new Uint8Array(0);
    },
    onDataReceived(_delimiters: string, handler: Handler): void {
      if (typeof handler === "function") board.bus.listenKey("serial:data", handler);
    },
    delimiters(del: number): string {
      return DELIMITER_CHARS[Math.trunc(Number(del))] ?? "\n";
    },
    redirect(_tx: number, _rx: number, rate: number): void {
      config.redirected = true;
      config.baudRate = Number(rate) || config.baudRate;
    },
    redirectToUSB(): void {
      config.redirected = false;
    },
    setBaudRate(rate: number): void {
      config.baudRate = Number(rate) || config.baudRate;
    },
    setTxBufferSize(size: number): void {
      config.txBuffer = Math.max(1, Math.trunc(Number(size)) || 32);
    },
    setRxBufferSize(size: number): void {
      config.rxBuffer = Math.max(1, Math.trunc(Number(size)) || 32);
    },
    setWriteLinePadding(length: number): void {
      config.padding = Math.max(0, Math.trunc(Number(length)) || 0);
    },
  };

  function log(...args: unknown[]): void {
    board.serialWrite(`${args.map((a) => (typeof a === "string" ? a : formatValue(a))).join(" ")}\r\n`);
  }

  const console = { log, info: log, warn: log, error: log, debug: log };
  return { serial, console };
}
