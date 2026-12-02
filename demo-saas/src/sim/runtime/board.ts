/**
 * One simulated micro:bit: sensor and output state, input events, the program run (scheduler + event bus)
 * and the throttled view published to the UI.
 */
import type { Board, BoardInput, BoardView } from "./types";
import { EventBus, Scheduler, markSlice, now } from "./scheduler";
import { Display } from "./display";
import { Speaker } from "./audio";
import { BUTTON_EVT, ID, PIN_EVT } from "./enums";
import { GESTURE_ENUM } from "../../shared/microbit";
import type { CompiledProgram } from "./compile";
import { callMethod } from "./methods";

export interface RadioPacket {
  kind: "number" | "value" | "string" | "buffer" | "event";
  group: number;
  band: number;
  num: number;
  name: string;
  text: string;
  bytes: number[];
  /** Sender running time (ms) when sent. */
  time: number;
  /** Sender serial number, or 0 when the sender does not transmit it. */
  serial: number;
  /** Signal strength (dBm) assigned on delivery. */
  signal: number;
}

/** Services the simulation provides to its boards. */
export interface BoardHost {
  readonly muted: boolean;
  readonly slowMo: boolean;
  readonly halted: boolean;
  radioSend(from: BoardRuntime, packet: RadioPacket): void;
}

/** Something drawn over the LED display (game sprites). */
export interface LedOverlay {
  /** 25 brightness values (0..255) to draw over the display, or null when nothing is drawn. */
  render(nowMs: number): number[] | null;
  /** True while the overlay changes over time (blinking sprites). */
  animated(): boolean;
}

export type EnvFactory = (board: BoardRuntime) => Record<string, unknown>;

const SERIAL_CAP = 500;
const GESTURE_HOLD_MS = 1000;
const LONG_PRESS_MS = 1000;
/**
 * Posture threshold in mg. Axes follow the board: +x towards button B, +y towards the logo edge being tipped
 * down, z = -1023 lying flat screen up.
 */
const TILT_THRESHOLD = 600;

const ORIENTATION_ACCEL: Record<string, { x: number; y: number; z: number }> = {
  LogoUp: { x: 0, y: -1023, z: 0 },
  LogoDown: { x: 0, y: 1023, z: 0 },
  ScreenUp: { x: 0, y: 0, z: -1023 },
  ScreenDown: { x: 0, y: 0, z: 1023 },
  TiltLeft: { x: -1023, y: 0, z: 0 },
  TiltRight: { x: 1023, y: 0, z: 0 },
};

const ORIENTATION_VALUES = new Set(Object.keys(ORIENTATION_ACCEL).map((k) => GESTURE_ENUM[k]));

const CONSONANTS = "zvgptkdbmnrls";
const VOWELS = "aeiou";

function friendlyName(): string {
  let s = "";
  for (let i = 0; i < 5; i++) {
    const set = i % 2 === 0 ? CONSONANTS : VOWELS;
    s += set[Math.floor(Math.random() * set.length)];
  }
  return s;
}

function clamp(v: number, lo: number, hi: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return lo;
  return n < lo ? lo : n > hi ? hi : n;
}

function describeError(err: unknown): string {
  if (err instanceof Error) return err.message || err.name;
  if (typeof err === "string") return err;
  try {
    return JSON.stringify(err) ?? String(err);
  } catch {
    return String(err);
  }
}

type FrameHandle = { raf: number } | { timer: ReturnType<typeof setTimeout> };

function requestFrame(cb: () => void): FrameHandle {
  if (typeof requestAnimationFrame === "function") return { raf: requestAnimationFrame(cb) };
  return { timer: setTimeout(cb, 16) };
}

function cancelFrame(h: FrameHandle): void {
  if ("raf" in h) cancelAnimationFrame(h.raf);
  else clearTimeout(h.timer);
}

function sameLeds(a: number[], b: number[]): boolean {
  for (let i = 0; i < 25; i++) if (a[i] !== b[i]) return false;
  return true;
}

export class BoardRuntime implements Board {
  readonly serialNumber: number;
  readonly deviceName: string;

