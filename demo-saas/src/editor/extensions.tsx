/**
 * The Extensions gallery catalogue (Settings > Extensions and the toolbox's Extensions row).
 * Added extensions are remembered on the project (`EditorProject.extensions`).
 */

import type { ReactNode } from "react";

export interface ExtensionInfo {
  id: string;
  name: string;
  description: string;
  /** Tile colour behind the artwork. */
  color: string;
}

export const EXTENSIONS: readonly ExtensionInfo[] = [
  { id: "neopixel", name: "NeoPixel", description: "Light up strips and rings of colourful addressable LEDs.", color: "#c2185b" },
  { id: "servo", name: "Servo", description: "Turn servo motors to exact angles, or spin continuous rotation servos.", color: "#3454d1" },
  { id: "sonar", name: "Sonar", description: "Measure distances with an ultrasonic sensor that sends out sound pulses.", color: "#00838f" },
  { id: "bluetooth", name: "Bluetooth", description: "Share sensor data and control your micro:bit from a phone or tablet.", color: "#0063b1" },
  { id: "datalogger", name: "Data Logger", description: "Record sensor readings in a table that stays on your micro:bit.", color: "#107c10" },
  { id: "grove", name: "Grove", description: "Plug-and-play modules: gesture, light, sound, ultrasonic and more.", color: "#2e7d32" },
  { id: "motor-driver", name: "Motor Driver", description: "Drive two DC motors forwards and backwards at any speed.", color: "#b22222" },
  { id: "robot-buggy", name: "Robot Buggy", description: "Steer a two-wheeled robot, follow lines and avoid obstacles.", color: "#e65722" },
  { id: "weather-station", name: "Weather Station", description: "Read temperature, humidity, air pressure, wind and rain sensors.", color: "#0288d1" },
  { id: "oled", name: "OLED Display", description: "Show text, numbers and drawings on a small 128x64 pixel screen.", color: "#37474f" },
  { id: "ir-remote", name: "IR Remote", description: "Receive button codes from an infrared remote control.", color: "#7b1fa2" },
  { id: "keypad", name: "Keypad", description: "Read key presses from a 4x4 matrix keypad.", color: "#9a7b0a" },
];

export function getExtension(id: string): ExtensionInfo | undefined {
  return EXTENSIONS.find((e) => e.id === id);
}

const W = "#fff";

function art(id: string): ReactNode {
  switch (id) {
    case "neopixel":
      return Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return <circle key={i} cx={32 + Math.cos(a) * 18} cy={32 + Math.sin(a) * 18} r="4.6" fill={W} opacity={0.45 + (i % 5) * 0.13} />;
      });
    case "servo":
      return (
        <>
          <rect x="14" y="26" width="36" height="22" rx="3" fill={W} />
          <rect x="8" y="33" width="48" height="8" rx="2" fill={W} opacity="0.7" />
          <circle cx="24" cy="26" r="6" fill={W} />
          <path d="M24 26L42 12" stroke={W} strokeWidth="6" strokeLinecap="round" />
        </>
      );
    case "sonar":
      return (
        <>
          <rect x="10" y="24" width="44" height="20" rx="3" fill={W} opacity="0.7" />
          <circle cx="22" cy="34" r="8" fill={W} />
          <circle cx="42" cy="34" r="8" fill={W} />
          <path d="M14 18a24 24 0 0 1 36 0M19 12a32 32 0 0 1 26 0" fill="none" stroke={W} strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case "bluetooth":
      return <path d="M22 22l20 20-10 9V13l10 9-20 20" fill="none" stroke={W} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />;
    case "datalogger":
      return (
        <>
          <rect x="12" y="14" width="40" height="36" rx="3" fill="none" stroke={W} strokeWidth="3.5" />
          <path d="M12 24h40M25 14v36M38 14v36" stroke={W} strokeWidth="2.5" />
          <path d="M16 44l8-8 7 4 9-12 8 6" fill="none" stroke={W} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
        </>
      );
    case "grove":
      return (
        <>
          <rect x="18" y="12" width="28" height="22" rx="2" fill={W} />
          <rect x="22" y="34" width="20" height="8" fill={W} opacity="0.7" />
          {[24, 30, 36, 42].map((x) => (
            <path key={x} d={`M${x - 2} 42v12`} stroke={W} strokeWidth="2.5" strokeLinecap="round" />
          ))}
        </>
      );
    case "motor-driver":
      return (
        <>
          <circle cx="32" cy="32" r="16" fill="none" stroke={W} strokeWidth="4" />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return <circle key={i} cx={32 + Math.cos(a) * 21} cy={32 + Math.sin(a) * 21} r="3.6" fill={W} />;
          })}
          <circle cx="32" cy="32" r="5" fill={W} />
        </>
      );
    case "robot-buggy":
      return (
        <>
          <rect x="14" y="20" width="36" height="20" rx="5" fill={W} />
          <circle cx="22" cy="44" r="7" fill={W} />
          <circle cx="42" cy="44" r="7" fill={W} />
          <circle cx="22" cy="44" r="3" fill="currentColor" />
          <circle cx="42" cy="44" r="3" fill="currentColor" />
          <path d="M26 20v-6h12v6" fill="none" stroke={W} strokeWidth="3" />
        </>
      );
    case "weather-station":
      return (
        <>
          <circle cx="24" cy="24" r="8" fill={W} opacity="0.75" />
          <path d="M20 48h24a8 8 0 0 0 0-16 11 11 0 0 0-21-2 9 9 0 0 0-3 18Z" fill={W} />
        </>
      );
    case "oled":
      return (
        <>
          <rect x="10" y="16" width="44" height="32" rx="3" fill="none" stroke={W} strokeWidth="3.5" />
          <path d="M17 26h20M17 32h28M17 38h14" stroke={W} strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case "ir-remote":
      return (
        <>
          <rect x="24" y="22" width="16" height="32" rx="4" fill={W} />
          <circle cx="32" cy="30" r="3" fill="currentColor" />
          <path d="M26 16a9 9 0 0 1 12 0M22 11a15 15 0 0 1 20 0" fill="none" stroke={W} strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case "keypad":
      return Array.from({ length: 16 }, (_, i) => (
        <rect key={i} x={13 + (i % 4) * 10} y={13 + Math.floor(i / 4) * 10} width="8" height="8" rx="2" fill={W} />
      ));
    default:
      return <circle cx="32" cy="32" r="14" fill={W} />;
  }
}

/** 64x64 white artwork for an extension card, drawn on the extension's colour. */
export function ExtensionArt({ id, color }: { id: string; color: string }) {
  return (
    <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true" focusable="false" style={{ color }}>
      {art(id)}
    </svg>
  );
}
