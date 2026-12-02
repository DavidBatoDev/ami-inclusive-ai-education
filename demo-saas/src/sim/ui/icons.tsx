import type { ReactNode } from "react";

/** Simulator toolbar glyphs, drawn on a 16x16 grid in currentColor. */

interface GlyphProps {
  className?: string;
  size?: number;
}

function Glyph({ className, size = 16, children }: GlyphProps & { children: ReactNode }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

const STROKE = {
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function StopGlyph(p: GlyphProps) {
  return (
    <Glyph {...p}>
      <rect x="2" y="2" width="12" height="12" rx="1.3" />
    </Glyph>
  );
}

export function PlayGlyph(p: GlyphProps) {
  return (
    <Glyph {...p}>
      <path d="M4 1.9 13.7 7.3a.8.8 0 0 1 0 1.4L4 14.1a.8.8 0 0 1-1.2-.7V2.6A.8.8 0 0 1 4 1.9z" />
    </Glyph>
  );
}

export function RefreshGlyph(p: GlyphProps) {
  const half = (
    <>
      <path d="M2.6 7.6A5.4 5.4 0 0 1 12 4.4" {...STROKE} strokeWidth={2} strokeLinecap="butt" />
      <path d="M14.3 1.5v5.2H9.1z" />
    </>
  );
  return (
    <Glyph {...p}>
      {half}
      <g transform="rotate(180 8 8)">{half}</g>
    </Glyph>
  );
}

export function BugGlyph(p: GlyphProps) {
  return (
    <Glyph {...p}>
      <path d="M5.2 4.3a2.8 2.6 0 0 1 5.6 0z" />
      <path d="M4.3 5.1h3.2v8.17A3.7 3.7 0 0 1 4.3 9.6z" />
      <path d="M8.5 5.1h3.2v4.5a3.7 3.7 0 0 1-3.2 3.67z" />
      <path
        d="M4.3 6.7 2.5 5.3M11.7 6.7l1.8-1.4M4.3 9.2H1.8M11.7 9.2h2.5M4.6 11.3l-1.9 1.9M11.4 11.3l1.9 1.9"
        {...STROKE}
        strokeWidth={1.5}
      />
    </Glyph>
  );
}

export function VolumeUpGlyph(p: GlyphProps) {
  return (
    <Glyph {...p}>
      <path d="M1.4 5.6h2.7l3.6-3v10.8l-3.6-3H1.4z" />
      <path d="M9.6 6a2.6 2.6 0 0 1 0 4M11.2 4.2a5 5 0 0 1 0 7.6M12.8 2.5a7.4 7.4 0 0 1 0 11" {...STROKE} strokeWidth={1.4} />
    </Glyph>
  );
}

export function VolumeMuteGlyph(p: GlyphProps) {
  return (
    <Glyph {...p}>
      <path d="M1.4 5.6h2.7l3.6-3v10.8l-3.6-3H1.4z" />
      <path d="M10.2 5.8l4.2 4.4M14.4 5.8l-4.2 4.4" {...STROKE} strokeWidth={1.7} />
    </Glyph>
  );
}

export function CameraGlyph(p: GlyphProps) {
  return (
    <Glyph {...p}>
      <path
        fillRule="evenodd"
        d="M2.5 4h2.3l1.1-1.6A.9.9 0 0 1 6.6 2h2.8a.9.9 0 0 1 .7.4L11.2 4h2.3A1.5 1.5 0 0 1 15 5.5v7A1.5 1.5 0 0 1 13.5 14h-11A1.5 1.5 0 0 1 1 12.5v-7A1.5 1.5 0 0 1 2.5 4zM8 5.6a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 1 0 0-6.6zm0 1.2a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 1 0 0-4.2z"
      />
    </Glyph>
  );
}

export function ExpandGlyph(p: GlyphProps) {
  return (
    <Glyph {...p}>
      <path d="M4 4l8 8" {...STROKE} strokeWidth={2.1} />
      <path d="M1.4 1.4h5.4L1.4 6.8z" />
      <path d="M14.6 14.6H9.2l5.4-5.4z" />
    </Glyph>
  );
}

export function CompressGlyph(p: GlyphProps) {
  return (
    <Glyph {...p}>
      <path d="M1.8 1.8l3.6 3.6M14.2 14.2l-3.6-3.6" {...STROKE} strokeWidth={2.1} />
      <path d="M7.2 7.2V2.4L2.4 7.2z" />
      <path d="M8.8 8.8v4.8l4.8-4.8z" />
    </Glyph>
  );
}

export function ChartGlyph(p: GlyphProps) {
  return (
    <Glyph {...p}>
      <path d="M1.8 1.8v12.4h12.4" {...STROKE} strokeWidth={1.6} />
      <path d="M4.2 11 7 7.4l2.4 2.1 4.3-5.3" {...STROKE} strokeWidth={1.7} />
    </Glyph>
  );
}

export function AlertGlyph(p: GlyphProps) {
  return (
    <Glyph {...p}>
      <path
        fillRule="evenodd"
        d="M8 .8a7.2 7.2 0 1 1 0 14.4A7.2 7.2 0 0 1 8 .8zm-.95 3.4h1.9l-.3 5.4H7.35zM8 10.6a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2z"
      />
    </Glyph>
  );
}

export function CloseGlyph(p: GlyphProps) {
  return (
    <Glyph {...p}>
      <path d="M3.8 3.8l8.4 8.4M12.2 3.8l-8.4 8.4" {...STROKE} strokeWidth={1.9} />
    </Glyph>
  );
}
