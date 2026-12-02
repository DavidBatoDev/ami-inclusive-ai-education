import type { MouseEvent } from "react";
import { navigate } from "../app/router";

/** Centres of the 3x3 dot grid inside the 22x22 glyph. */
const DOTS = [6.2, 11, 15.8];
const DOT_R = 1.9;

const n = (v: number): string => String(Math.round(v * 100) / 100);

function glyphPath(): string {
  const square = "M5 0h12a5 5 0 0 1 5 5v12a5 5 0 0 1-5 5H5a5 5 0 0 1-5-5V5a5 5 0 0 1 5-5Z";
  const r = n(DOT_R);
  const dots = DOTS.flatMap((y) =>
    DOTS.map((x) => `M${n(x - DOT_R)} ${n(y)}a${r} ${r} 0 1 0 ${n(DOT_R * 2)} 0a${r} ${r} 0 1 0 ${n(-DOT_R * 2)} 0Z`),
  ).join("");
  return square + dots;
}

/** The Codebit glyph path (22x22 rounded square with a 3x3 grid of dot holes, even-odd). */
export const CODEBIT_GLYPH_PATH = glyphPath();

/** White glyph for dark/blue backgrounds. */
export const CODEBIT_GLYPH_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 22"><path fill="#fff" fill-rule="evenodd" d="${CODEBIT_GLYPH_PATH}"/></svg>`;

/** Favicon / app icon: blue tile with white dots (readable on light and dark tab bars). */
export const CODEBIT_FAVICON_SVG =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#3454d1"/>` +
  `<g fill="#fff">${[9.5, 16, 22.5]
    .flatMap((y) => [9.5, 16, 22.5].map((x) => `<circle cx="${x}" cy="${y}" r="2.7"/>`))
    .join("")}</g></svg>`;

/** data: URI of CODEBIT_FAVICON_SVG. */
export const CODEBIT_FAVICON_DATA_URI = `data:image/svg+xml,${encodeURIComponent(CODEBIT_FAVICON_SVG)}`;

export interface CodebitGlyphProps {
  size?: number;
  color?: string;
  className?: string;
}

export function CodebitGlyph({ size = 22, color = "currentColor", className }: CodebitGlyphProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 22 22"
      aria-hidden="true"
      focusable="false"
    >
      <path fill={color} fillRule="evenodd" d={CODEBIT_GLYPH_PATH} />
    </svg>
  );
}

export interface LogoProps {
  /** Called after navigating home (e.g. to close panels). */
  onNavigate?: () => void;
}

/** Header logo: [glyph] Codebit | micro:bit. Clicking it goes to the home page. */
export function Logo({ onNavigate }: LogoProps) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate("/");
    onNavigate?.();
  };
  return (
    <a className="mc-logo" href="/" aria-label="Codebit for micro:bit home" onClick={onClick}>
      <span className="mc-logo__brand">
        <CodebitGlyph className="mc-logo__glyph" size={22} />
        <span className="mc-logo__word">Codebit</span>
      </span>
      <span className="mc-logo__divider" aria-hidden="true" />
      <span className="mc-logo__device">micro:bit</span>
    </a>
  );
}
