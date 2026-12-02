/**
 * The micro:bit V2 board: an original SVG drawing (viewBox 500 x 408) with live LEDs,
 * pressable buttons / pins / logo, value indicators on written pins and the sensor
 * controls the program needs (shake, light level, temperature, compass, sound level,
 * gestures, tilt).
 */
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import type { BoardInput, BoardView, SensorUsage } from "../runtime";
import { GESTURES } from "../../shared/microbit";
import { clamp, isPrimaryPointer, toLocalPoint, useLatest, usePress } from "./interaction";
import { CompassDial, MicGlyph, ShakeButton, SunGlyph, Thermometer, VerticalSlider } from "./SensorControls";
import { DEFAULT_SENSORS, type SensorValues } from "./sensors";
import { ACCENT_GREY } from "./theme";

export interface BoardSvgProps {
  /** Live board state; null = nothing running yet (all LEDs off). */
  view: BoardView | null;
  /** Accent colour of this run (triangles, logo, A/B labels). */
  theme: string;
  /** Stopped / restarting look: greys instead of colours, no LED glow, inputs still drawn. */
  grey: boolean;
  onInput(ev: BoardInput): void;
  /** Which sensor controls to show. */
  usage: SensorUsage;
  /** Caption above the board (used when two boards are shown). */
  label?: string;
  /** Shows the extra "A+B" button (the program listens for Button.AB). */
  showAB?: boolean;
  /** Shows the gesture picker; defaults to `usage.gestures`. */
  showGesturePicker?: boolean;
  /** Appended to every control's aria-label so two boards stay distinguishable, e.g. " (micro:bit 2)". */
  labelSuffix?: string;
  /** Controlled sensor values; when omitted the board keeps its own. */
  sensors?: SensorValues;
  onSensorsChange?(values: SensorValues): void;
}

/* ------------------------------------------------------------------ */
/* Geometry (board units; the board is 500 x 408)                      */
/* ------------------------------------------------------------------ */

const W = 500;
const H = 408;
const BODY_RADIUS = 30;
const FONT = "'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif";

const C = {
  body: "#111111",
  ledOff: "#202020",
  ledOn: "#ff7f7f",
  ledOnGrey: "#9a9a9a",
  ledGlow: "#ff0a4b",
  gold: "#d4af37",
  goldGrey: "#aeaeae",
  housing: "#979797",
  cap: "#000000",
  capDot: "#704a4a",
  capDotGrey: "#525252",
  label: "#000000",
  sideDot: "#ffffff",
  focus: "#3fa9ff",
} as const;

const LED_X = [154.5, 200.6, 246.7, 292.8, 338.9];
const LED_Y = [113.5, 157.6, 201.7, 245.8, 289.9];
const LED_W = 10.3;
const LED_H = 20.3;
const LED_RX = 2.4;
const GLOW_GROW = 1.4;

const BUTTON_SIZE = 56.4;
const CAP_R = 14.2;
const CAP_DOT_OFFSET = 18.3;
const CAP_DOT_R = 5.9;
const BUTTON_A = { cx: 53.8, cy: 205.4 };
const BUTTON_B = { cx: 447.3, cy: 205.4 };
const AB_BUTTON = { cx: 447.3, cy: 266, size: 32 };
const SIDE_DOTS = [
  { cx: 13.9, cy: 202.4 },
  { cx: 487.2, cy: 202.4 },
];
const SIDE_DOT_R = 4.4;

const LOGO = { cx: 250.4, cy: 75.8, w: 78.4, h: 38.8, stroke: 10.2, dotDx: 19.6, dotR: 5.1 };

const STRIP_Y = 358.2;
const PAD_CY = 342.9;
const HOLE_R = 19;

interface PadSpec {
  x0: number;
  x1: number;
  text: string;
  pin?: 0 | 1 | 2;
}

const PADS: PadSpec[] = [
  { x0: 16.5, x1: 63.9, text: "0", pin: 0 },
  { x0: 116.5, x1: 162.8, text: "1", pin: 1 },
  { x0: 226.7, x1: 273.3, text: "2", pin: 2 },
  { x0: 338.1, x1: 384.6, text: "3V" },
  { x0: 435.9, x1: 483.5, text: "GND" },
];