  sched: Scheduler;
  bus: EventBus;
  readonly display: Display;
  readonly speaker = new Speaker();

  /* Sensors (set by the UI, survive control.reset). */
  lightLevel = 128;
  temperature = 21;
  compassHeading = 90;
  accel = { x: 0, y: 0, z: -1023 };
  soundLevel = 0;
  /** External analog input per pin number (0..1023). */
  readonly analogIn = new Map<number, number>();

  /* Input state. */
  readonly buttons = { A: false, B: false, AB: false };
  private abCombo = false;
  readonly pinTouched = [false, false, false];
  private pinChangedAt = [0, 0, 0];
  logoTouched = false;
  private logoDownAt = 0;
  orientation = GESTURE_ENUM.ScreenUp;
  private lastGesture = 0;
  private lastGestureAt = -Infinity;
  loudThreshold = 128;
  quietThreshold = 52;
  /** Duration (µs) of the last pulse seen on a touch pin. */
  lastPulseMicros = 0;
  accelRangeG = 2;

  /* Outputs. */
  pinsOut = { P0: -1, P1: -1, P2: -1 };
  /** Written values of every pin (digital 0/1, analog 0..1023). */
  readonly pinValues = new Map<number, number>();
  private serialPartial = "";
  private serialLines: string[] = [];
  private pendingSerial: string[] = [];
  private readonly sounds = new Set<object>();

  overlay: LedOverlay | null = null;
  /** Set by the radio API of the current run. */
  radioReceiver: ((p: RadioPacket) => void) | null = null;

  /* Run state. */
  running = false;
  error: string | null = null;
  startTime = now();
  mainDone = false;
  private deferred: (() => void)[] = [];
  private program: CompiledProgram | null = null;
  private disposed = false;

  /* View. */
  private view: BoardView;
  private emitted: BoardView | null = null;
  private dirty = false;
  private frame: FrameHandle | null = null;
  private readonly listeners = new Set<(v: BoardView) => void>();

  constructor(
    readonly id: number,
    private readonly host: BoardHost,
    private readonly envFactory: EnvFactory,
  ) {
    this.serialNumber = (Math.floor(Math.random() * 0x7fffffff) | 1) >>> 0;
    this.deviceName = friendlyName();
    this.sched = new Scheduler((e) => this.fail(e));
    this.bus = new EventBus(this.sched, () => this.micros());
    this.display = new Display(() => this.markDirty());
    this.view = this.buildView();
  }

  /* ------------------------------------------------------------ */
  /* Board interface                                               */
  /* ------------------------------------------------------------ */

  getView(): BoardView {
    const animated = this.running && !!this.overlay && this.overlay.animated();
    if (!this.dirty && !animated) return this.view;
    this.dirty = false;
    const next = this.buildView();
    const prev = this.view;
    if (
      sameLeds(prev.leds, next.leds) &&
      prev.running === next.running &&
      prev.error === next.error &&
      prev.serial === next.serial &&
      prev.soundPlaying === next.soundPlaying &&
      prev.pinsOut.P0 === next.pinsOut.P0 &&
      prev.pinsOut.P1 === next.pinsOut.P1 &&
      prev.pinsOut.P2 === next.pinsOut.P2
    ) {
      return prev;
    }
    this.view = next;
    return next;
  }

  subscribe(cb: (v: BoardView) => void): () => void {
    this.listeners.add(cb);
    if (this.dirty) this.scheduleFlush();
    return () => {
      this.listeners.delete(cb);
      if (this.listeners.size === 0 && this.frame) {
        cancelFrame(this.frame);
        this.frame = null;
      }
    };
  }

  input(ev: BoardInput): void {
    if (this.disposed) return;
    markSlice();
    switch (ev.type) {
      case "button":
        this.buttonInput(ev.button, ev.down);
        break;
      case "pin":
        this.pinInput(ev.pin, ev.down);
        break;
      case "logo":
        this.logoInput(ev.down);
        break;
      case "gesture":
        this.gestureInput(ev.gesture);
        break;
      case "lightLevel":
        this.lightLevel = Math.round(clamp(ev.value, 0, 255));
        break;
      case "temperature":
        this.temperature = clamp(ev.value, -5, 50);
        break;
      case "compass":
        this.compassHeading = Math.round(clamp(ev.value, 0, 359));
        break;
      case "acceleration":
        this.setAcceleration(ev.x, ev.y, ev.z);
        break;
      case "soundLevel":
        this.setSoundLevel(ev.value);
        break;
      case "analogPin":
        this.analogIn.set(ev.pin, Math.round(clamp(ev.value, 0, 1023)));
        break;
    }
  }

