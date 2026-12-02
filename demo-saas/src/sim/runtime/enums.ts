/**
 * Runtime values of the micro:bit enums referenced by user programs (IconNames.Heart, Button.A, ...).
 * Values follow the device's event ids so control.onEvent / raiseEvent interoperate with the other APIs.
 */
import {
  ARROW_NAMES,
  BEAT_FRACTION_ENUM,
  GESTURE_ENUM,
  ICON_NAMES,
  MELODY_NAMES,
  NOTE_ENUM,
} from "../../shared/microbit";

export type EnumObject = Readonly<Record<string, number>>;

function indexed(names: readonly string[]): EnumObject {
  const e: Record<string, number> = {};
  names.forEach((n, i) => {
    e[n] = i;
  });
  return Object.freeze(e);
}

/* Device component ids (message bus sources). */
export const ID = {
  BUTTON_A: 1,
  BUTTON_B: 2,
  BUTTON_AB: 3,
  BUTTON_RESET: 4,
  ACCELEROMETER: 5,
  COMPASS: 6,
  DISPLAY: 7,
  THERMOMETER: 8,
  RADIO: 9,
  RADIO_DATA_READY: 10,
  MULTIBUTTON_ATTACH: 11,
  SERIAL: 12,
  GESTURE: 13,
  SYSTEM_TIMER: 14,
  IO_P0: 100,
  LOGO: 121,
  MICROPHONE: 3001,
  MELODY: 2000,
  TIMER: 2100,
} as const;

/* Button / touch event values. */
export const BUTTON_EVT = {
  DOWN: 1,
  UP: 2,
  CLICK: 3,
  LONG_CLICK: 4,
  HOLD: 5,
  DOUBLE_CLICK: 6,
} as const;

export const PIN_EVT = {
  RISE: 2,
  FALL: 3,
  PULSE_HI: 4,
  PULSE_LO: 5,
} as const;

export const Button: EnumObject = Object.freeze({ A: ID.BUTTON_A, B: ID.BUTTON_B, AB: ID.BUTTON_AB });

export const Gesture: EnumObject = Object.freeze({ ...GESTURE_ENUM });

export const IconNames: EnumObject = indexed(ICON_NAMES);
export const ArrowNames: EnumObject = indexed(ARROW_NAMES);
export const Melodies: EnumObject = indexed(MELODY_NAMES);
export const Note: EnumObject = Object.freeze({ ...NOTE_ENUM });
export const BeatFraction: EnumObject = Object.freeze({ ...BEAT_FRACTION_ENUM });

export const MelodyOptions: EnumObject = Object.freeze({ Once: 1, Forever: 2, OnceInBackground: 4, ForeverInBackground: 8 });
export const MelodyStopOptions: EnumObject = Object.freeze({ All: 3, Foreground: 1, Background: 2 });
export const MusicEvent: EnumObject = Object.freeze({
  MelodyNotePlayed: 1,
  MelodyStarted: 2,
  MelodyEnded: 3,
  MelodyRepeated: 4,
  BackgroundMelodyNotePlayed: 5,
  BackgroundMelodyStarted: 6,
  BackgroundMelodyEnded: 7,
  BackgroundMelodyRepeated: 8,
  BackgroundMelodyPaused: 9,
  BackgroundMelodyResumed: 10,
});
export const PlaybackMode: EnumObject = Object.freeze({ UntilDone: 0, InBackground: 1, LoopingInBackground: 2 });
export const SoundExpressionPlayMode: EnumObject = Object.freeze({ UntilDone: 0, InBackground: 1 });
export const WaveShape: EnumObject = Object.freeze({ Sine: 0, Sawtooth: 1, Triangle: 2, Square: 3, Noise: 4 });
export const SoundExpressionEffect: EnumObject = Object.freeze({ None: 0, Vibrato: 1, Tremolo: 2, Warble: 3 });
export const InterpolationCurve: EnumObject = Object.freeze({ Linear: 0, Curve: 1, Logarithmic: 2 });

