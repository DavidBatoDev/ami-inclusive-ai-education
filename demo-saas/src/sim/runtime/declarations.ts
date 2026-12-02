/**
 * TypeScript declarations of everything the simulator runtime provides, for the code editor's
 * IntelliSense. Kept in sync with src/sim/runtime/api and src/sim/runtime/enums.
 */
import { SOUNDS } from "../../shared/microbit";
import { GLOBAL_ENUMS } from "./enums";

const ENUM_DOCS: Record<string, string> = {
  Button: "A button on the micro:bit.",
  Gesture: "A movement of the micro:bit detected by the accelerometer.",
  IconNames: "A built-in icon picture.",
  ArrowNames: "A direction arrow picture.",
  Note: "A musical note; the value is its frequency in Hz.",
  BeatFraction: "A fraction (or multiple) of a beat.",
  Melodies: "A built-in melody.",
  MelodyOptions: "How a melody started with startMelody plays.",
  MelodyStopOptions: "Which melodies to stop.",
  MusicEvent: "Melody playback events.",
  SoundExpressionPlayMode: "Whether a sound effect blocks until done.",
  WaveShape: "The wave shape of a sound effect.",
  SoundExpressionEffect: "An effect applied to a sound effect.",
  InterpolationCurve: "How a sound effect glides between frequencies.",
  Dimension: "An axis of a 3D sensor.",
  Rotation: "A rotation of the board.",
  AcceleratorRange: "The accelerometer measuring range.",
  TouchPin: "A touch-sensitive pin.",
  TouchButtonEvent: "A touch event on the logo.",
  DetectedSound: "A sound level event.",
  SoundThreshold: "A sound level threshold.",
  DigitalPin: "A pin used for digital input or output.",
  AnalogPin: "A pin used for analog input or output.",
  TouchTarget: "A touch-sensitive pin or the logo.",
  TouchTargetMode: "Touch sensing mode.",
  PinPullMode: "Internal pull resistor of a pin.",
  PulseValue: "A pulse level.",
  PinEventType: "Which events a pin raises.",
  NumberFormat: "Binary number formats for I2C and buffers.",
  SerialPin: "A pin usable for serial communication.",
  BaudRate: "A serial communication speed.",
  Delimiters: "Characters that end serial data.",
  RadioPacketProperty: "A property of the last received radio packet.",
  LedSpriteProperty: "A property of a game sprite.",
  Direction: "A turning direction.",
  DisplayMode: "How LED brightness levels are shown.",
  EventBusSource: "A message bus event source.",
  EventBusValue: "A message bus event value.",
  EventCreationMode: "Whether a raised event runs its handlers.",
};

function enumDecl(name: string, values: Readonly<Record<string, number>>): string {
  const members = Object.keys(values)
    .map((k) => `    ${k} = ${values[k]},`)
    .join("\n");
  return `/** ${ENUM_DOCS[name] ?? name} */\ndeclare enum ${name} {\n${members}\n}`;
}

const ENUMS = Object.keys(GLOBAL_ENUMS)
  .map((name) => enumDecl(name, GLOBAL_ENUMS[name]))
  .join("\n\n");

const SOUND_MEMBERS = SOUNDS.map((s) => `    /** The "${s}" sound. */\n    const ${s}: SoundExpression;`).join("\n");