/** Thin connector teeth between the big pads ([left, right] in board units). */
const TEETH: [number, number][] = [
  [0, 14.7],
  [66.9, 77.0], [79.4, 89.4], [91.6, 101.8], [104.0, 114.3],
  [164.8, 175.1], [177.2, 187.3], [189.6, 199.6], [202.0, 212.1], [214.4, 224.4],
  [276.2, 286.4], [288.6, 298.6], [300.9, 310.9], [313.2, 323.3], [325.7, 335.7],
  [386.5, 396.5], [398.9, 408.9], [411.0, 421.2], [423.4, 433.7],
  [485.4, 500],
];

function padPath(x0: number, x1: number): string {
  const r = (x1 - x0) / 2;
  return `M${x0} ${H}V${PAD_CY}A${r} ${r} 0 0 1 ${x1} ${PAD_CY}V${H}Z`;
}

function padTop(p: PadSpec): number {
  return PAD_CY - (p.x1 - p.x0) / 2;
}

/* ------------------------------------------------------------------ */
/* Tilt (accelerometer)                                                */
/* ------------------------------------------------------------------ */

interface Tilt {
  /** Degrees; positive = top edge (logo) tipped away / down. */
  x: number;
  /** Degrees; positive = right edge tipped away / down. */
  y: number;
}

const FLAT: Tilt = { x: 0, y: 0 };
const MAX_TILT = 90;
const TILT_STEP = 15;
const VISUAL_TILT = 0.38;

function accelerationOf(t: Tilt): BoardInput {
  const ax = (t.x * Math.PI) / 180;
  const ay = (t.y * Math.PI) / 180;
  const mg = (v: number) => clamp(Math.round(v * 1023), -1023, 1023);
  return { type: "acceleration", x: mg(Math.sin(ay)), y: mg(Math.sin(ax)), z: mg(-Math.cos(ax) * Math.cos(ay)) };
}

/* ------------------------------------------------------------------ */
/* Parts                                                               */
/* ------------------------------------------------------------------ */

interface ButtonPartProps {
  cx: number;
  cy: number;
  size: number;
  ariaLabel: string;
  dotColor: string;
  showDots: boolean;
  onPress(down: boolean): void;
  children?: ReactNode;
}

function ButtonPart({ cx, cy, size, ariaLabel, dotColor, showDots, onPress, children }: ButtonPartProps) {
  const { pressed, handlers } = usePress(onPress);
  const half = size / 2;
  const capR = (CAP_R * size) / BUTTON_SIZE;
  const dotOffset = (CAP_DOT_OFFSET * size) / BUTTON_SIZE;
  const dotR = (CAP_DOT_R * size) / BUTTON_SIZE;
  return (
    <g
      className="sim-part sim-btn"
      data-pressed={pressed ? "true" : "false"}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      {...handlers}
    >
      <rect className="sim-btn-housing" x={cx - half} y={cy - half} width={size} height={size} rx={2.5} fill={C.housing} />
      {showDots
        ? [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ].map(([dx, dy]) => (
            <circle key={`${dx}${dy}`} cx={cx + dx * dotOffset} cy={cy + dy * dotOffset} r={dotR} fill={dotColor} />
          ))
        : null}
      <circle className="sim-btn-cap" cx={cx} cy={cy} r={capR} fill={C.cap} />
      {children}
      <rect
        className="sim-focus-ring"
        data-sim-focus=""
        x={cx - half - 4}
        y={cy - half - 4}
        width={size + 8}
        height={size + 8}
        rx={5}
        fill="none"
        stroke={C.focus}
        strokeWidth={3}
        opacity={0}
      />
    </g>
  );
}

interface LogoPartProps {
  accent: string;
  ariaLabel: string;
  onPress(down: boolean): void;
}

