/**
 * Sensor controls drawn on top of the board (inside the board SVG, in board units).
 * Each one is keyboard-accessible (role slider / button) and marked `data-sim-overlay`
 * so screenshots show the bare board.
 */
import type { ReactNode } from "react";
import { clamp, sliderKeyValue, usePress, useSvgDrag } from "./interaction";

const PANEL_FILL = "#ffffff";
const PANEL_OPACITY = 0.94;
const PANEL_STROKE = "rgba(0,0,0,0.28)";
const TRACK_FILL = "#d5d5d5";
const TEXT_DARK = "#333333";
const FOCUS = "#3fa9ff";

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

/* ------------------------------------------------------------------ */
/* Vertical slider (light level, sound level)                          */
/* ------------------------------------------------------------------ */

export interface VerticalSliderProps {
  /** Top-left corner in board units. */
  x: number;
  y: number;
  label: string;
  min: number;
  max: number;
  value: number;
  step?: number;
  page?: number;
  unit?: string;
  /** Colour of the filled part of the track. */
  fill: string;
  /** Glyph drawn centred at the top (coordinates around 0,0). */
  icon: ReactNode;
  className?: string;
  onChange(value: number): void;
}

const VS_W = 30;
const VS_H = 150;
const VS_TRACK_TOP = 31;
const VS_TRACK_H = 90;