const NAMESPACES = `
/** A picture of LEDs: 5 rows, any number of columns. */
interface Image {
    /** Plots the image at a given column offset without waiting. */
    plotImage(xOffset?: number): void;
    /** Shows the image at a column offset, then pauses. */
    showImage(xOffset?: number, interval?: number): void;
    /** Scrolls the image from right to left. */
    scrollImage(frameOffset?: number, interval?: number): void;
    /** Plots a 5-column frame of the image. */
    plotFrame(frame: number): void;
    /** Shows a 5-column frame of the image, then pauses. */
    showFrame(frame: number, interval?: number): void;
    /** Turns off every LED of the image. */
    clear(): void;
    /** Turns an LED of the image on or off. */
    setPixel(x: number, y: number, value: boolean): void;
    /** Is an LED of the image on? */
    pixel(x: number, y: number): boolean;
    /** Sets the brightness (0-255) of an LED of the image. */
    setPixelBrightness(x: number, y: number, value: number): void;
    /** Gets the brightness (0-255) of an LED of the image. */
    pixelBrightness(x: number, y: number): number;
    /** Number of columns. */
    width(): number;
    /** Number of rows (always 5). */
    height(): number;
}

/** Tagged sound effect (micro:bit V2). */
interface SoundExpression {
    /** Starts the sound in the background. */
    play(): void;
    /** Plays the sound and waits until it is done. */
    playUntilDone(): void;
}

/** Something that can be played with music.play. */
interface Playable {
    /** Plays it with the given playback mode. */
    play(mode?: music.PlaybackMode): void;
}

/** Interacts with the 5x5 LED screen and the program's main loop. */
declare namespace basic {
    /** Scrolls a number on the screen (a single digit is shown without scrolling). */
    function showNumber(value: number, interval?: number): void;
    /** Shows text on the screen, scrolling it when it is longer than one character. */
    function showString(text: string, interval?: number): void;
    /** Draws an image on the LED screen, then pauses (400 ms by default). */
    function showLeds(leds: string, interval?: number): void;
    /** Shows a built-in icon, then pauses (600 ms by default). */
    function showIcon(icon: IconNames, interval?: number): void;
    /** Shows an arrow, then pauses (600 ms by default). */
    function showArrow(direction: number, interval?: number): void;
    /** Shows an image as a sequence of 5-column frames. */
    function showAnimation(leds: string, interval?: number): void;
    /** Draws an image on the LED screen without pausing. */
    function plotLeds(leds: string): void;
    /** Turns off all the LEDs. */
    function clearScreen(): void;
    /** Repeats the code forever in the background. */
    function forever(body: () => void): void;
    /** Pauses for the given time in milliseconds. */
    function pause(ms: number): void;
    /** Sets the color of the RGB LED (boards with an RGB LED only). */
    function setLedColor(color: number): void;
    /** Turns off the RGB LED (boards with an RGB LED only). */
    function turnRgbLedOff(): void;
}

/** Events and data from sensors. */
declare namespace input {
    /** Runs code when a button is pressed and released. */
    function onButtonPressed(button: Button, body: () => void): void;
    /** Is a button currently pressed? */
    function buttonIsPressed(button: Button): boolean;
    /** Runs code when a gesture (like shaking) happens. */
    function onGesture(gesture: Gesture, body: () => void): void;
    /** Is the gesture currently happening? */
    function isGesture(gesture: Gesture): boolean;
    /** Runs code when a pin is touched and released. */
    function onPinPressed(name: TouchPin, body: () => void): void;
    /** Runs code when a touched pin is released. */
    function onPinReleased(name: TouchPin, body: () => void): void;
    /** Is a pin currently touched? */
    function pinIsPressed(name: TouchPin): boolean;
    /** Runs code when the logo is touched, pressed, released or long pressed (micro:bit V2). */
    function onLogoEvent(action: TouchButtonEvent, body: () => void): void;
    /** Is the logo touched? (micro:bit V2) */
    function logoIsPressed(): boolean;
    /** Runs code when a loud or quiet sound is detected (micro:bit V2). */
    function onSound(sound: DetectedSound, handler: () => void): void;
    /** Sound level from the microphone, 0 (quiet) to 255 (loud) (micro:bit V2). */
    function soundLevel(): number;
    /** Sets the sound level that counts as loud or quiet (micro:bit V2). */
    function setSoundThreshold(sound: SoundThreshold, threshold: number): void;
    /** Acceleration in milli-g along an axis, or the total strength. */
    function acceleration(dimension: Dimension): number;
    /** Sets the accelerometer measuring range. */
    function setAccelerometerRange(range: AcceleratorRange): void;
    /** Pitch or roll of the board, in degrees. */
    function rotation(kind: Rotation): number;
    /** Light level on the LED screen, 0 (dark) to 255 (bright). */
    function lightLevel(): number;
    /** Compass heading in degrees, 0 to 359. */
    function compassHeading(): number;
    /** Temperature in degrees Celsius. */
    function temperature(): number;
    /** Magnetic force in micro-teslas along an axis, or the total strength. */
    function magneticForce(dimension: Dimension): number;
    /** Calibrates the compass. */
    function calibrateCompass(): void;
    /** Is the compass calibrated? */
    function isCalibratedCompass(): boolean;
    /** Treats the compass as calibrated. */
    function assumeCalibrationCompass(): void;
    /** Clears the compass calibration. */
    function clearCalibrationCompass(): void;
    /** Milliseconds since the program started. */
    function runningTime(): number;
    /** Microseconds since the program started. */
    function runningTimeMicros(): number;
}

/** Tones, melodies, sound effects, tempo and volume. */
declare namespace music {
    /** How music.play plays a sound. */
    enum PlaybackMode {
        UntilDone = 0,
        InBackground = 1,
        LoopingInBackground = 2,
    }
    /** Plays a sound with a playback mode. */
    function play(toPlay: Playable, playbackMode: PlaybackMode): void;
    /** A melody written as notes ("C D E F G A B C5"), at a tempo in beats per minute. */
    function stringPlayable(melody: string, tempo: number): Playable;
    /** A single tone with a frequency (Hz) and a duration (ms). */
    function tonePlayable(note: number, duration: number): Playable;
    /** A built-in melody. */
    function builtInPlayableMelody(melody: Melodies): Playable;
    /** A built-in sound effect (micro:bit V2). */
    function builtinPlayableSoundEffect(soundExpression: SoundExpression): Playable;
    /** A built-in sound effect (micro:bit V2). */
    function builtinSoundEffect(soundExpression: SoundExpression): SoundExpression;
    /** Plays a built-in melody (used by the "play melody" block). */
    function _playDefaultBackground(toPlay: Playable, playbackMode: PlaybackMode): void;
    /** Plays a tone for a duration in milliseconds. */
    function playTone(frequency: number, ms: number): void;
    /** Plays a tone until another tone, a rest or stop all sounds. */
    function ringTone(frequency: number): void;
    /** Rests (plays nothing) for a duration in milliseconds. */
    function rest(ms: number): void;
    /** Duration of a beat fraction in milliseconds at the current tempo. */
    function beat(fraction?: BeatFraction): number;
    /** Current tempo in beats per minute. */
    function tempo(): number;
    /** Sets the tempo in beats per minute. */
    function setTempo(bpm: number): void;
    /** Changes the tempo by an amount of beats per minute. */
    function changeTempoBy(bpm: number): void;
    /** Frequency of a note. */
    function noteFrequency(name: Note): number;
    /** Sets the output volume, 0 to 255. */
    function setVolume(volume: number): void;
    /** Current output volume, 0 to 255. */
    function volume(): number;
    /** Turns the built-in speaker on or off (micro:bit V2). */
    function setBuiltInSpeakerEnabled(enabled: boolean): void;
    /** Is a sound playing? (micro:bit V2) */
    function isSoundPlaying(): boolean;
    /** Stops every sound and melody. */
    function stopAllSounds(): void;
    /** Stops the foreground and/or background melody. */
    function stopMelody(options: MelodyStopOptions): void;
    /** Runs code on melody playback events. */
    function onEvent(value: MusicEvent, handler: () => void): void;
    /** Notes of a built-in melody. */
    function builtInMelody(melody: Melodies): string[];
    /** Starts playing a melody without waiting. */
    function startMelody(melodyArray: string[], options?: MelodyOptions): void;
    /** Starts playing a melody without waiting. */
    function beginMelody(melodyArray: string[], options?: MelodyOptions): void;
    /** Plays a melody written as notes at a tempo and waits until it is done. */
    function playMelody(melody: string, tempo: number): void;
    /** Creates a sound effect (micro:bit V2). */
    function createSoundEffect(waveShape: WaveShape, startFrequency: number, endFrequency: number, startVolume: number, endVolume: number, duration: number, effect: SoundExpressionEffect, interpolation: InterpolationCurve): SoundExpression;
    /** Plays a sound effect (micro:bit V2). */
    function playSoundEffect(sound: SoundExpression, mode: SoundExpressionPlayMode): void;
    /** Kept for compatibility; tones always play on the speaker. */
    function setPlayTone(): void;
    /** Kept for compatibility; the speaker is silent between tones. */
    function setSilenceLevel(level: number): void;
}

/** Built-in sound effects (micro:bit V2). */
declare namespace soundExpression {
${SOUND_MEMBERS}
}

/** Control of the LED screen. */
declare namespace led {
    /** Turns on an LED. */
    function plot(x: number, y: number): void;
    /** Turns off an LED. */
    function unplot(x: number, y: number): void;
    /** Toggles an LED on or off. */
    function toggle(x: number, y: number): void;
    /** Is an LED on? */
    function point(x: number, y: number): boolean;
    /** Turns on an LED with a brightness, 0 to 255. */
    function plotBrightness(x: number, y: number, brightness: number): void;
    /** Brightness of an LED, 0 to 255. */
    function pointBrightness(x: number, y: number): number;
    /** Screen brightness, 0 to 255. */
    function brightness(): number;
    /** Sets the screen brightness, 0 to 255. */
    function setBrightness(value: number): void;
    /** Shows a vertical bar graph of a value up to a maximum. */
    function plotBarGraph(value: number, high: number, valueToConsole?: boolean): void;
    /** Turns the screen on or off. */
    function enable(on: boolean): void;
    /** Cancels the current and queued screen animations. */
    function stopAnimation(): void;
    /** Sets black and white or greyscale display mode. */
    function setDisplayMode(mode: DisplayMode): void;
    /** Current display mode. */
    function displayMode(): DisplayMode;
    /** Takes a picture of the screen. */
    function screenshot(): Image;
}

/** Communication between micro:bits over radio. */
declare namespace radio {
    /** Sets the radio group (0 to 255); only boards in the same group talk to each other. */
    function setGroup(id: number): void;
    /** Broadcasts a number. */
    function sendNumber(value: number): void;
    /** Broadcasts a name (up to 8 characters) and a number. */
    function sendValue(name: string, value: number): void;
    /** Broadcasts a string (up to 19 characters). */
    function sendString(msg: string): void;
    /** Broadcasts a buffer (up to 19 bytes). */
    function sendBuffer(msg: Uint8Array | number[]): void;
    /** Runs code when a number is received. */
    function onReceivedNumber(cb: (receivedNumber: number) => void): void;
    /** Runs code when a name and value are received. */
    function onReceivedValue(cb: (name: string, value: number) => void): void;
    /** Runs code when a string is received. */
    function onReceivedString(cb: (receivedString: string) => void): void;
    /** Runs code when a buffer is received. */
    function onReceivedBuffer(cb: (receivedBuffer: Uint8Array) => void): void;
    /** Runs code when any packet is received (legacy). */
    function onDataPacketReceived(cb: (packet: { receivedNumber: number; receivedString: string; receivedBuffer: Uint8Array; time: number; serial: number; signal: number }) => void): void;
    /** A property of the last received packet. */
    function receivedPacket(type: RadioPacketProperty): number;
    /** Number of the last received packet (legacy). */
    function receivedNumber(): number;
    /** String of the last received packet (legacy). */
    function receivedString(): string;
    /** Signal strength of the last received packet in dBm (legacy). */
    function receivedSignalStrength(): number;
    /** Sender serial number of the last received packet (legacy). */
    function receivedSerial(): number;
    /** Sender running time of the last received packet (legacy). */
    function receivedTime(): number;
    /** Sets the transmit power, 0 to 7. */
    function setTransmitPower(power: number): void;
    /** Sends the board serial number with every packet. */
    function setTransmitSerialNumber(transmit: boolean): void;
    /** Sets the frequency band, 0 to 83. */
    function setFrequencyBand(band: number): void;
    /** Raises a message bus event on the other boards. */
    function raiseEvent(src: number, value: number): void;
    /** Writes the last received packet to serial as JSON. */
    function writeReceivedPacketToSerial(): void;
    /** Turns the radio on. */
    function on(): void;
    /** Turns the radio off. */
    function off(): void;
}

/** Repeating code. */
declare namespace loops {
    /** Runs code repeatedly at an interval in milliseconds. */
    function everyInterval(interval: number, body: () => void): void;
}

/** Events, background work and device information. */
declare namespace control {
    /** Runs code in the background. */
    function inBackground(body: () => void): void;
    /** Runs code in the background. */
    function runInParallel(body: () => void): void;
    /** Waits for a message bus event. */
    function waitForEvent(src: number, value: number): void;
    /** Milliseconds since the program started. */
    function millis(): number;
    /** Microseconds since the program started. */
    function micros(): number;
    /** Restarts the program. */
    function reset(): void;
    /** Waits a number of microseconds. */
    function waitMicros(micros: number): void;
    /** Raises a message bus event. */
    function raiseEvent(src: number, value: number, mode?: EventCreationMode): void;
    /** Runs code when a message bus event is raised. */
    function onEvent(src: number, value: number, handler: () => void, flags?: number): void;
    /** Timestamp (microseconds) of the last event. */
    function eventTimestamp(): number;
    /** Value of the last event. */
    function eventValue(): number;
    /** An event source id. */
    function eventSourceId(id: EventBusSource): number;
    /** An event value id. */
    function eventValueId(id: EventBusValue): number;
    /** Friendly name of the device, like "vuzig". */
    function deviceName(): string;
    /** Serial number of the device. */
    function deviceSerialNumber(): number;
    /** Long serial number of the device, as bytes. */
    function deviceLongSerialNumber(): number[];
    /** A fresh event value for notifications. */
    function allocateNotifyEvent(): number;
    /** Stops the program with an error code. */
    function panic(code: number): void;
    /** Stops the program with an error when a condition is false. */
    function assert(condition: boolean, code?: number): void;
    /** Hardware version of the board. */
    function hardwareVersion(): string;
    /** Writes to the device log. */
    function dmesg(text: string): void;
}

/** A sprite in a game on the LED screen. */
declare namespace game {
    class LedSprite {
        /** Moves forward in the current direction. */
        move(leds: number): void;
        /** Moves to a position. */
        goTo(x: number, y: number): void;
        /** Turns right or left by degrees. */
        turn(direction: Direction, degrees: number): void;
        /** Turns right by degrees. */
        turnRight(degrees: number): void;
        /** Turns left by degrees. */
        turnLeft(degrees: number): void;
        /** Changes a property by an amount. */
        change(property: LedSpriteProperty, value: number): void;
        /** Sets a property. */
        set(property: LedSpriteProperty, value: number): void;
        /** Gets a property. */
        get(property: LedSpriteProperty): number;
        /** Changes x by an amount. */
        changeXBy(x: number): void;
        /** Changes y by an amount. */
        changeYBy(y: number): void;
        /** Sets x (0 to 4). */
        setX(x: number): void;
        /** Sets y (0 to 4). */
        setY(y: number): void;
        /** Column of the sprite. */
        x(): number;
        /** Row of the sprite. */
        y(): number;
        /** Direction in degrees (90 = right). */
        direction(): number;
        /** Sets the direction in degrees. */
        setDirection(degrees: number): void;
        /** Brightness, 0 to 255. */
        brightness(): number;
        /** Sets the brightness, 0 to 255. */
        setBrightness(value: number): void;
        /** Changes the brightness by an amount. */
        changeBrightnessBy(value: number): void;
        /** Blink interval in milliseconds (0 = no blink). */
        blink(): number;
        /** Sets the blink interval in milliseconds. */
        setBlink(ms: number): void;
        /** Bounces when it reaches an edge. */
        ifOnEdgeBounce(): void;
        /** Is it on the same LED as another sprite? */
        isTouching(other: LedSprite): boolean;
        /** Is it on an edge of the screen? */
        isTouchingEdge(): boolean;
        /** Removes the sprite. */
        delete(): void;
        /** Was the sprite deleted? */
        isDeleted(): boolean;
    }
    /** Creates a sprite at a position. */
    function createSprite(x: number, y: number): LedSprite;
    /** Current score. */
    function score(): number;
    /** Sets the score. */
    function setScore(value: number): void;
    /** Adds points to the score. */
    function addScore(points: number): void;
    /** Number of lives left. */
    function life(): number;
    /** Sets the number of lives. */
    function setLife(value: number): void;
    /** Adds lives. */
    function addLife(lives: number): void;
    /** Removes lives; the game is over at zero. */
    function removeLife(life: number): void;
    /** Starts a countdown in milliseconds; the game ends when it runs out. */
    function startCountdown(ms: number): void;
    /** Ends the game and shows the score. */
    function gameOver(): void;
    /** Is the game over? */
    function isGameOver(): boolean;
    /** Is the game paused? */
    function isPaused(): boolean;
    /** Is the game running? */
    function isRunning(): boolean;
    /** Pauses the game. */
    function pause(): void;
    /** Resumes the game. */
    function resume(): void;
    /** Scrolls the score. */
    function showScore(): void;
}

/** Creation and manipulation of LED images. */
declare namespace images {
    /** Creates an image from a picture of # and . characters. */
    function createImage(leds: string): Image;
    /** Creates a 10-column image. */
    function createBigImage(leds: string): Image;
    /** Image of a built-in icon. */
    function iconImage(i: IconNames): Image;
    /** Image of an arrow. */
    function arrowImage(i: ArrowNames): Image;
    /** Number of an arrow direction. */
    function arrowNumber(arrow: ArrowNames): number;
    /** Number of an icon. */
    function iconNumber(icon: IconNames): number;
}

/** Control of the edge connector pins. */
declare namespace pins {
    /** Reads a pin as digital (0 or 1). */
    function digitalReadPin(name: DigitalPin): number;
    /** Writes 0 or 1 to a pin. */
    function digitalWritePin(name: DigitalPin, value: number): void;
    /** Reads a pin as analog (0 to 1023). */
    function analogReadPin(name: AnalogPin): number;
    /** Writes an analog value (0 to 1023) to a pin. */
    function analogWritePin(name: AnalogPin, value: number): void;
    /** Sets the analog output period in microseconds. */
    function analogSetPeriod(name: AnalogPin, micros: number): void;
    /** Sets a servo angle (0 to 180). */
    function servoWritePin(name: AnalogPin, value: number): void;
    /** Sets a servo pulse width in microseconds. */
    function servoSetPulse(name: AnalogPin, micros: number): void;
    /** Marks a servo as continuous. */
    function servoSetContinuous(name: AnalogPin, value: boolean): void;
    /** Re-maps a number from one range to another. */
    function map(value: number, fromLow: number, fromHigh: number, toLow: number, toHigh: number): number;
    /** Sets the pull resistor of a pin. */
    function setPull(name: DigitalPin, pull: PinPullMode): void;
    /** Chooses which events a pin raises. */
    function setEvents(name: DigitalPin, type: PinEventType): void;
    /** Runs code when a pulse is seen on a pin. */
    function onPulsed(name: DigitalPin, pulse: PulseValue, body: () => void): void;
    /** Duration of the last pulse in microseconds. */
    function pulseDuration(): number;
    /** Waits for a pulse and returns its duration in microseconds (0 on timeout). */
    function pulseIn(name: DigitalPin, value: PulseValue, maxDuration?: number): number;
    /** Plays a tone on the audio pin. */
    function analogPitch(frequency: number, ms: number): void;
    /** Sets the pin used by analogPitch. */
    function analogSetPitchPin(name: AnalogPin): void;
    /** Sets the volume of analogPitch, 0 to 255. */
    function analogSetPitchVolume(volume: number): void;
    /** Volume of analogPitch. */
    function analogPitchVolume(): number;
    /** Sets the pin used for audio. */
    function setAudioPin(name: AnalogPin): void;
    /** Turns the audio pin on or off. */
    function setAudioPinEnabled(enabled: boolean): void;
    /** Sets the touch mode of a pin or the logo (micro:bit V2). */
    function touchSetMode(name: TouchTarget, mode: TouchTargetMode): void;
    /** Reads a number from an I2C device. */
    function i2cReadNumber(address: number, format: NumberFormat, repeated?: boolean): number;
    /** Writes a number to an I2C device. */
    function i2cWriteNumber(address: number, value: number, format: NumberFormat, repeated?: boolean): void;
    /** Reads bytes from an I2C device. */
    function i2cReadBuffer(address: number, size: number, repeat?: boolean): Uint8Array;
    /** Writes bytes to an I2C device. */
    function i2cWriteBuffer(address: number, buf: Uint8Array | number[], repeat?: boolean): number;
    /** Writes a byte over SPI and returns the response. */
    function spiWrite(value: number): number;
    /** Writes and reads bytes over SPI. */
    function spiTransfer(command: Uint8Array | number[], response?: Uint8Array): void;
    /** Sets the SPI frequency. */
    function spiFrequency(frequency: number): void;
    /** Sets the SPI bits and mode. */
    function spiFormat(bits: number, mode: number): void;
    /** Sets the SPI pins. */
    function spiPins(mosi: DigitalPin, miso: DigitalPin, sck: DigitalPin): void;
    /** Creates a zeroed byte buffer. */
    function createBuffer(size: number): Uint8Array;
}

/** Serial communication with the computer. */
declare namespace serial {
    /** Writes a line of text. */
    function writeLine(text: string): void;
    /** Writes text without a new line. */
    function writeString(text: string): void;
    /** Writes a number without a new line. */
    function writeNumber(value: number): void;
    /** Writes "name:value" as a line (shown as a chart in the data view). */
    function writeValue(name: string, value: number): void;
    /** Writes comma separated numbers as a line. */
    function writeNumbers(values: number[]): void;
    /** Writes bytes. */
    function writeBuffer(buffer: Uint8Array | number[]): void;
    /** Reads a line of text. */
    function readLine(): string;
    /** Reads text until a delimiter. */
    function readUntil(delimiter: string): string;
    /** Reads the buffered text. */
    function readString(): string;
    /** Reads bytes. */
    function readBuffer(length: number): Uint8Array;
    /** Runs code when data ending with a delimiter is received. */
    function onDataReceived(delimiters: string, body: () => void): void;
    /** The character of a delimiter. */
    function delimiters(del: Delimiters): string;
    /** Sends serial data over pins at a baud rate. */
    function redirect(tx: SerialPin, rx: SerialPin, rate: BaudRate): void;
    /** Sends serial data over USB. */
    function redirectToUSB(): void;
    /** Sets the baud rate. */
    function setBaudRate(rate: BaudRate): void;
    /** Sets the transmit buffer size. */
    function setTxBufferSize(size: number): void;
    /** Sets the receive buffer size. */
    function setRxBufferSize(size: number): void;
    /** Sets the padding used by writeLine. */
    function setWriteLinePadding(length: number): void;
}

interface Math {
    /** Random number between min and max, inclusive. */
    randomRange(min: number, max: number): number;
    /** Random true or false. */
    randomBoolean(): boolean;
    /** Keeps a value between a low and a high limit. */
    constrain(value: number, low: number, high: number): number;
    /** Re-maps a number from one range to another. */
    map(value: number, fromLow: number, fromHigh: number, toLow: number, toHigh: number): number;
    /** Integer division. */
    idiv(x: number, y: number): number;
    /** Rounds to a number of decimal digits. */
    roundWithPrecision(x: number, digits: number): number;
}

interface String {
    /** Compares with another string: negative, 0 or positive. */
    compare(that: string): number;
    /** Is the string empty? */
    isEmpty(): boolean;
}

interface Array<T> {
    /** Removes and returns the value at an index. */
    removeAt(index: number): T;
    /** Inserts a value at an index. */
    insertAt(index: number, value: T): void;
    /** Removes the first occurrence of a value; true if it was found. */
    removeElement(element: T): boolean;
    /** A random value of the array. */
    _pickRandom(): T;
    /** Value at an index. */
    get(index: number): T;
    /** Sets the value at an index. */
    set(index: number, value: T): void;
}

/** Console output; console.log writes a line to the serial console. */
interface Console {
    log(...data: any[]): void;
}
declare var console: Console;

/** Random integer between min and max, inclusive. */
declare function randint(min: number, max: number): number;
/** Converts a value to text. */
declare function convertToText(value: any): string;
/** Waits until a condition is true (checked every 20 ms), with an optional timeout in ms. */
declare function pauseUntil(condition: () => boolean, timeOut?: number): void;
`;

/** A .d.ts describing every namespace, enum and global the simulator supports. */
export const API_DECLARATIONS: string = `${NAMESPACES}\n${ENUMS}\n`;
