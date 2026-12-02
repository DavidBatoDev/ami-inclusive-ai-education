/**
 * Original illustrations for the download / pairing dialogs (inline SVG, no external images).
 */

import { useId } from "react";

const BOARD_BLACK = "#1a1a1a";
const GOLD = "#d4ae37";
const ACCENT = "#2f8fdc";
const PINK = "#e3008c";

const PAD_LABELS = ["0", "1", "2", "3V", "GND"] as const;

/** Step 1: a micro:bit with a USB cable plugged into its top edge; the power LED glows softly. */
export function MicrobitUsbArt() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const clip = `${uid}-board`;
  const glow = `${uid}-glow`;
  const padX = [30, 82, 135, 188, 240];
  return (
    <svg className="ed-art ed-art--usb" viewBox="0 0 270 262" width="270" height="262" role="img" aria-label="A micro:bit connected to a USB cable">
      <defs>
        <clipPath id={clip}>
          <rect x="4" y="52" width="262" height="206" rx="16" />
        </clipPath>
        <radialGradient id={glow}>
          <stop offset="0" stopColor="#ffd84d" stopOpacity="0.95" />
          <stop offset="0.45" stopColor="#ffc93a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffc93a" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* cable */}
      <rect x="122" y="0" width="26" height="12" fill="#2b2b2b" />
      <rect x="112" y="10" width="46" height="34" rx="4" fill="#1b1b1b" />
      <rect x="121" y="42" width="28" height="12" rx="1.5" fill="#b9bec4" />
      <rect x="125" y="45" width="20" height="4" fill="#8d9399" />

      {/* board */}
      <g clipPath={`url(#${clip})`}>
        <rect x="4" y="52" width="262" height="206" fill={BOARD_BLACK} />
        <path d="M4 52h66L4 120Z" fill={ACCENT} />
        <path d="M74 52h24L74 76Z" fill={ACCENT} />
        <path d="M102 52h12l-12 12Z" fill={ACCENT} />
        <rect x="4" y="214" width="262" height="44" fill={GOLD} />
        {Array.from({ length: 26 }, (_, i) => {
          const x = 14 + i * 9.6;
          return padX.some((p) => Math.abs(p - x) < 16) ? null : (
            <rect key={i} x={x} y="226" width="2.4" height="32" fill={BOARD_BLACK} />
          );
        })}
      </g>

      {/* power LED glow next to the USB socket */}
      <circle className="ed-art-glow" cx="96" cy="60" r="26" fill={`url(#${glow})`} />
      <rect x="93" y="57" width="6" height="5" rx="1" fill="#ffe680" />

      {/* logo */}
      <rect x="111" y="78" width="48" height="24" rx="12" fill="none" stroke="#e8b230" strokeWidth="5" />
      <circle cx="125" cy="90" r="3.6" fill="#e8b230" />
      <circle cx="145" cy="90" r="3.6" fill="#e8b230" />

      {/* microphone hole and LED */}
      <circle cx="174" cy="90" r="2.2" fill="none" stroke="#e8b230" strokeWidth="1.2" />

      {/* LEDs */}
      {Array.from({ length: 25 }, (_, i) => (
        <rect key={i} x={94 + (i % 5) * 20} y={112 + Math.floor(i / 5) * 20} width="6" height="11" rx="2" fill="#4a4a4a" />
      ))}

      {/* buttons */}
      {[18, 222].map((x) => (
        <g key={x}>
          <rect x={x} y="146" width="30" height="30" rx="3" fill="#9a9a9a" />
          <circle cx={x + 15} cy="161" r="9" fill="#111" />
          <circle cx={x + 4.5} cy="150.5" r="1.8" fill="#6e4d4d" />
          <circle cx={x + 25.5} cy="150.5" r="1.8" fill="#6e4d4d" />
          <circle cx={x + 4.5} cy="171.5" r="1.8" fill="#6e4d4d" />
          <circle cx={x + 25.5} cy="171.5" r="1.8" fill="#6e4d4d" />
        </g>
      ))}
      <circle cx="10" cy="161" r="2.4" fill="#fff" />
      <circle cx="260" cy="161" r="2.4" fill="#fff" />
      <path d="M18 196l14-14v14Z" fill={ACCENT} />
      <text x="25" y="194" fontFamily="Roboto, Arial, sans-serif" fontSize="9" fontWeight="700" fill={BOARD_BLACK}>
        A
      </text>
      <path d="M238 124h14l-14 14Z" fill={ACCENT} />
      <text x="239" y="133" fontFamily="Roboto, Arial, sans-serif" fontSize="9" fontWeight="700" fill={BOARD_BLACK}>
        B
      </text>

      {/* edge connector pads */}
      {padX.map((x, i) => (
        <g key={x}>
          <circle cx={x} cy="224" r="11" fill={GOLD} />
          <circle cx={x} cy="224" r="7" fill="#fff" />
          <text
            x={x}
            y="250"
            textAnchor="middle"
            fontFamily="Roboto, Arial, sans-serif"
            fontSize={PAD_LABELS[i].length > 2 ? 9 : 11}
            fontWeight="700"
            fill={BOARD_BLACK}
          >
            {PAD_LABELS[i]}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Step 2: the browser's device chooser, with the micro:bit row selected and an arrow pointing at it. */
export function PairPopupArt() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const shadow = `${uid}-shadow`;
  return (
    <svg className="ed-art ed-art--pair" viewBox="0 0 320 168" width="320" height="168" role="img" aria-label="The browser's device chooser with the micro:bit selected">
      <defs>
        <filter id={shadow} x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#000" floodOpacity="0.25" />
        </filter>
      </defs>
      {/* browser window */}
      <rect x="2" y="2" width="316" height="164" rx="8" fill="#eef1f4" stroke="#c7cdd4" />
      <path d="M2 10a8 8 0 0 1 8-8h300a8 8 0 0 1 8 8v18H2Z" fill="#dfe3e8" />
      <circle cx="16" cy="15" r="4" fill="#ff6159" />
      <circle cx="29" cy="15" r="4" fill="#ffbd2e" />
      <circle cx="42" cy="15" r="4" fill="#28c941" />
      <rect x="62" y="7" width="196" height="16" rx="8" fill="#fff" />
      <path d="M72 13.5a3 3 0 0 1 6 0v1.5h1v5h-8v-5h1Zm1.5 1.5h3v-1.5a1.5 1.5 0 0 0-3 0Z" fill="#5f6368" />
      <rect x="16" y="40" width="288" height="12" rx="3" fill="#dde3ea" />
      <rect x="16" y="60" width="200" height="12" rx="3" fill="#dde3ea" />
      <rect x="16" y="140" width="250" height="12" rx="3" fill="#dde3ea" />

      {/* permission popup */}
      <g filter={`url(#${shadow})`}>
        <rect x="22" y="30" width="236" height="122" rx="6" fill="#fff" stroke="#c4c9cf" />
      </g>
      <text x="34" y="50" fontFamily="Roboto, Arial, sans-serif" fontSize="11" fontWeight="700" fill="#202124">
        Codebit wants to connect
      </text>
      <rect x="34" y="58" width="212" height="56" fill="#fff" stroke="#c4c9cf" />
      <rect className="ed-art-pulse" x="35" y="59" width="210" height="18" fill="#d6e4fd" />
      <text x="44" y="72" fontFamily="Roboto, Arial, sans-serif" fontSize="10" fill="#202124">
        micro:bit
      </text>
      <path d="M150 112v-12h-8l16-17 16 17h-8v12Z" fill="#111" />
      <rect x="146" y="124" width="52" height="20" rx="3" fill="#3454d1" />
      <text x="172" y="137.5" textAnchor="middle" fontFamily="Roboto, Arial, sans-serif" fontSize="9.5" fontWeight="500" fill="#fff">
        Connect
      </text>
      <rect x="204" y="124" width="42" height="20" rx="3" fill="#fff" stroke="#c4c9cf" />
      <text x="225" y="137.5" textAnchor="middle" fontFamily="Roboto, Arial, sans-serif" fontSize="9.5" fontWeight="500" fill="#3454d1">
        Cancel
      </text>
    </svg>
  );
}

/** Download completed: a micro:bit wired to a laptop that shows the saved project file. */
export function DownloadDoneArt() {
  const heart = [1, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 18, 22];
  return (
    <svg className="ed-art ed-art--done" viewBox="0 0 300 168" width="300" height="168" role="img" aria-label="A micro:bit connected to a laptop showing the downloaded project file">
      {/* cable */}
      <path
        d="M66 64C64 28 92 12 120 20s34 40 30 62 8 34 24 34"
        fill="none"
        stroke={PINK}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <rect x="58" y="58" width="16" height="10" rx="2" fill="#2b2b2b" />

      {/* board */}
      <rect x="10" y="66" width="114" height="86" rx="9" fill={BOARD_BLACK} />
      <path d="M10 75a9 9 0 0 1 9-9h22L10 97Z" fill={ACCENT} />
      <path d="M10 136h114v7a9 9 0 0 1-9 9H19a9 9 0 0 1-9-9Z" fill={GOLD} />
      {[22, 44, 67, 90, 112].map((x) => (
        <circle key={x} cx={x} cy="140" r="5" fill="#fff" stroke={GOLD} strokeWidth="2" />
      ))}
      <rect x="54" y="72" width="26" height="12" rx="6" fill="none" stroke="#e8b230" strokeWidth="3" />
      {Array.from({ length: 25 }, (_, i) => (
        <rect
          key={i}
          x={49 + (i % 5) * 8.5}
          y={89 + Math.floor(i / 5) * 8.5}
          width="3.5"
          height="6"
          rx="1"
          fill={heart.includes(i) ? "#ff5f5f" : "#4a4a4a"}
        />
      ))}
      <rect x="16" y="104" width="13" height="13" rx="2" fill="#9a9a9a" />
      <circle cx="22.5" cy="110.5" r="4" fill="#111" />
      <rect x="105" y="104" width="13" height="13" rx="2" fill="#9a9a9a" />
      <circle cx="111.5" cy="110.5" r="4" fill="#111" />

      {/* sparkles */}
      <path d="M6 52l-6-6M18 44l-2-9M30 48l4-8" stroke={PINK} strokeWidth="3" strokeLinecap="round" />

      {/* laptop */}
      <rect x="168" y="26" width="118" height="82" rx="6" fill="#2f8fdc" stroke="#1b1b1b" strokeWidth="3" />
      <rect x="177" y="35" width="100" height="64" rx="2" fill="#eaf4fd" />
      <path d="M182 108h96l12 16H170Z" fill="#2f8fdc" stroke="#1b1b1b" strokeWidth="3" strokeLinejoin="round" />
      <path d="M212 118h36" stroke="#1b1b1b" strokeWidth="3" strokeLinecap="round" />

      {/* saved file */}
      <path d="M196 44h20l8 8v34h-28Z" fill="#fff" stroke="#2f8fdc" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M216 44v8h8" fill="none" stroke="#2f8fdc" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M210 56v16m-6-6 6 6 6-6" fill="none" stroke="#2f8fdc" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <text x="230" y="72" fontFamily="Roboto, Arial, sans-serif" fontSize="14" fontWeight="700" fill="#2f8fdc">
        .json
      </text>

      {/* checkmark badge */}
      <circle className="ed-art-pulse" cx="282" cy="30" r="13" fill="#107c10" />
      <path d="M275 30l5 5 9-10" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** USB trident for the "Want faster downloads?" card. */
export function UsbGlyph({ size = 40 }: { size?: number }) {
  return (
    <svg className="ed-usb-glyph" viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" focusable="false">
      <path
        d="M6 24h34M14 24l8-10h8M22 24l6 9h6"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M40 18l7 6-7 6Z" fill="currentColor" />
      <circle cx="7" cy="24" r="4.5" fill="currentColor" />
      <circle cx="32" cy="14" r="3.5" fill="currentColor" />
      <rect x="33" y="30" width="6" height="6" fill="currentColor" />
    </svg>
  );
}
