import { useId, type CSSProperties } from "react";

/**
 * Ami mascot (Riso direction, docs/brand/riso-tokens.json "mascot"): white clay blob, two small horns,
 * two oval eyes, pink cheeks, ink shoes. Vector, so it scales smoothly at any size.
 * Poses are simple variations of the idle drawing (arms and eyes); never busier than that.
 */

const BODY =
  "M38 240 C14 240 8 204 12 162 C16 122 32 92 46 62 C54 40 64 14 80 12 C92 11 97 38 100 52 C103 38 108 11 120 12 C136 14 146 40 154 62 C168 92 184 122 188 162 C192 204 186 240 162 240 Z";

/** The silhouette alone, in a 0 0 220 310 box (used by the logo mark). */
export const AMI_SILHOUETTE = BODY;

type Arm = "down" | "up" | "out" | "point";
type Eyes = "open" | "closed" | "happy";

/** Map any legacy sprite pose name to arms + eyes. Unknown names fall back to idle. */
function look(pose: string): { left: Arm; right: Arm; eyes: Eyes } {
  if (/blink|sleep/i.test(pose)) return { left: "down", right: "down", eyes: "closed" };
  if (/celebrate|success/i.test(pose)) return { left: "up", right: "up", eyes: "happy" };
  if (/wave|speak|hello/i.test(pose)) return { left: "down", right: "up", eyes: "open" };
  if (/point|cling|walk/i.test(pose)) return { left: "down", right: "point", eyes: "open" };
  if (/listen|think|confus|read/i.test(pose)) return { left: "out", right: "down", eyes: "open" };
  return { left: "down", right: "down", eyes: "open" };
}

// Arm ellipse transforms (around the shoulder) per state. Left arm mirrors right.
const ARM_ROT: Record<Arm, number> = { down: -8, out: -40, up: -150, point: -100 };

export interface AmiMascotProps {
  pose?: string;
  /** Rendered height in CSS px. Width follows the 290:312 drawing. */
  height?: number;
  flip?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

export function AmiMascot({ pose = "idle", height = 120, flip = false, label = "Ami", className, style }: AmiMascotProps) {
  const id = useId().replace(/:/g, "");
  const { left, right, eyes } = look(pose);
  const bg = `url(#${id}bg)`;
  const arm = (side: "l" | "r", state: Arm) => {
    const cx = side === "l" ? 14 : 206;
    const rot = side === "l" ? -ARM_ROT[state] : ARM_ROT[state];
    // rotate around the shoulder (top of the arm)
    return (
      <ellipse
        key={side}
        cx={cx}
        cy={176}
        rx={17}
        ry={42}
        transform={`rotate(${rot} ${cx} ${176 - 34})`}
        fill={bg}
        stroke="#FFC9AE"
        strokeOpacity=".7"
      />
    );
  };
  const eye = (cx: number) =>
    eyes === "open" ? (
      <g key={cx}>
        <ellipse cx={cx} cy={144} rx={7.5} ry={14} fill="#10163A" />
        <ellipse cx={cx + 2} cy={139} rx={2.5} ry={4} fill="#fff" />
      </g>
    ) : (
      <path
        key={cx}
        d={eyes === "happy" ? `M${cx - 9} 148 Q${cx} 132 ${cx + 9} 148` : `M${cx - 9} 144 Q${cx} 152 ${cx + 9} 144`}
        stroke="#10163A"
        strokeWidth={5}
        strokeLinecap="round"
        fill="none"
      />
    );
  return (
    <svg
      viewBox="-30 -20 290 332"
      height={height}
      width={(height * 290) / 332}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={className}
      style={{ display: "block", overflow: "visible", transform: flip ? "scaleX(-1)" : undefined, ...style }}
    >
      <defs>
        <radialGradient id={`${id}bg`} cx=".38" cy=".28" r=".85">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".55" stopColor="#fff" />
          <stop offset="1" stopColor="#FFE0CE" />
        </radialGradient>
        <linearGradient id={`${id}sh`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1B2570" />
          <stop offset="1" stopColor="#0B1038" />
        </linearGradient>
        <linearGradient id={`${id}shade`} x1="1" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FF9D6E" stopOpacity=".55" />
          <stop offset=".5" stopColor="#FF9D6E" stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}b10`}>
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <filter id={`${id}b4`}>
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <ellipse cx="110" cy="293" rx="82" ry="13" fill="#101A4A" opacity=".22" filter={`url(#${id}b10)`} />
      <rect x="50" y="236" width="52" height="30" rx="15" fill={`url(#${id}sh)`} />
      <rect x="118" y="236" width="52" height="30" rx="15" fill={`url(#${id}sh)`} />
      {arm("l", left)}
      {arm("r", right)}
      <g transform="translate(10 0)">
        <path d={BODY} fill={bg} stroke="#FFC9AE" strokeOpacity=".7" />
        <path d={BODY} fill={`url(#${id}shade)`} />
      </g>
      {eye(89.5)}
      {eye(130.5)}
      <ellipse cx="73" cy="172" rx="13" ry="7.5" fill="#FF4FA0" opacity=".5" filter={`url(#${id}b4)`} />
      <ellipse cx="147" cy="172" rx="13" ry="7.5" fill="#FF4FA0" opacity=".5" filter={`url(#${id}b4)`} />
      <ellipse cx="73" cy="107" rx="13" ry="37" fill="#fff" opacity=".9" filter={`url(#${id}b4)`} transform="rotate(12 73 107)" />
    </svg>
  );
}

export interface AmiMarkProps {
  /** Tile size in CSS px. */
  size?: number;
  /** ink = navy tile + sunshine silhouette (on light). paper/sun = sunshine tile + ink silhouette (on dark). */
  tile?: "ink" | "paper";
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** Logo mark: Ami silhouette in a rounded square (radius 28%). */
export function AmiMark({ size = 64, tile = "ink", label = "Ami", className, style }: AmiMarkProps) {
  const ink = tile === "ink";
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={className}
      style={{ display: "block", flex: "none", ...style }}
    >
      <rect width="64" height="64" rx="18" fill={ink ? "#101A4A" : "#FFD93D"} />
      <g transform="translate(17.5 14) scale(.15)">
        <path d={BODY} transform="translate(-8 -11)" fill={ink ? "#FFD93D" : "#101A4A"} />
      </g>
    </svg>
  );
}
