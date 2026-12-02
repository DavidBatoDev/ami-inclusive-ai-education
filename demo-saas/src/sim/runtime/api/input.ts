/** `input` namespace: buttons, gestures, touch pins, logo, sensors, running time. */
import type { BoardRuntime } from "../board";
import { BUTTON_EVT, ID } from "../enums";
import type { Handler } from "../scheduler";

function isFn(h: unknown): h is Handler {
  return typeof h === "function";
}

export function createInput(board: BoardRuntime) {
  const bus = board.bus;

  function pinIndex(pin: number): number {
    return Math.trunc(Number(pin)) - ID.IO_P0;
  }

  function scaled(v: number): number {
    const limit = board.accelRangeG * 1024 - 1;
    return Math.max(-limit, Math.min(limit, v));
  }

  function pitchRoll(): { pitch: number; roll: number } {
    const { x, y, z } = board.accel;
    // North-east-down frame, as the device computes it.
    const nx = -y;
    const ny = x;
    const nz = -z;
    const roll = Math.atan2(ny, nz);
    const denom = ny * Math.sin(roll) + nz * Math.cos(roll);
    const pitch = denom === 0 ? (nx > 0 ? -Math.PI / 2 : Math.PI / 2) : Math.atan(-nx / denom);
    return { pitch, roll };
  }

  return {
    onButtonPressed(button: number, handler: Handler): void {
      if (isFn(handler)) bus.listen(Math.trunc(Number(button)), BUTTON_EVT.CLICK, handler);
    },
    buttonIsPressed(button: number): boolean {
      const b = board.buttons;
      switch (Math.trunc(Number(button))) {
        case ID.BUTTON_A:
          return b.A || b.AB;
        case ID.BUTTON_B:
          return b.B || b.AB;
        case ID.BUTTON_AB:
          return b.AB || (b.A && b.B);
        default:
          return false;
      }
    },
    onGesture(gesture: number, handler: Handler): void {
      if (isFn(handler)) bus.listen(ID.GESTURE, Math.trunc(Number(gesture)), handler);
    },
    isGesture(gesture: number): boolean {
      return board.isGesture(Math.trunc(Number(gesture)));
    },
    onPinPressed(pin: number, handler: Handler): void {
      if (isFn(handler)) bus.listen(Math.trunc(Number(pin)), BUTTON_EVT.CLICK, handler);
    },
    onPinReleased(pin: number, handler: Handler): void {
      if (isFn(handler)) bus.listen(Math.trunc(Number(pin)), BUTTON_EVT.UP, handler);
    },
    pinIsPressed(pin: number): boolean {
      const i = pinIndex(pin);
      return i >= 0 && i < 3 ? board.pinTouched[i] : false;
    },
    onLogoEvent(action: number, handler: Handler): void {
      if (isFn(handler)) bus.listen(ID.LOGO, Math.trunc(Number(action)), handler);
    },
    logoIsPressed(): boolean {
      return board.logoTouched;
    },
    onSound(sound: number, handler: Handler): void {
      if (isFn(handler)) bus.listen(ID.MICROPHONE, Math.trunc(Number(sound)), handler);
    },
    soundLevel(): number {
      return board.soundLevel;
    },
    setSoundThreshold(sound: number, threshold: number): void {
      const t = Math.max(0, Math.min(255, Math.round(Number(threshold) || 0)));
      if (Math.trunc(Number(sound)) === 2) board.loudThreshold = t;
      else board.quietThreshold = t;
    },
    acceleration(dimension: number): number {
      const { x, y, z } = board.accel;
      switch (Math.trunc(Number(dimension))) {
        case 0:
          return scaled(x);
        case 1:
          return scaled(y);
        case 2:
          return scaled(z);
        default:
          return Math.round(Math.sqrt(x * x + y * y + z * z));
      }
    },
    setAccelerometerRange(range: number): void {
      const r = Math.trunc(Number(range));
      board.accelRangeG = r === 1 || r === 2 || r === 4 || r === 8 ? r : 2;
    },
    rotation(kind: number): number {
      const { pitch, roll } = pitchRoll();
      const rad = Math.trunc(Number(kind)) === 0 ? pitch : roll;
      return Math.floor((360 * rad) / (2 * Math.PI));
    },
    lightLevel(): number {
      return board.lightLevel;
    },
    compassHeading(): number {
      return board.compassHeading;
    },
    temperature(): number {
      return Math.round(board.temperature);
    },
    magneticForce(dimension: number): number {
      const h = (board.compassHeading * Math.PI) / 180;
      const fx = -Math.sin(h) * 40;
      const fy = Math.cos(h) * 40;
      const fz = -25;
      switch (Math.trunc(Number(dimension))) {
        case 0:
          return Math.round(fx * 10) / 10;
        case 1:
          return Math.round(fy * 10) / 10;
        case 2:
          return fz;
        default:
          return Math.round(Math.sqrt(fx * fx + fy * fy + fz * fz) * 10) / 10;
      }
    },
    calibrateCompass(): void {
      /* The simulated compass is always calibrated. */
    },
    isCalibratedCompass(): boolean {
      return true;
    },
    assumeCalibrationCompass(): void {
      /* The simulated compass is always calibrated. */
    },
    clearCalibrationCompass(): void {
      /* The simulated compass is always calibrated. */
    },
    runningTime(): number {
      return board.runningTimeMs();
    },
    runningTimeMicros(): number {
      return board.micros();
    },
  };
}
