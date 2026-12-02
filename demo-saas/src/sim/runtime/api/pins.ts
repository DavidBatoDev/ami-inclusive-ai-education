/**
 * `pins` namespace. Digital / analog / servo writes update the board's pin outputs (shown under the board);
 * reads come from touch input and the analog input sliders. Buses (I2C, SPI) keep their settings and
 * answer like a device with nothing attached.
 */
import type { BoardRuntime } from "../board";
import { ID, PIN_EVT } from "../enums";
import type { Handler } from "../scheduler";
import type { MusicEngine } from "./music";

export function createPins(board: BoardRuntime, music: MusicEngine) {
  const bus = board.bus;
  const config = {
    analogPeriod: new Map<number, number>(),
    pull: new Map<number, number>(),
    events: new Map<number, number>(),
    touchMode: new Map<number, number>(),
    audioPin: ID.IO_P0 as number,
    audioPinEnabled: true,
    pitchPin: ID.IO_P0 as number,
    spiFrequency: 1000000,
    spiBits: 8,
    spiMode: 3,
    spiPins: [0, 0, 0],
  };

  function pinNumber(pin: number): number {
    return Math.trunc(Number(pin)) - ID.IO_P0;
  }

  function readAnalog(pin: number): number {
    const n = pinNumber(pin);
    if (n >= 0 && n < 3 && board.pinTouched[n]) return 1023;
    const external = board.analogIn.get(n);
    if (external !== undefined) return external;
    const written = board.pinValues.get(n);
    return written !== undefined ? written : 0;
  }

  const pins = {
    digitalReadPin(name: number): number {
      const n = pinNumber(name);
      if (n >= 0 && n < 3 && board.pinTouched[n]) return 1;
      const external = board.analogIn.get(n);
      if (external !== undefined) return external > 512 ? 1 : 0;
      const written = board.pinValues.get(n);
      if (written !== undefined) return written > 0 ? 1 : 0;
      return config.pull.get(n) === 1 ? 1 : 0;
    },
    digitalWritePin(name: number, value: number): void {
      board.setPinOut(pinNumber(name), Number(value) ? 1 : 0);
    },
    analogReadPin(name: number): number {
      return readAnalog(name);
    },
    analogWritePin(name: number, value: number): void {
      board.setPinOut(pinNumber(name), Math.max(0, Math.min(1023, Math.round(Number(value) || 0))));
    },
    analogSetPeriod(name: number, micros: number): void {
      config.analogPeriod.set(pinNumber(name), Math.max(0, Number(micros) || 0));
    },
    servoWritePin(name: number, value: number): void {
      const angle = Math.max(0, Math.min(180, Number(value) || 0));
      board.setPinOut(pinNumber(name), Math.round((angle * 1023) / 180));
    },
    servoSetPulse(name: number, micros: number): void {
      const us = Math.max(500, Math.min(2500, Number(micros) || 1500));
      board.setPinOut(pinNumber(name), Math.round(((us - 500) * 1023) / 2000));
    },
    servoSetContinuous(_name: number, _value: boolean): void {
      /* Continuous servos behave like positional ones in the simulator. */
    },
    map(value: number, fromLow: number, fromHigh: number, toLow: number, toHigh: number): number {
      return ((value - fromLow) * (toHigh - toLow)) / (fromHigh - fromLow) + toLow;
    },
    setPull(name: number, pull: number): void {
      config.pull.set(pinNumber(name), Math.trunc(Number(pull)) || 0);
    },
    setEvents(name: number, type: number): void {
      config.events.set(pinNumber(name), Math.trunc(Number(type)) || 0);
    },
    onPulsed(name: number, pulse: number, handler: Handler): void {
      if (typeof handler === "function") bus.listen(Math.trunc(Number(name)), Math.trunc(Number(pulse)) || PIN_EVT.PULSE_HI, handler);
    },
    pulseDuration(): number {
      return board.lastPulseMicros;
    },
    async pulseIn(name: number, value: number, maxDuration?: number): Promise<number> {
      const limitUs = Number(maxDuration) > 0 ? Number(maxDuration) : 2000000;
      const pulse = Math.trunc(Number(value)) === PIN_EVT.PULSE_LO ? PIN_EVT.PULSE_LO : PIN_EVT.PULSE_HI;
      const source = Math.trunc(Number(name));
      return board.sched.wait<number>((resolve) => {
        const timer = setTimeout(() => resolve(0), limitUs / 1000);
        const off = bus.onNext(source, pulse, () => resolve(board.lastPulseMicros));
        return () => {
          clearTimeout(timer);
          off();
        };
      });
    },
    async analogPitch(frequency: number, ms: number): Promise<void> {
      if (!config.audioPinEnabled) return;
      if (Number(ms) > 0) await music.tone(frequency, ms);
      else if (Number(frequency) > 0) music.ring(frequency);
      else await music.rest(0);
    },
    analogSetPitchPin(name: number): void {
      config.pitchPin = Math.trunc(Number(name)) || ID.IO_P0;
    },
    analogSetPitchVolume(volume: number): void {
      board.speaker.volume = Math.max(0, Math.min(255, Math.round(Number(volume) || 0)));
    },
    analogPitchVolume(): number {
      return board.speaker.volume;
    },
    setAudioPin(name: number): void {
      config.audioPin = Math.trunc(Number(name)) || ID.IO_P0;
    },
    setAudioPinEnabled(enabled: boolean): void {
      config.audioPinEnabled = !!enabled;
    },
    touchSetMode(name: number, mode: number): void {
      config.touchMode.set(Math.trunc(Number(name)), Math.trunc(Number(mode)) || 0);
    },
    i2cReadNumber(_address: number, _format: number, _repeated?: boolean): number {
      return 0;
    },
    i2cWriteNumber(_address: number, _value: number, _format: number, _repeated?: boolean): void {
      /* No I2C device is attached to the simulated board. */
    },
    i2cReadBuffer(_address: number, size: number, _repeat?: boolean): Uint8Array {
      return new Uint8Array(Math.max(0, Math.trunc(Number(size)) || 0));
    },
    i2cWriteBuffer(_address: number, _buf: ArrayLike<number>, _repeat?: boolean): number {
      return 0;
    },
    spiWrite(_value: number): number {
      return 0;
    },
    spiTransfer(_command: ArrayLike<number>, response?: Uint8Array): void {
      if (response) response.fill(0);
    },
    spiFrequency(frequency: number): void {
      config.spiFrequency = Math.max(0, Number(frequency) || 0);
    },
    spiFormat(bits: number, mode: number): void {
      config.spiBits = Math.trunc(Number(bits)) || 8;
      config.spiMode = Math.trunc(Number(mode)) || 0;
    },
    spiPins(mosi: number, miso: number, sck: number): void {
      config.spiPins = [Number(mosi) || 0, Number(miso) || 0, Number(sck) || 0];
    },
    createBuffer(size: number): Uint8Array {
      return new Uint8Array(Math.max(0, Math.trunc(Number(size)) || 0));
    },
  };
  return pins;
}