export const Dimension: EnumObject = Object.freeze({ X: 0, Y: 1, Z: 2, Strength: 3 });
export const Rotation: EnumObject = Object.freeze({ Pitch: 0, Roll: 1 });
export const AcceleratorRange: EnumObject = Object.freeze({ OneG: 1, TwoG: 2, FourG: 4, EightG: 8 });
export const TouchPin: EnumObject = Object.freeze({ P0: 100, P1: 101, P2: 102 });
export const TouchButtonEvent: EnumObject = Object.freeze({
  Pressed: BUTTON_EVT.CLICK,
  Touched: BUTTON_EVT.DOWN,
  Released: BUTTON_EVT.UP,
  LongPressed: BUTTON_EVT.LONG_CLICK,
});
export const DetectedSound: EnumObject = Object.freeze({ Loud: 2, Quiet: 1 });
export const SoundThreshold: EnumObject = Object.freeze({ Loud: 2, Quiet: 1 });

const PIN_NUMBERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 19, 20];

function pinEnum(numbers: number[]): EnumObject {
  const e: Record<string, number> = {};
  for (const n of numbers) e[`P${n}`] = ID.IO_P0 + n;
  return Object.freeze(e);
}

export const DigitalPin: EnumObject = pinEnum(PIN_NUMBERS);
export const AnalogPin: EnumObject = pinEnum(PIN_NUMBERS);
export const TouchTarget: EnumObject = Object.freeze({ P0: 100, P1: 101, P2: 102, LOGO: ID.LOGO });
export const TouchTargetMode: EnumObject = Object.freeze({ Capacitive: 1, Resistive: 0 });
export const PinPullMode: EnumObject = Object.freeze({ PullDown: 0, PullUp: 1, PullNone: 2 });
export const PulseValue: EnumObject = Object.freeze({ High: PIN_EVT.PULSE_HI, Low: PIN_EVT.PULSE_LO });
export const PinEventType: EnumObject = Object.freeze({ Edge: 1, Pulse: 2, Touch: 3, None: 0 });
export const NumberFormat: EnumObject = Object.freeze({
  Int8LE: 1,
  UInt8LE: 2,
  Int16LE: 3,
  UInt16LE: 4,
  Int32LE: 5,
  Int8BE: 6,
  UInt8BE: 7,
  Int16BE: 8,
  UInt16BE: 9,
  Int32BE: 10,
  UInt32LE: 11,
  UInt32BE: 12,
  Float32LE: 13,
  Float64LE: 14,
  Float32BE: 15,
  Float64BE: 16,
});

export const SerialPin: EnumObject = Object.freeze({
  P0: 100,
  P1: 101,
  P2: 102,
  P8: 108,
  P12: 112,
  P13: 113,
  P14: 114,
  P15: 115,
  P16: 116,
  USB_TX: 1001,
  USB_RX: 1002,
});
export const BaudRate: EnumObject = Object.freeze({
  BaudRate115200: 115200,
  BaudRate57600: 57600,
  BaudRate38400: 38400,
  BaudRate31250: 31250,
  BaudRate28800: 28800,
  BaudRate19200: 19200,
  BaudRate14400: 14400,
  BaudRate9600: 9600,
  BaudRate4800: 4800,
  BaudRate2400: 2400,
  BaudRate1200: 1200,
});
export const Delimiters: EnumObject = Object.freeze({
  NewLine: 10,
  Comma: 44,
  Dollar: 36,
  Colon: 58,
  Fullstop: 46,
  Hash: 35,
  CarriageReturn: 13,
  Space: 32,
  Tab: 9,
  Pipe: 124,
  SemiColon: 59,
});

export const RadioPacketProperty: EnumObject = Object.freeze({ SignalStrength: 2, Time: 0, SerialNumber: 1 });

export const LedSpriteProperty: EnumObject = Object.freeze({ X: 0, Y: 1, Direction: 2, Brightness: 3, Blink: 4 });
export const Direction: EnumObject = Object.freeze({ Right: 0, Left: 1 });
export const DisplayMode: EnumObject = Object.freeze({ BlackAndWhite: 0, Greyscale: 1 });