function LogoPart({ accent, ariaLabel, onPress }: LogoPartProps) {
  const { pressed, handlers } = usePress(onPress);
  const x = LOGO.cx - LOGO.w / 2;
  const y = LOGO.cy - LOGO.h / 2;
  const rx = LOGO.h / 2;
  const outerW = LOGO.w + LOGO.stroke;
  const outerH = LOGO.h + LOGO.stroke;
  return (
    <g className="sim-part sim-logo" data-pressed={pressed ? "true" : "false"} role="button" tabIndex={0} aria-label={ariaLabel} {...handlers}>
      <rect x={LOGO.cx - outerW / 2} y={LOGO.cy - outerH / 2} width={outerW} height={outerH} rx={outerH / 2} fill="transparent" />
      <rect className="sim-logo-fill" x={x} y={y} width={LOGO.w} height={LOGO.h} rx={rx} fill={accent} fillOpacity={0} />
      <rect x={x} y={y} width={LOGO.w} height={LOGO.h} rx={rx} fill="none" stroke={accent} strokeWidth={LOGO.stroke} />
      <circle cx={LOGO.cx - LOGO.dotDx} cy={LOGO.cy} r={LOGO.dotR} fill={accent} />
      <circle cx={LOGO.cx + LOGO.dotDx} cy={LOGO.cy} r={LOGO.dotR} fill={accent} />
      <rect
        className="sim-focus-ring"
        data-sim-focus=""
        x={LOGO.cx - outerW / 2 - 4}
        y={LOGO.cy - outerH / 2 - 4}
        width={outerW + 8}
        height={outerH + 8}
        rx={outerH / 2 + 4}
        fill="none"
        stroke={C.focus}
        strokeWidth={3}
        opacity={0}
      />
    </g>
  );
}

interface PinPartProps {
  spec: PadSpec & { pin: 0 | 1 | 2 };
  uid: string;
  gold: string;
  accent: string;
  ariaLabel: string;
  /** Last value the program wrote (-1 = never). */
  out: number;
  /** External analog input set from the board (null = never). */
  analogIn: number | null;
  analogEnabled: boolean;
  onPress(down: boolean): void;
  onAnalog(value: number): void;
}