  /* ------------------------------------------------------------ */
  /* Run control                                                   */
  /* ------------------------------------------------------------ */

  /** Starts the program (or shows the compile error). */
  start(program: CompiledProgram | null, compileError: string | null): void {
    this.program = program;
    if (!program) {
      this.running = false;
      this.error = compileError;
      this.markDirty();
      return;
    }
    this.run(program);
  }

  private run(program: CompiledProgram): void {
    this.resetRunState();
    const sched = new Scheduler((e) => this.fail(e));
    sched.slowMo = this.host.slowMo;
    this.sched = sched;
    this.bus = new EventBus(sched, () => this.micros());
    this.running = true;
    this.error = null;
    this.markDirty();

    let env: Record<string, unknown>;
    try {
      env = this.envFactory(this);
    } catch (e) {
      this.fail(e);
      return;
    }
    const hooks: Record<string, unknown> = {
      __at: (_ready: unknown, line: number) => sched.at(line),
      __tick: () => sched.statementTick(),
      __yield: () => sched.loopTick(),
      __m: callMethod,
    };
    const args = program.envNames.map((n) => (n in hooks ? hooks[n] : env[n]));
    markSlice();
    void sched
      .spawn(() => program.factory(...args))
      .then(() => {
        if (sched.stopped || this.sched !== sched) return;
        this.mainDone = true;
        const list = this.deferred;
        this.deferred = [];
        for (const fn of list) fn();
      });
  }

  private resetRunState(): void {
    this.sched.stop();
    this.speaker.stopAll();
    this.sounds.clear();
    this.display.reset();
    this.overlay = null;
    this.radioReceiver = null;
    this.mainDone = false;
    this.deferred = [];
    this.startTime = now();
    this.pinsOut = { P0: -1, P1: -1, P2: -1 };
    this.pinValues.clear();
    this.serialPartial = "";
    this.speaker.volume = 127;
    this.speaker.enabled = true;
    this.speaker.muted = this.host.muted;
    this.loudThreshold = 128;
    this.quietThreshold = 52;
    this.accelRangeG = 2;
  }

  /** Runs `fn` once the "on start" code has finished (forever loops start then). */
  afterStart(fn: () => void): void {
    if (this.mainDone) fn();
    else this.deferred.push(fn);
  }

  /** Stops the program: every fiber is cancelled and the speaker silenced. */
  stop(): void {
    this.sched.stop();
    this.speaker.stopAll();
    this.sounds.clear();
    this.running = false;
    this.markDirty();
  }

  /** control.reset(): restarts the program on this board. */
  restart(): void {
    const program = this.program;
    this.stop();
    setTimeout(() => {
      if (this.disposed || this.host.halted || !program || this.running) return;
      this.run(program);
    }, 0);
  }

  /** Stops the board after a runtime error and shows a friendly message. */
  fail(err: unknown): void {
    if (this.sched.stopped && !this.running) return;
    const line = (this.program && this.program.errorLine(err)) || this.sched.line || null;
    const message = describeError(err);
    this.error = line ? `Line ${line}: ${message}` : message;
    this.stop();
  }

  dispose(): void {
    this.stop();
    this.disposed = true;
    this.listeners.clear();
    if (this.frame) {
      cancelFrame(this.frame);
      this.frame = null;
    }
  }

  setMuted(muted: boolean): void {
    this.speaker.muted = muted;
    if (muted) this.speaker.stopAll();
  }

  setSlowMo(on: boolean): void {
    this.sched.slowMo = on;
  }

  /* ------------------------------------------------------------ */
  /* Helpers for the APIs                                          */
  /* ------------------------------------------------------------ */

