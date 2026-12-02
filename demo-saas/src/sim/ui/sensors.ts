import type { Board, SensorUsage } from "../runtime";

/** Values of the simulator's sensor controls for one board. They survive restarts and are re-sent to every new run. */
export interface SensorValues {
  /** 0..255 */
  lightLevel: number;
  /** °C, -5..50 */
  temperature: number;
  /** Degrees, 0..359 (0 = north, 90 = east). */
  compass: number;
  /** 0..255 */
  soundLevel: number;
  /** External analog input applied to pins 0, 1, 2 (null = never set). */
  analogIn: readonly [number | null, number | null, number | null];
}

export const DEFAULT_SENSORS: SensorValues = Object.freeze({
  lightLevel: 128,
  temperature: 21,
  compass: 90,
  soundLevel: 0,
  analogIn: [null, null, null] as const,
});

export const NO_USAGE: SensorUsage = Object.freeze({
  buttons: false,
  shake: false,
  gestures: false,
  lightLevel: false,
  temperature: false,
  compass: false,
  acceleration: false,
  soundLevel: false,
  pins: false,
  logo: false,
  radio: false,
  serial: false,
  music: false,
});

/** Pushes the current control values into a freshly started board so the program sees what the controls show. */
export function syncSensors(board: Board, usage: SensorUsage, values: SensorValues): void {
  if (usage.lightLevel) board.input({ type: "lightLevel", value: values.lightLevel });
  if (usage.temperature) board.input({ type: "temperature", value: values.temperature });
  if (usage.compass) board.input({ type: "compass", value: values.compass });
  if (usage.soundLevel) board.input({ type: "soundLevel", value: values.soundLevel });
  values.analogIn.forEach((value, pin) => {
    if (value !== null) board.input({ type: "analogPin", pin: pin as 0 | 1 | 2, value });
  });
}