function PinPart({ spec, uid, gold, accent, ariaLabel, out, analogIn, analogEnabled, onPress, onAnalog }: PinPartProps) {
  const { pressed, set, handlers } = usePress(onPress);
  const latest = useLatest({ analogEnabled, onAnalog, analogIn });
  const top = padTop(spec);
  const cx = (spec.x0 + spec.x1) / 2;

  const analogFromPointer = (el: SVGGElement, clientX: number, clientY: number) => {
    if (!latest.current.analogEnabled) return;
    const p = toLocalPoint(el, clientX, clientY);
    if (!p) return;
    const ratio = clamp((H - p.y) / (H - top), 0, 1);
    latest.current.onAnalog(Math.round(ratio * 1023));
  };

  const onPointerDown = (e: ReactPointerEvent<SVGGElement>) => {
    if (!isPrimaryPointer(e)) return;
    handlers.onPointerDown(e);
    analogFromPointer(e.currentTarget, e.clientX, e.clientY);
  };
  const onPointerMove = (e: ReactPointerEvent<SVGGElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    analogFromPointer(e.currentTarget, e.clientX, e.clientY);
  };
  const onKeyDown = (e: ReactKeyboardEvent<SVGGElement>) => {
    if (latest.current.analogEnabled && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      e.stopPropagation();
      const current = latest.current.analogIn ?? 0;
      latest.current.onAnalog(clamp(current + (e.key === "ArrowUp" ? 64 : -64), 0, 1023));
      return;
    }
    handlers.onKeyDown(e);
  };

  // A value written by the program wins over the external input level.
  let level: number | null = null;
  let levelText: string | null = null;
  if (out >= 0) {
    level = out <= 1 ? out : clamp(out / 1023, 0, 1);
    levelText = String(Math.round(out));
  } else if (analogIn !== null) {
    level = clamp(analogIn / 1023, 0, 1);
    levelText = String(analogIn);
  }
  const holeTop = PAD_CY - HOLE_R;
  const fillH = level === null ? 0 : 2 * HOLE_R * level;
  const path = padPath(spec.x0, spec.x1);

  return (
    <g
      className="sim-part sim-pin"
      data-pressed={pressed ? "true" : "false"}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      {...handlers}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onKeyDown={onKeyDown}
      onBlur={() => set(false)}
    >
      <path d={path} fill={gold} />
      <circle cx={cx} cy={PAD_CY} r={HOLE_R} fill={C.body} />
      {fillH > 0 ? (
        <rect
          clipPath={`url(#${uid}-hole${spec.pin})`}
          x={cx - HOLE_R}
          y={holeTop + 2 * HOLE_R - fillH}
          width={2 * HOLE_R}
          height={fillH}
          fill={accent}
          fillOpacity={0.9}
        />
      ) : null}
      <path className="sim-pin-shade" d={path} fill="#000000" fillOpacity={0} />
      <text x={cx} y={386.8} textAnchor="middle" fontSize={18} fontWeight={700} fill={C.label}>
        {spec.text}
      </text>
      {levelText !== null ? (
        <text
          x={cx}
          y={PAD_CY + 4}
          textAnchor="middle"
          fontSize={11.5}
          fontWeight={700}
          fill="#ffffff"
          stroke={C.body}
          strokeWidth={3}
          paintOrder="stroke"
        >
          {levelText}
        </text>
      ) : null}
      <rect
        className="sim-focus-ring"
        data-sim-focus=""
        x={spec.x0 - 3}
        y={top - 3}
        width={spec.x1 - spec.x0 + 6}
        height={H - top + 3}
        rx={(spec.x1 - spec.x0) / 2 + 3}
        fill="none"
        stroke={C.focus}
        strokeWidth={3}
        opacity={0}
      />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Board                                                               */
/* ------------------------------------------------------------------ */

export function BoardSvg({
  view,
  theme,
  grey,
  onInput,
  usage,
  label,
  showAB = false,
  showGesturePicker,
  labelSuffix = "",
  sensors: controlledSensors,
  onSensorsChange,
}: BoardSvgProps) {
  const uid = `sim${useId().replace(/[^A-Za-z0-9_-]/g, "")}`;
  const clipId = `${uid}-body`;
  const glowId = `${uid}-glow`;

  const onInputRef = useLatest(onInput);
  const send = useCallback((ev: BoardInput) => onInputRef.current(ev), [onInputRef]);

  /* Sensor values: controlled by the panel, or kept here. */
  const [ownSensors, setOwnSensors] = useState<SensorValues>(DEFAULT_SENSORS);
  const sensors = controlledSensors ?? ownSensors;
  const sensorsRef = useRef(sensors);
  sensorsRef.current = sensors;
  const onSensorsChangeRef = useLatest(onSensorsChange);
  const updateSensors = useCallback(
    (patch: Partial<SensorValues>) => {
      const next: SensorValues = { ...sensorsRef.current, ...patch };
      sensorsRef.current = next;
      setOwnSensors(next);
      onSensorsChangeRef.current?.(next);
    },
    [onSensorsChangeRef],
  );

  /* Shake animation. */
  const [shaking, setShaking] = useState(0);
  useEffect(() => {
    if (!shaking) return;
    const t = window.setTimeout(() => setShaking(0), 460);
    return () => window.clearTimeout(t);
  }, [shaking]);
  const gesture = useCallback(
    (name: string) => {
      send({ type: "gesture", gesture: name });
      if (name === "Shake") setShaking((n) => n + 1);
    },
    [send],
  );

  /* Tilt (acceleration). */
  const stageRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState<Tilt>(FLAT);
  const tiltRef = useRef<Tilt>(FLAT);
  const tiltingRef = useRef(false);
  const [tilting, setTilting] = useState(false);
  const applyTilt = useCallback(
    (t: Tilt) => {
      const next = { x: clamp(t.x, -MAX_TILT, MAX_TILT), y: clamp(t.y, -MAX_TILT, MAX_TILT) };
      tiltRef.current = next;
      setTilt(next);
      send(accelerationOf(next));
    },
    [send],
  );
  const tiltFromPointer = (clientX: number, clientY: number): Tilt => {
    const stage = stageRef.current;
    if (!stage) return FLAT;
    const r = stage.getBoundingClientRect();
    const ox = clamp((clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1);
    const oy = clamp((clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
    return { x: -oy * MAX_TILT, y: ox * MAX_TILT };
  };
  const onSvgPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!usage.acceleration || !isPrimaryPointer(e)) return;
    if (e.target instanceof Element && e.target.closest(".sim-part")) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    tiltingRef.current = true;
    setTilting(true);
    applyTilt(tiltFromPointer(e.clientX, e.clientY));
  };
  const onSvgPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!tiltingRef.current) return;
    applyTilt(tiltFromPointer(e.clientX, e.clientY));
  };
  const endTilt = () => {
    if (!tiltingRef.current) return;
    tiltingRef.current = false;
    setTilting(false);
    applyTilt(FLAT);
  };
  const onStageKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!usage.acceleration || e.target !== e.currentTarget) return;
    const t = tiltRef.current;
    let next: Tilt | null = null;
    if (e.key === "ArrowLeft") next = { x: t.x, y: t.y - TILT_STEP };
    else if (e.key === "ArrowRight") next = { x: t.x, y: t.y + TILT_STEP };
    else if (e.key === "ArrowUp") next = { x: t.x + TILT_STEP, y: t.y };
    else if (e.key === "ArrowDown") next = { x: t.x - TILT_STEP, y: t.y };
    else if (e.key === "Home" || e.key === "0") next = FLAT;
    if (!next) return;
    e.preventDefault();
    applyTilt(next);
  };
  // Forget a held tilt when the program stops using the accelerometer.
  useEffect(() => {
    if (!usage.acceleration && (tiltRef.current.x !== 0 || tiltRef.current.y !== 0)) {
      tiltRef.current = FLAT;
      setTilt(FLAT);
    }
  }, [usage.acceleration]);

  /* Colours for this state. */
  const accent = grey ? ACCENT_GREY : theme;
  const gold = grey ? C.goldGrey : C.gold;
  const capDot = grey ? C.capDotGrey : C.capDot;
  const ledOn = grey ? C.ledOnGrey : C.ledOn;
  const leds = view?.leds ?? null;
  const pinsOut = view?.pinsOut ?? { P0: -1, P1: -1, P2: -1 };
  const outOf = (pin: 0 | 1 | 2) => (pin === 0 ? pinsOut.P0 : pin === 1 ? pinsOut.P1 : pinsOut.P2);

  const lit: { i: number; b: number }[] = [];
  if (leds) {
    for (let i = 0; i < 25; i++) {
      const b = leds[i] ?? 0;
      if (b > 0) lit.push({ i, b });
    }
  }
  const ledOpacity = (b: number) => Math.max(0.12, Math.min(1, b / 255));

  const tiltStyle: CSSProperties | undefined =
    tilt.x !== 0 || tilt.y !== 0 ? { transform: `rotateX(${tilt.x * VISUAL_TILT}deg) rotateY(${tilt.y * VISUAL_TILT}deg)` } : undefined;

  const name = (base: string) => `${base}${labelSuffix}`;
  const svgClass = `sim-board-svg${usage.acceleration ? " is-tiltable" : ""}${tilting ? " is-tilting" : ""}`;

  return (
    <div className={`sim-board${shaking ? " is-shaking" : ""}${grey ? " is-grey" : ""}`}>
      {label ? <div className="sim-board-label">{label}</div> : null}
      <div
        ref={stageRef}
        className="sim-board-stage"
        tabIndex={usage.acceleration ? 0 : undefined}
        role={usage.acceleration ? "group" : undefined}
        aria-label={usage.acceleration ? name("Tilt the micro:bit with the arrow keys") : undefined}
        onKeyDown={onStageKeyDown}
      >
        <div className="sim-board-tilt" style={tiltStyle}>
          <svg
            data-sim-board=""
            className={svgClass}
            viewBox={`0 0 ${W} ${H}`}
            xmlns="http://www.w3.org/2000/svg"
            fontFamily={FONT}
            role="group"
            aria-label={label ?? "micro:bit"}
            onPointerDown={onSvgPointerDown}
            onPointerMove={onSvgPointerMove}
            onPointerUp={endTilt}
            onPointerCancel={endTilt}
            onLostPointerCapture={endTilt}
          >
            <defs>
              <clipPath id={clipId}>
                <rect width={W} height={H} rx={BODY_RADIUS} />
              </clipPath>
              <filter id={glowId} filterUnits="userSpaceOnUse" x={110} y={70} width={300} height={290}>
                <feGaussianBlur stdDeviation={6.8} />
                <feComponentTransfer>
                  <feFuncA type="linear" slope={2} />
                </feComponentTransfer>
              </filter>
              {PADS.filter((p) => p.pin !== undefined).map((p) => (
                <clipPath key={p.text} id={`${uid}-hole${p.pin}`}>
                  <circle cx={(p.x0 + p.x1) / 2} cy={PAD_CY} r={HOLE_R} />
                </clipPath>
              ))}
            </defs>

            {/* Body */}
            <rect width={W} height={H} rx={BODY_RADIUS} fill={C.body} />

            <g clipPath={`url(#${clipId})`}>
              {/* Corner triangles */}
              <polygon points="0,0 113.5,0 0,113.5" fill={accent} />
              <polygon points="115.7,0 172.8,0 115.7,57.1" fill={accent} />
              <polygon points="173.5,0 201.3,0 173.5,27.8" fill={accent} />

              {/* Edge connector */}
              {TEETH.map(([x0, x1]) => (
                <rect key={x0} x={x0} y={STRIP_Y} width={x1 - x0} height={H - STRIP_Y} fill={gold} />
              ))}
              {PADS.map((p) => {
                if (p.pin !== undefined) {
                  const pin = p.pin;
                  return (
                    <PinPart
                      key={p.text}
                      spec={{ ...p, pin }}
                      uid={uid}
                      gold={gold}
                      accent={accent}
                      ariaLabel={name(`Pin ${pin}`)}
                      out={outOf(pin)}
                      analogIn={sensors.analogIn[pin]}
                      analogEnabled={usage.pins}
                      onPress={(down) => send({ type: "pin", pin, down })}
                      onAnalog={(value) => {
                        const analogIn: [number | null, number | null, number | null] = [...sensorsRef.current.analogIn];
                        analogIn[pin] = value;
                        updateSensors({ analogIn });
                        send({ type: "analogPin", pin, value });
                      }}
                    />
                  );
                }
                const cx = (p.x0 + p.x1) / 2;
                return (
                  <g key={p.text}>
                    <path d={padPath(p.x0, p.x1)} fill={gold} />
                    <circle cx={cx} cy={PAD_CY} r={HOLE_R} fill={C.body} />
                    <text x={cx} y={386.8} textAnchor="middle" fontSize={18} fontWeight={700} fill={C.label}>
                      {p.text}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* Logo (touch sensor) */}
            <LogoPart accent={accent} ariaLabel={name("Logo")} onPress={(down) => send({ type: "logo", down })} />

            {/* 5x5 LED matrix */}
            <g role="img" aria-label={`LED display, ${lit.length} of 25 lit`}>
              {LED_Y.map((y, row) =>
                LED_X.map((x, col) => (
                  <rect key={row * 5 + col} x={x} y={y} width={LED_W} height={LED_H} rx={LED_RX} fill={C.ledOff} />
                )),
              )}
              {!grey && lit.length > 0 ? (
                <g filter={`url(#${glowId})`}>
                  {lit.map(({ i, b }) => (
                    <rect
                      key={i}
                      x={LED_X[i % 5] - GLOW_GROW}
                      y={LED_Y[Math.floor(i / 5)] - GLOW_GROW}
                      width={LED_W + 2 * GLOW_GROW}
                      height={LED_H + 2 * GLOW_GROW}
                      rx={LED_RX + GLOW_GROW}
                      fill={C.ledGlow}
                      opacity={ledOpacity(b)}
                    />
                  ))}
                </g>
              ) : null}
              {lit.map(({ i, b }) => (
                <rect
                  key={i}
                  x={LED_X[i % 5]}
                  y={LED_Y[Math.floor(i / 5)]}
                  width={LED_W}
                  height={LED_H}
                  rx={LED_RX}
                  fill={ledOn}
                  opacity={ledOpacity(b)}
                />
              ))}
            </g>

            {/* Edge dots beside the buttons */}
            {SIDE_DOTS.map((d) => (
              <circle key={d.cx} cx={d.cx} cy={d.cy} r={SIDE_DOT_R} fill={C.sideDot} />
            ))}

            {/* A / B labels */}
            <polygon points="54.2,244.5 54.2,275.3 23.4,275.3" fill={accent} />
            <text x={44.6} y={272.8} textAnchor="middle" fontSize={20} fontWeight={700} fill={C.label}>
              A
            </text>
            <polygon points="448.1,134 478.1,134 448.1,164" fill={accent} />
            <text x={455.4} y={151.9} textAnchor="middle" fontSize={20} fontWeight={700} fill={C.label}>
              B
            </text>

            {/* Buttons */}
            <ButtonPart
              cx={BUTTON_A.cx}
              cy={BUTTON_A.cy}
              size={BUTTON_SIZE}
              ariaLabel={name("Button A")}
              dotColor={capDot}
              showDots
              onPress={(down) => send({ type: "button", button: "A", down })}
            />
            <ButtonPart
              cx={BUTTON_B.cx}
              cy={BUTTON_B.cy}
              size={BUTTON_SIZE}
              ariaLabel={name("Button B")}
              dotColor={capDot}
              showDots
              onPress={(down) => send({ type: "button", button: "B", down })}
            />
            {showAB ? (
              <g data-sim-overlay="">
                <ButtonPart
                  cx={AB_BUTTON.cx}
                  cy={AB_BUTTON.cy}
                  size={AB_BUTTON.size}
                  ariaLabel={name("Buttons A and B")}
                  dotColor={capDot}
                  showDots={false}
                  onPress={(down) => send({ type: "button", button: "AB", down })}
                />
                <text
                  x={AB_BUTTON.cx}
                  y={AB_BUTTON.cy + AB_BUTTON.size / 2 + 15}
                  textAnchor="middle"
                  fontSize={13}
                  fontWeight={700}
                  fill={accent}
                  pointerEvents="none"
                >
                  A+B
                </text>
              </g>
            ) : null}

            {/* Sensor controls */}
            {usage.lightLevel ? (
              <VerticalSlider
                x={10}
                y={12}
                label={name("Light level")}
                min={0}
                max={255}
                page={25}
                value={sensors.lightLevel}
                fill="#ffd43a"
                icon={<SunGlyph />}
                className="sim-light"
                onChange={(value) => {
                  updateSensors({ lightLevel: value });
                  send({ type: "lightLevel", value });
                }}
              />
            ) : null}
            {usage.shake ? <ShakeButton x={48} y={14} label={name("Shake")} onShake={() => gesture("Shake")} /> : null}
            {usage.temperature ? (
              <Thermometer
                x={100}
                y={64}
                label={name("Temperature")}
                value={sensors.temperature}
                onChange={(value) => {
                  updateSensors({ temperature: value });
                  send({ type: "temperature", value });
                }}
              />
            ) : null}
            {usage.compass ? (
              <CompassDial
                cx={414}
                cy={80}
                label={name("Compass heading")}
                value={sensors.compass}
                onChange={(value) => {
                  updateSensors({ compass: value });
                  send({ type: "compass", value });
                }}
              />
            ) : null}
            {usage.soundLevel ? (
              <VerticalSlider
                x={368}
                y={132}
                label={name("Sound level")}
                min={0}
                max={255}
                page={25}
                value={sensors.soundLevel}
                fill="#3adcfe"
                icon={<MicGlyph />}
                className="sim-sound"
                onChange={(value) => {
                  updateSensors({ soundLevel: value });
                  send({ type: "soundLevel", value });
                }}
              />
            ) : null}
          </svg>
        </div>
        {(showGesturePicker ?? usage.gestures) ? (
          <div className="sim-gesture" data-sim-overlay="">
            <select
              className="sim-gesture-select"
              aria-label={name("Gesture")}
              title="Send a gesture to the micro:bit"
              value=""
              onChange={(e) => {
                const value = e.currentTarget.value;
                if (value) gesture(value);
              }}
            >
              <option value="" disabled hidden>
                gesture
              </option>
              {GESTURES.map((g) => (
                <option key={g.name} value={g.name}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>
    </div>
  );
}