export const EventBusSource: EnumObject = Object.freeze({
  MICROBIT_ID_ANY: 0,
  MICROBIT_ID_BUTTON_A: ID.BUTTON_A,
  MICROBIT_ID_BUTTON_B: ID.BUTTON_B,
  MICROBIT_ID_BUTTON_AB: ID.BUTTON_AB,
  MICROBIT_ID_RADIO: ID.RADIO,
  MICROBIT_ID_GESTURE: ID.GESTURE,
  MICROBIT_ID_ACCELEROMETER: ID.ACCELEROMETER,
  MICROBIT_ID_IO_P0: 100,
  MICROBIT_ID_IO_P1: 101,
  MICROBIT_ID_IO_P2: 102,
  MICROBIT_ID_IO_P3: 103,
  MICROBIT_ID_IO_P4: 104,
  MICROBIT_ID_IO_P5: 105,
  MICROBIT_ID_IO_P6: 106,
  MICROBIT_ID_IO_P7: 107,
  MICROBIT_ID_IO_P8: 108,
  MICROBIT_ID_IO_P9: 109,
  MICROBIT_ID_IO_P10: 110,
  MICROBIT_ID_IO_P11: 111,
  MICROBIT_ID_IO_P12: 112,
  MICROBIT_ID_IO_P13: 113,
  MICROBIT_ID_IO_P14: 114,
  MICROBIT_ID_IO_P15: 115,
  MICROBIT_ID_IO_P16: 116,
  MICROBIT_ID_IO_P19: 119,
  MICROBIT_ID_IO_P20: 120,
  MICROBIT_ID_LOGO: ID.LOGO,
  MICROBIT_ID_MICROPHONE: ID.MICROPHONE,
  MES_DEVICE_INFO_ID: 1103,
  MES_SIGNAL_STRENGTH_ID: 1101,
  MES_DPAD_CONTROLLER_ID: 1104,
  MES_BROADCAST_GENERAL_ID: 2000,
});