  runningTimeMs(): number {
    return Math.floor(now() - this.startTime);
  }

  micros(): number {
    return Math.floor((now() - this.startTime) * 1000);
  }

  /** Raises a message bus event while the program runs. */
  raise(source: number, value: number): void {
    if (!this.running) return;
    this.bus.raise(source, value);
  }

  markDirty(): void {
    this.dirty = true;
    this.scheduleFlush();
  }

  soundStart(token: object): void {
    this.sounds.add(token);
    this.markDirty();
  }

  soundEnd(token: object): void {
    if (this.sounds.delete(token)) this.markDirty();
  }

  get soundPlaying(): boolean {
    return this.sounds.size > 0;
  }

  /** Appends text to the serial output; completed lines become visible to the UI. */
  serialWrite(text: string): void {
    const all = this.serialPartial + text;
    const parts = all.split("\n");
    this.serialPartial = parts.pop() ?? "";
    if (this.serialPartial.length > 4096) {
      parts.push(this.serialPartial);
      this.serialPartial = "";
    }
    if (parts.length === 0) return;
    for (const p of parts) this.pendingSerial.push(p.replace(/\r$/, ""));
    if (this.pendingSerial.length > SERIAL_CAP) this.pendingSerial = this.pendingSerial.slice(-SERIAL_CAP);
    this.markDirty();
  }

  /** Broadcasts a radio packet to the other boards of the simulation. */
  radioSend(packet: RadioPacket): void {
    if (this.running) this.host.radioSend(this, packet);
  }

  setPinOut(pin: number, value: number): void {
    this.pinValues.set(pin, value);
    if (pin === 0) this.pinsOut = { ...this.pinsOut, P0: value };
    else if (pin === 1) this.pinsOut = { ...this.pinsOut, P1: value };
    else if (pin === 2) this.pinsOut = { ...this.pinsOut, P2: value };
    else return;
    this.markDirty();
  }

  /** Is a gesture currently active (orientation) or seen in the last second (shake, free fall, g-forces)? */
  isGesture(value: number): boolean {
    if (ORIENTATION_VALUES.has(value)) return this.orientation === value;
    return this.lastGesture === value && now() - this.lastGestureAt < GESTURE_HOLD_MS;
  }

  /* ------------------------------------------------------------ */
  /* Input handling                                                */
  /* ------------------------------------------------------------ */

  private buttonInput(button: "A" | "B" | "AB", down: boolean): void {
    if (button === "AB") {
      if (down === this.buttons.AB) return;
      this.buttons.AB = down;
      this.raise(ID.BUTTON_AB, down ? BUTTON_EVT.DOWN : BUTTON_EVT.UP);
      if (!down) this.raise(ID.BUTTON_AB, BUTTON_EVT.CLICK);
      return;
    }
    if (this.buttons[button] === down) return;
    this.buttons[button] = down;
    const id = button === "A" ? ID.BUTTON_A : ID.BUTTON_B;
    this.raise(id, down ? BUTTON_EVT.DOWN : BUTTON_EVT.UP);
    if (down) {
      if (this.buttons.A && this.buttons.B && !this.abCombo) {
        this.abCombo = true;
        this.raise(ID.BUTTON_AB, BUTTON_EVT.DOWN);
      }
      return;
    }
    if (this.abCombo) {
      if (!this.buttons.A && !this.buttons.B) {
        this.abCombo = false;
        this.raise(ID.BUTTON_AB, BUTTON_EVT.UP);
        this.raise(ID.BUTTON_AB, BUTTON_EVT.CLICK);
      }
      return;
    }
    this.raise(id, BUTTON_EVT.CLICK);
  }

  private pinInput(pin: 0 | 1 | 2, down: boolean): void {
    if (this.pinTouched[pin] === down) return;
    const t = now();
    const duration = Math.round((t - this.pinChangedAt[pin]) * 1000);
    this.pinChangedAt[pin] = t;
    this.pinTouched[pin] = down;
    const id = ID.IO_P0 + pin;
    if (down) {
      this.raise(id, BUTTON_EVT.DOWN);
      this.lastPulseMicros = duration;
      this.raise(id, PIN_EVT.PULSE_LO);
    } else {
      this.raise(id, BUTTON_EVT.UP);
      this.raise(id, BUTTON_EVT.CLICK);
      this.lastPulseMicros = duration;
      this.raise(id, PIN_EVT.PULSE_HI);
    }
  }

