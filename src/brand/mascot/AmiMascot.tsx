import { useId, type CSSProperties } from "react";

/**
 * Ami mascot (v1 clean): flat white body with one fine outline, two small horns, oval eyes, soft pink
 * cheeks, a small smile, ink shoes. No gradients, no blur. Vector, so it scales smoothly at any size.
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

/** Flat palette (v1 clean). Fixed colors: the mascot looks the same on every theme. */
const C = {
  body: "#FFFFFF",
  line: "#23252F",
  belly: "#FFF3EC",
  shoe: "#23252F",
  eye: "#23252F",
  cheek: "#FF7AB6",
  shadow: "rgba(20, 21, 28, 0.10)",
};

export function AmiMascot({ pose = "idle", height = 120, flip = false, label = "Ami", className, style }: AmiMascotProps) {
  const id = useId().replace(/:/g, "");
  const { left, right, eyes } = look(pose);
  const arm = (side: "l" | "r", state: Arm) => {
    const cx = side === "l" ? 20 : 200;
    const rot = side === "l" ? -ARM_ROT[state] : ARM_ROT[state];
    // A capsule hanging from the shoulder, rotated around its top.
    return (
      <rect
        key={side}
        x={cx - 15}
        y={140}
        width={30}
        height={72}
        rx={15}
        transform={`rotate(${rot} ${cx} 146)`}
        fill={C.body}
        stroke={C.line}
        strokeWidth={6}
      />
    );
  };
  const eye = (cx: number) =>
    eyes === "open" ? (
      <g key={cx}>
        <ellipse cx={cx} cy={146} rx={8} ry={13} fill={C.eye} />
        <circle cx={cx + 2.5} cy={140.5} r={3} fill="#fff" />
      </g>
    ) : (
      <path
        key={cx}
        d={eyes === "happy" ? `M${cx - 9} 150 Q${cx} 134 ${cx + 9} 150` : `M${cx - 9} 146 Q${cx} 155 ${cx + 9} 146`}
        stroke={C.eye}
        strokeWidth={6}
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
        <clipPath id={`${id}clip`}>
          <path d={BODY} transform="translate(10 0)" />
        </clipPath>
      </defs>
      <ellipse cx="110" cy="276" rx="78" ry="10" fill={C.shadow} />
      <rect x="54" y="232" width="48" height="34" rx="17" fill={C.shoe} />
      <rect x="118" y="232" width="48" height="34" rx="17" fill={C.shoe} />
      {arm("l", left)}
      {arm("r", right)}
      <path d={BODY} transform="translate(10 0)" fill={C.body} />
      {/* Belly: one flat warm patch, clipped to the body. */}
      <g clipPath={`url(#${id}clip)`}>
        <ellipse cx="110" cy="246" rx="74" ry="44" fill={C.belly} />
      </g>
      <path d={BODY} transform="translate(10 0)" fill="none" stroke={C.line} strokeWidth={6} strokeLinejoin="round" />
      {eye(90)}
      {eye(130)}
      <ellipse cx="72" cy="174" rx="11" ry="6.5" fill={C.cheek} opacity=".55" />
      <ellipse cx="148" cy="174" rx="11" ry="6.5" fill={C.cheek} opacity=".55" />
      {/^speak|talk|wave/i.test(pose) ? (
        <ellipse cx="110" cy="176" rx="6" ry="5" fill={C.eye} />
      ) : (
        <path d="M103 172 Q110 178 117 172" stroke={C.eye} strokeWidth={4.5} strokeLinecap="round" fill="none" />
      )}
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
  const fg = ink ? "#FFFFFF" : "#23252F";
  const eye = ink ? "#23252F" : "#FFFFFF";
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
      <rect width="64" height="64" rx="16" fill={ink ? "#23252F" : "#FFFFFF"} stroke={ink ? "none" : "#E8E8ED"} />
      <g transform="translate(17.5 15) scale(.15)">
        <path d={BODY} transform="translate(-8 -11)" fill={fg} />
        <ellipse cx="74" cy="134" rx="11" ry="18" fill={eye} />
        <ellipse cx="114" cy="134" rx="11" ry="18" fill={eye} />
      </g>
      <circle cx="50" cy="14" r="4" fill="#FF4FA0" />
    </svg>
  );
}
