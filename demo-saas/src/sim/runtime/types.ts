/**
 * Simulator internal contract between the runtime (src/sim/runtime) and the simulator UI (src/sim).
 * The UI codes against exactly these types.
 */

/** Which sensors / peripherals the program uses; the UI shows matching controls. */
export interface SensorUsage {
  buttons: boolean;
  shake: boolean;
  gestures: boolean;
  lightLevel: boolean;
  temperature: boolean;
  compass: boolean;
  acceleration: boolean;
  soundLevel: boolean;
  pins: boolean;
  logo: boolean;
  radio: boolean;
  serial: boolean;
  music: boolean;
}

/** A snapshot of one board's visible state. */
export interface BoardView {
  /** 25 brightness values 0..255, row-major (index = y*5+x). */
  leds: number[];
  running: boolean;
  /** Runtime error to show under the board. */
  error: string | null;
  /** Last written value (digital 0/1 or analog 0..1023); -1 = never written. */
  pinsOut: { P0: number; P1: number; P2: number };
  /** Completed serial lines, newest last, capped at 500. */
  serial: string[];
  soundPlaying: boolean;
}

export type BoardInput =
  | { type: "button"; button: "A" | "B" | "AB"; down: boolean }
  | { type: "pin"; pin: 0 | 1 | 2; down: boolean }
  | { type: "logo"; down: boolean }
  /** Gesture enum member, e.g. "Shake", "LogoUp". */
  | { type: "gesture"; gesture: string }
  /** 0..255 */
  | { type: "lightLevel"; value: number }
  /** °C, -5..50 */
  | { type: "temperature"; value: number }
  /** 0..359 */
  | { type: "compass"; value: number }
  /** mg, -1023..1023 */
  | { type: "acceleration"; x: number; y: number; z: number }
  /** 0..255 */
  | { type: "soundLevel"; value: number }
  /** External analog input 0..1023. */
  | { type: "analogPin"; pin: 0 | 1 | 2; value: number };

export interface Board {
  /** 0, 1 */
  readonly id: number;
  getView(): BoardView;
  /** Called at most once per animation frame on change. */
  subscribe(cb: (v: BoardView) => void): () => void;
  input(ev: BoardInput): void;
}

export interface Simulation {
  readonly boards: Board[];
  readonly usage: SensorUsage;
  /** Stops all fibers, silences audio; views get running=false. */
  stop(): void;
  setMuted(muted: boolean): void;
  /** Debug button: run ~10x slower. */
  setSlowMo(on: boolean): void;
  dispose(): void;
}

export interface StartOptions {
  muted: boolean;
  slowMo?: boolean;
  /** Defaults to 2 when the code uses radio, else 1. */
  boardCount?: number;
}

export type CheckResult = { ok: true } | { ok: false; line: number; column: number; message: string };