export const EventBusValue: EnumObject = Object.freeze({
  MICROBIT_EVT_ANY: 0,
  MICROBIT_BUTTON_EVT_DOWN: BUTTON_EVT.DOWN,
  MICROBIT_BUTTON_EVT_UP: BUTTON_EVT.UP,
  MICROBIT_BUTTON_EVT_CLICK: BUTTON_EVT.CLICK,
  MICROBIT_BUTTON_EVT_LONG_CLICK: BUTTON_EVT.LONG_CLICK,
  MICROBIT_BUTTON_EVT_HOLD: BUTTON_EVT.HOLD,
  MICROBIT_BUTTON_EVT_DOUBLE_CLICK: BUTTON_EVT.DOUBLE_CLICK,
  MICROBIT_RADIO_EVT_DATAGRAM: 1,
  MICROBIT_ACCELEROMETER_EVT_DATA_UPDATE: 1,
  MICROBIT_PIN_EVT_RISE: PIN_EVT.RISE,
  MICROBIT_PIN_EVT_FALL: PIN_EVT.FALL,
  MICROBIT_PIN_EVT_PULSE_HI: PIN_EVT.PULSE_HI,
  MICROBIT_PIN_EVT_PULSE_LO: PIN_EVT.PULSE_LO,
  MES_ALERT_EVT_ALARM1: 6,
  MES_ALERT_EVT_ALARM2: 7,
  MES_ALERT_EVT_ALARM3: 8,
  MES_ALERT_EVT_ALARM4: 9,
  MES_ALERT_EVT_ALARM5: 10,
  MES_ALERT_EVT_ALARM6: 11,
  MES_ALERT_EVT_DISPLAY_TOAST: 1,
  MES_ALERT_EVT_FIND_MY_PHONE: 5,
  MES_ALERT_EVT_PLAY_RINGTONE: 4,
  MES_ALERT_EVT_PLAY_SOUND: 3,
  MES_ALERT_EVT_VIBRATE: 2,
  MES_CAMERA_EVT_LAUNCH_PHOTO_MODE: 1,
  MES_CAMERA_EVT_LAUNCH_VIDEO_MODE: 2,
  MES_CAMERA_EVT_START_VIDEO_CAPTURE: 5,
  MES_CAMERA_EVT_STOP_PHOTO_MODE: 3,
  MES_CAMERA_EVT_STOP_VIDEO_CAPTURE: 6,
  MES_CAMERA_EVT_STOP_VIDEO_MODE: 7,
  MES_CAMERA_EVT_TAKE_PHOTO: 4,
  MES_CAMERA_EVT_TOGGLE_FRONT_REAR: 8,
  MES_DEVICE_DISPLAY_OFF: 5,
  MES_DEVICE_DISPLAY_ON: 6,
  MES_DEVICE_GESTURE_DEVICE_SHAKEN: 4,
  MES_DEVICE_INCOMING_CALL: 7,
  MES_DEVICE_INCOMING_MESSAGE: 8,
  MES_DEVICE_ORIENTATION_LANDSCAPE: 1,
  MES_DEVICE_ORIENTATION_PORTRAIT: 2,
  MES_DPAD_BUTTON_1_DOWN: 9,
  MES_DPAD_BUTTON_1_UP: 10,
  MES_DPAD_BUTTON_2_DOWN: 11,
  MES_DPAD_BUTTON_2_UP: 12,
  MES_DPAD_BUTTON_3_DOWN: 13,
  MES_DPAD_BUTTON_3_UP: 14,
  MES_DPAD_BUTTON_4_DOWN: 15,
  MES_DPAD_BUTTON_4_UP: 16,
  MES_DPAD_BUTTON_A_DOWN: 1,
  MES_DPAD_BUTTON_A_UP: 2,
  MES_DPAD_BUTTON_B_DOWN: 3,
  MES_DPAD_BUTTON_B_UP: 4,
  MES_DPAD_BUTTON_C_DOWN: 5,
  MES_DPAD_BUTTON_C_UP: 6,
  MES_DPAD_BUTTON_D_DOWN: 7,
  MES_DPAD_BUTTON_D_UP: 8,
  MES_REMOTE_CONTROL_EVT_FORWARD: 6,
  MES_REMOTE_CONTROL_EVT_NEXTTRACK: 4,
  MES_REMOTE_CONTROL_EVT_PAUSE: 2,
  MES_REMOTE_CONTROL_EVT_PLAY: 1,
  MES_REMOTE_CONTROL_EVT_PREVTRACK: 5,
  MES_REMOTE_CONTROL_EVT_REWIND: 7,
  MES_REMOTE_CONTROL_EVT_STOP: 3,
  MES_REMOTE_CONTROL_EVT_VOLUMEDOWN: 9,
  MES_REMOTE_CONTROL_EVT_VOLUMEUP: 8,
});

export const EventCreationMode: EnumObject = Object.freeze({ CreateOnly: 0, CreateAndFire: 1 });

/** Every enum exposed to user programs, by global name. */
export const GLOBAL_ENUMS: Readonly<Record<string, EnumObject>> = {
  Button,
  Gesture,
  IconNames,
  ArrowNames,
  Note,
  BeatFraction,
  Melodies,
  MelodyOptions,
  MelodyStopOptions,
  MusicEvent,
  SoundExpressionPlayMode,
  WaveShape,
  SoundExpressionEffect,
  InterpolationCurve,
  Dimension,
  Rotation,
  AcceleratorRange,
  TouchPin,
  TouchButtonEvent,
  DetectedSound,
  SoundThreshold,
  DigitalPin,
  AnalogPin,
  TouchTarget,
  TouchTargetMode,
  PinPullMode,
  PulseValue,
  PinEventType,
  NumberFormat,
  SerialPin,
  BaudRate,
  Delimiters,
  RadioPacketProperty,
  LedSpriteProperty,
  Direction,
  DisplayMode,
  EventBusSource,
  EventBusValue,
  EventCreationMode,
};

/** Name of an enum member from its value (first match), e.g. iconName(0) -> "Heart". */
export function memberName(e: EnumObject, value: number): string | undefined {
  for (const k of Object.keys(e)) if (e[k] === value) return k;
  return undefined;
}