export function VerticalSlider({ x, y, label, min, max, value, step = 1, page = 16, unit = "", fill, icon, className, onChange }: VerticalSliderProps) {
  const f = clamp((value - min) / (max - min), 0, 1);
  const thumbY = VS_TRACK_TOP + VS_TRACK_H * (1 - f);
  const { handlers } = useSvgDrag((_, ly) => {
    const ratio = clamp(1 - (ly - VS_TRACK_TOP) / VS_TRACK_H, 0, 1);
    onChange(clamp(roundTo(min + ratio * (max - min), step), min, max));
  });
  return (
    <g
      data-sim-overlay=""
      className={`sim-part sim-slider${className ? ` ${className}` : ""}`}
      transform={`translate(${x} ${y})`}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation="vertical"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={`${value}${unit}`}
      onKeyDown={(e) => {
        const next = sliderKeyValue(e, { value, min, max, step, page });
        if (next !== null && next !== value) onChange(next);
      }}
      {...handlers}
    >
      <rect width={VS_W} height={VS_H} rx={VS_W / 2} fill={PANEL_FILL} fillOpacity={PANEL_OPACITY} stroke={PANEL_STROKE} />
      <g transform={`translate(${VS_W / 2} 15)`}>{icon}</g>
      <rect x={VS_W / 2 - 4} y={VS_TRACK_TOP} width={8} height={VS_TRACK_H} rx={4} fill={TRACK_FILL} />
      <rect x={VS_W / 2 - 4} y={thumbY} width={8} height={VS_TRACK_TOP + VS_TRACK_H - thumbY} rx={4} fill={fill} />
      <circle cx={VS_W / 2} cy={thumbY} r={7} fill="#ffffff" stroke="#555555" strokeWidth={1.5} />
      <text x={VS_W / 2} y={VS_H - 11} textAnchor="middle" fontSize={11} fontWeight={700} fill={TEXT_DARK}>
        {value}
      </text>
      <rect className="sim-focus-ring" data-sim-focus="" x={-3.5} y={-3.5} width={VS_W + 7} height={VS_H + 7} rx={VS_W / 2 + 3.5} fill="none" stroke={FOCUS} strokeWidth={3} opacity={0} />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Thermometer (temperature)                                           */
/* ------------------------------------------------------------------ */

export interface ThermometerProps {
  x: number;
  y: number;
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange(value: number): void;
}

const TH_W = 30;
const TH_H = 206;
const TH_TUBE_TOP = 26;
const TH_TUBE_BOTTOM = 176;
const TH_BULB_Y = 188;
const MERCURY = "#e63022";

export function Thermometer({ x, y, label, value, min = -5, max = 50, onChange }: ThermometerProps) {
  const f = clamp((value - min) / (max - min), 0, 1);
  const levelY = TH_TUBE_BOTTOM - (TH_TUBE_BOTTOM - TH_TUBE_TOP) * f;
  const { handlers } = useSvgDrag((_, ly) => {
    const ratio = clamp((TH_TUBE_BOTTOM - ly) / (TH_TUBE_BOTTOM - TH_TUBE_TOP), 0, 1);
    onChange(clamp(Math.round(min + ratio * (max - min)), min, max));
  });
  return (
    <g
      data-sim-overlay=""
      className="sim-part sim-slider sim-thermometer"
      transform={`translate(${x} ${y})`}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation="vertical"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={`${value} °C`}
      onKeyDown={(e) => {
        const next = sliderKeyValue(e, { value, min, max, step: 1, page: 5 });
        if (next !== null && next !== value) onChange(next);
      }}
      {...handlers}
    >
      <rect width={TH_W} height={TH_H} rx={TH_W / 2} fill={PANEL_FILL} fillOpacity={PANEL_OPACITY} stroke={PANEL_STROKE} />
      <text x={TH_W / 2} y={17} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={TEXT_DARK}>
        {`${value}°C`}
      </text>
      <rect x={TH_W / 2 - 4.5} y={TH_TUBE_TOP} width={9} height={TH_BULB_Y - TH_TUBE_TOP} rx={4.5} fill={TRACK_FILL} />
      <rect x={TH_W / 2 - 3} y={levelY} width={6} height={TH_BULB_Y - levelY} rx={3} fill={MERCURY} />
      <circle cx={TH_W / 2} cy={TH_BULB_Y} r={9.5} fill={MERCURY} />
      {[0, 0.25, 0.5, 0.75, 1].map((t) => {
        const ty = TH_TUBE_BOTTOM - (TH_TUBE_BOTTOM - TH_TUBE_TOP) * t;
        return <line key={t} x1={TH_W / 2 + 6} x2={TH_W / 2 + 9.5} y1={ty} y2={ty} stroke="#888888" strokeWidth={1} />;
      })}
      <circle cx={TH_W / 2} cy={levelY} r={6.5} fill="#ffffff" stroke="#555555" strokeWidth={1.5} />
      <rect className="sim-focus-ring" data-sim-focus="" x={-3.5} y={-3.5} width={TH_W + 7} height={TH_H + 7} rx={TH_W / 2 + 3.5} fill="none" stroke={FOCUS} strokeWidth={3} opacity={0} />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Compass dial                                                        */
/* ------------------------------------------------------------------ */

export interface CompassDialProps {
  cx: number;
  cy: number;
  label: string;
  value: number;
  onChange(value: number): void;
}

const DIAL_R = 28;

export function CompassDial({ cx, cy, label, value, onChange }: CompassDialProps) {
  const { dragging, handlers } = useSvgDrag((lx, ly) => {
    if (Math.hypot(lx, ly) < 2) return;
    const deg = (Math.atan2(lx, -ly) * 180) / Math.PI;
    onChange(Math.round((deg + 360) % 360) % 360);
  });
  const ticks = Array.from({ length: 24 }, (_, i) => i * 15);
  return (
    <g
      data-sim-overlay=""
      className={`sim-part sim-compass${dragging ? " is-dragging" : ""}`}
      transform={`translate(${cx} ${cy})`}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={359}
      aria-valuenow={value}
      aria-valuetext={`${value} degrees`}
      onKeyDown={(e) => {
        const next = sliderKeyValue(e, { value, min: 0, max: 359, step: 5, page: 45, wrap: true });
        if (next !== null && next !== value) onChange(next);
      }}
      {...handlers}
    >
      <circle r={DIAL_R} fill={PANEL_FILL} fillOpacity={PANEL_OPACITY} stroke={PANEL_STROKE} />
      {ticks.map((deg) => {
        const major = deg % 90 === 0;
        return (
          <line
            key={deg}
            x1={0}
            x2={0}
            y1={-DIAL_R + 2}
            y2={-DIAL_R + (major ? 6 : 4)}
            stroke={major ? "#555555" : "#a0a0a0"}
            strokeWidth={major ? 1.6 : 1}
            transform={`rotate(${deg})`}
          />
        );
      })}
      {(
        [
          ["N", 0, -16.5],
          ["E", 17, 0],
          ["S", 0, 16.5],
          ["W", -17, 0],
        ] as const
      ).map(([letter, lx, ly]) => (
        <text key={letter} x={lx} y={ly + 2.8} textAnchor="middle" fontSize={7.5} fontWeight={700} fill={letter === "N" ? MERCURY : "#666666"}>
          {letter}
        </text>
      ))}
      <g transform={`rotate(${value})`}>
        <path d="M0 -21 4.2 0H-4.2z" fill={MERCURY} />
        <path d="M0 21 4.2 0H-4.2z" fill="#9a9a9a" />
      </g>
      <circle r={2.6} fill="#333333" />
      <text y={DIAL_R + 14} textAnchor="middle" fontSize={12} fontWeight={700} fill="#ffffff">
        {`${value}°`}
      </text>
      <circle className="sim-focus-ring" data-sim-focus="" r={DIAL_R + 3.5} fill="none" stroke={FOCUS} strokeWidth={3} opacity={0} />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* SHAKE button                                                        */
/* ------------------------------------------------------------------ */

export interface ShakeButtonProps {
  x: number;
  y: number;
  label: string;
  onShake(): void;
}

const SHAKE_W = 64;
const SHAKE_H = 24;

export function ShakeButton({ x, y, label, onShake }: ShakeButtonProps) {
  const { pressed, handlers } = usePress((down) => {
    if (down) onShake();
  });
  return (
    <g
      data-sim-overlay=""
      className="sim-part sim-shake"
      data-pressed={pressed ? "true" : "false"}
      transform={`translate(${x} ${y})`}
      role="button"
      tabIndex={0}
      aria-label={label}
      {...handlers}
    >
      <rect className="sim-shake-bg" width={SHAKE_W} height={SHAKE_H} rx={SHAKE_H / 2} fill="#ffffff" stroke={PANEL_STROKE} />
      <text x={SHAKE_W / 2} y={16.4} textAnchor="middle" fontSize={12} fontWeight={700} letterSpacing={1} fill={TEXT_DARK}>
        SHAKE
      </text>
      <rect className="sim-focus-ring" data-sim-focus="" x={-3.5} y={-3.5} width={SHAKE_W + 7} height={SHAKE_H + 7} rx={SHAKE_H / 2 + 3.5} fill="none" stroke={FOCUS} strokeWidth={3} opacity={0} />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Glyphs                                                              */
/* ------------------------------------------------------------------ */

/** Sun, centred on 0,0. */
export function SunGlyph() {
  const rays = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <g>
      <circle r={3.6} fill="#f5b400" />
      {rays.map((deg) => (
        <line key={deg} x1={0} x2={0} y1={-5.6} y2={-8} stroke="#f5b400" strokeWidth={1.6} strokeLinecap="round" transform={`rotate(${deg})`} />
      ))}
    </g>
  );
}

/** Microphone, centred on 0,0. */
export function MicGlyph() {
  return (
    <g>
      <rect x={-3} y={-8} width={6} height={10} rx={3} fill="#555555" />
      <path d="M-5.2 -1.5a5.2 5.2 0 0 0 10.4 0" fill="none" stroke="#555555" strokeWidth={1.4} strokeLinecap="round" />
      <path d="M0 3.7V7M-3 7h6" fill="none" stroke="#555555" strokeWidth={1.4} strokeLinecap="round" />
    </g>
  );
}