  private logoInput(down: boolean): void {
    if (this.logoTouched === down) return;
    this.logoTouched = down;
    if (down) {
      this.logoDownAt = now();
      this.raise(ID.LOGO, BUTTON_EVT.DOWN);
      return;
    }
    this.raise(ID.LOGO, BUTTON_EVT.UP);
    this.raise(ID.LOGO, now() - this.logoDownAt >= LONG_PRESS_MS ? BUTTON_EVT.LONG_CLICK : BUTTON_EVT.CLICK);
  }

  private gestureInput(name: string): void {
    const value = GESTURE_ENUM[name];
    if (value === undefined) return;
    const pose = ORIENTATION_ACCEL[name];
    if (pose) {
      this.accel = { ...pose };
      this.orientation = value;
    }
    this.lastGesture = value;
    this.lastGestureAt = now();
    this.raise(ID.GESTURE, value);
  }

  private setAcceleration(x: number, y: number, z: number): void {
    this.accel = {
      x: Math.round(clamp(x, -2047, 2047)),
      y: Math.round(clamp(y, -2047, 2047)),
      z: Math.round(clamp(z, -2047, 2047)),
    };
    const a = this.accel;
    let posture = 0;
    if (a.x < -TILT_THRESHOLD) posture = GESTURE_ENUM.TiltLeft;
    else if (a.x > TILT_THRESHOLD) posture = GESTURE_ENUM.TiltRight;
    else if (a.y < -TILT_THRESHOLD) posture = GESTURE_ENUM.LogoUp;
    else if (a.y > TILT_THRESHOLD) posture = GESTURE_ENUM.LogoDown;
    else if (a.z < -TILT_THRESHOLD) posture = GESTURE_ENUM.ScreenUp;
    else if (a.z > TILT_THRESHOLD) posture = GESTURE_ENUM.ScreenDown;
    if (posture === this.orientation) return;
    this.orientation = posture;
    if (posture) {
      this.lastGesture = posture;
      this.lastGestureAt = now();
      this.raise(ID.GESTURE, posture);
    }
  }

  private setSoundLevel(v: number): void {
    const prev = this.soundLevel;
    const level = Math.round(clamp(v, 0, 255));
    this.soundLevel = level;
    if (prev < this.loudThreshold && level >= this.loudThreshold) this.raise(ID.MICROPHONE, 2);
    if (prev > this.quietThreshold && level <= this.quietThreshold) this.raise(ID.MICROPHONE, 1);
  }

  /* ------------------------------------------------------------ */
  /* View                                                          */
  /* ------------------------------------------------------------ */

  private buildView(): BoardView {
    if (this.pendingSerial.length) {
      const merged = this.serialLines.concat(this.pendingSerial);
      this.serialLines = merged.length > SERIAL_CAP ? merged.slice(-SERIAL_CAP) : merged;
      this.pendingSerial = [];
    }
    const leds = this.display.rendered();
    const over = this.running && this.overlay ? this.overlay.render(now()) : null;
    if (over && this.display.enabled) {
      for (let i = 0; i < 25; i++) {
        const v = Math.round((over[i] * this.display.brightness) / 255);
        if (v > leds[i]) leds[i] = v;
      }
    }
    return {
      leds,
      running: this.running,
      error: this.error,
      pinsOut: this.pinsOut,
      serial: this.serialLines,
      soundPlaying: this.sounds.size > 0,
    };
  }

  private scheduleFlush(): void {
    if (this.frame || this.listeners.size === 0 || this.disposed) return;
    this.frame = requestFrame(() => {
      this.frame = null;
      const v = this.getView();
      if (v !== this.emitted) {
        this.emitted = v;
        for (const l of [...this.listeners]) l(v);
      }
      if (this.dirty || (this.running && this.overlay && this.overlay.animated())) this.scheduleFlush();
    });
  }
}
