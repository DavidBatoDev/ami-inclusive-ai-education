// Ami spot illustrations (v1, clean). Flat shapes, one fine line weight, brand pastels, theme-aware
// through the --illo-* variables (motion.css). Use them where a picture explains faster than words:
// page headers, empty states, option cards in dialogs, the setup checklist. Never as tiny icons.
//
//   <Illustration name="knowledge" size={120} />
//
// Decorative by default (aria-hidden): the text beside it carries the meaning.
import type { CSSProperties, ReactNode } from "react";
import { AmiMascot } from "./mascot/AmiMascot";

export type IllustrationName =
  | "providers"
  | "agents"
  | "knowledge"
  | "deployments"
  | "executions"
  | "usage"
  | "workspace"
  | "website"
  | "upload"
  | "text"
  | "search"
  | "success"
  | "error"
  | "launch"
  | "team"
  | "security"
  | "openai"
  | "anthropic";

const L = { stroke: "var(--illo-line)", strokeWidth: 1.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const card = { fill: "var(--illo-card)", ...L };
const muted = { fill: "var(--illo-muted)" };
const ink = { fill: "var(--illo-ink)" };
const pink = { fill: "var(--illo-pink)", ...L };
const pinkSoft = { fill: "var(--illo-pink-soft)", ...L };
const sun = { fill: "var(--illo-sun)", ...L };
const mint = { fill: "var(--illo-mint)", ...L };
const peach = { fill: "var(--illo-peach)", ...L };

const Bg = () => <circle cx="80" cy="60" r="50" fill="var(--illo-bg)" />;
const Spark = ({ x, y, s = 1, tone = "var(--illo-pink-soft)" }: { x: number; y: number; s?: number; tone?: string }) => (
  <path
    d={`M${x} ${y - 6 * s}l${1.6 * s} ${4.4 * s} ${4.4 * s} ${1.6 * s}-${4.4 * s} ${1.6 * s}-${1.6 * s} ${4.4 * s}-${1.6 * s}-${4.4 * s}-${4.4 * s}-${1.6 * s} ${4.4 * s}-${1.6 * s}Z`}
    fill={tone}
  />
);

type Scene = { art: ReactNode; mascot?: { pose: string; x: number; y: number; h: number; flip?: boolean } };

const SCENES: Record<IllustrationName, Scene> = {
  providers: {
    art: (
      <>
        <Bg />
        <rect x="46" y="24" width="70" height="52" rx="10" {...card} />
        <circle cx="57" cy="35" r="2.5" fill="var(--illo-pink)" />
        <circle cx="65" cy="35" r="2.5" fill="var(--illo-sun)" />
        <circle cx="73" cy="35" r="2.5" fill="var(--illo-mint)" />
        <rect x="56" y="46" width="42" height="5" rx="2.5" {...muted} />
        <rect x="56" y="56" width="28" height="5" rx="2.5" {...muted} />
        <g transform="rotate(-18 56 88)">
          <rect x="70" y="89" width="5" height="7" rx="1.5" {...sun} />
          <rect x="62" y="89" width="5" height="5" rx="1.5" {...sun} />
          <rect x="49" y="84.5" width="34" height="7" rx="3.5" {...sun} />
          <circle cx="40" cy="88" r="11" {...sun} />
          <circle cx="37" cy="88" r="3.5" {...card} />
        </g>
        <circle cx="113" cy="76" r="15" {...pink} />
        <rect x="106.5" y="75" width="13" height="10" rx="2.5" fill="#fff" />
        <path d="M109.5 75v-3a3.5 3.5 0 0 1 7 0v3" stroke="#fff" strokeWidth="2" fill="none" />
        <Spark x={128} y={32} />
        <Spark x={30} y={44} s={0.7} tone="var(--illo-sun)" />
      </>
    ),
  },
  agents: {
    art: (
      <>
        <Bg />
        <rect x="66" y="24" width="72" height="68" rx="10" {...card} />
        <rect x="76" y="34" width="30" height="5" rx="2.5" {...ink} />
        <rect x="76" y="44" width="46" height="4" rx="2" {...muted} />
        <rect x="76" y="59" width="52" height="4" rx="2" {...muted} />
        <rect x="76" y="59" width="31" height="4" rx="2" fill="var(--illo-pink)" />
        <circle cx="107" cy="61" r="4.5" {...card} />
        <rect x="76" y="74" width="52" height="4" rx="2" {...muted} />
        <rect x="76" y="74" width="18" height="4" rx="2" fill="var(--illo-sun)" />
        <circle cx="94" cy="76" r="4.5" {...card} />
        <rect x="24" y="14" width="34" height="18" rx="9" {...pink} />
        <circle cx="34" cy="23" r="1.8" fill="#fff" />
        <circle cx="41" cy="23" r="1.8" fill="#fff" />
        <circle cx="48" cy="23" r="1.8" fill="#fff" />
        <Spark x={142} y={18} s={0.8} />
      </>
    ),
    mascot: { pose: "pointing", x: 12, y: 32, h: 66 },
  },
  knowledge: {
    art: (
      <>
        <Bg />
        <g transform="rotate(-9 74 58)">
          <rect x="46" y="26" width="52" height="66" rx="7" {...card} />
        </g>
        <rect x="62" y="20" width="56" height="72" rx="7" {...card} />
        <rect x="71" y="32" width="26" height="5" rx="2.5" {...ink} />
        <rect x="71" y="44" width="38" height="4" rx="2" {...muted} />
        <rect x="71" y="52" width="32" height="4" rx="2" {...muted} />
        <rect x="69" y="59" width="40" height="9" rx="3" fill="var(--illo-sun)" opacity=".75" />
        <rect x="71" y="61.5" width="34" height="4" rx="2" fill="var(--illo-line)" opacity=".35" />
        <rect x="71" y="74" width="36" height="4" rx="2" {...muted} />
        <path d="M104 20v18l5-4 5 4V20" {...pink} />
        <rect x="26" y="80" width="56" height="13" rx="3" {...mint} />
        <path d="M33 86.5h40" stroke="var(--illo-card)" strokeWidth="2" strokeLinecap="round" />
        <rect x="32" y="70" width="44" height="10" rx="3" {...peach} />
        <Spark x={130} y={36} />
      </>
    ),
  },
  deployments: {
    art: (
      <>
        <Bg />
        <rect x="26" y="22" width="104" height="74" rx="9" {...card} />
        <path d="M26 36h104" {...L} />
        <circle cx="35" cy="29" r="2.2" fill="var(--illo-pink)" />
        <circle cx="42" cy="29" r="2.2" fill="var(--illo-sun)" />
        <circle cx="49" cy="29" r="2.2" fill="var(--illo-mint)" />
        <rect x="60" y="26" width="52" height="6" rx="3" {...muted} />
        <rect x="36" y="45" width="34" height="6" rx="3" {...ink} />
        <rect x="36" y="57" width="46" height="4" rx="2" {...muted} />
        <rect x="36" y="65" width="38" height="4" rx="2" {...muted} />
        <rect x="36" y="76" width="26" height="9" rx="3" fill="var(--illo-line)" opacity=".85" />
        <rect x="92" y="44" width="46" height="32" rx="7" {...card} />
        <rect x="98" y="51" width="26" height="6" rx="3" fill="var(--illo-pink-soft)" />
        <rect x="106" y="61" width="26" height="6" rx="3" {...muted} />
        <circle cx="128" cy="88" r="11" {...pink} />
        <path d="M123.5 86.5a4.5 4.5 0 0 1 9 0v1a4.5 4.5 0 0 1-4.5 4.5h-3l-1.5 1.5Z" fill="#fff" />
        <rect x="10" y="62" width="30" height="22" rx="6" {...sun} />
        <path d="M21 69l-4 4 4 4M29 69l4 4-4 4" stroke="var(--illo-line)" strokeWidth="1.75" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  executions: {
    art: (
      <>
        <Bg />
        <rect x="24" y="24" width="66" height="22" rx="11" {...card} />
        <rect x="34" y="32.5" width="42" height="5" rx="2.5" {...muted} />
        <rect x="54" y="52" width="80" height="32" rx="12" {...pinkSoft} />
        <rect x="64" y="61" width="54" height="5" rx="2.5" fill="var(--illo-card)" />
        <rect x="64" y="70" width="36" height="5" rx="2.5" fill="var(--illo-card)" />
        <rect x="64" y="89" width="38" height="11" rx="5.5" {...card} />
        <path d="M70 94.5h4" stroke="var(--illo-pink)" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="78" y="93" width="18" height="3" rx="1.5" {...muted} />
        <circle cx="128" cy="38" r="12" {...mint} />
        <path d="M122.5 38l3.5 3.5 6.5-7" stroke="var(--illo-line)" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Spark x={32} y={74} s={0.8} tone="var(--illo-sun)" />
      </>
    ),
  },
  usage: {
    art: (
      <>
        <Bg />
        <rect x="32" y="24" width="84" height="68" rx="10" {...card} />
        <rect x="42" y="34" width="30" height="5" rx="2.5" {...ink} />
        <rect x="42" y="43" width="18" height="4" rx="2" {...muted} />
        <rect x="45" y="62" width="10" height="18" rx="2.5" {...muted} />
        <rect x="60" y="52" width="10" height="28" rx="2.5" fill="var(--illo-pink-soft)" />
        <rect x="75" y="44" width="10" height="36" rx="2.5" fill="var(--illo-pink)" />
        <rect x="90" y="56" width="10" height="24" rx="2.5" fill="var(--illo-sun)" />
        <path d="M42 80.5h64" {...L} />
        <circle cx="120" cy="80" r="14" {...sun} />
        <circle cx="120" cy="80" r="8.5" fill="none" {...L} />
        <path d="M120 75.5v9" stroke="var(--illo-line)" strokeWidth="1.75" strokeLinecap="round" />
        <Spark x={132} y={34} />
      </>
    ),
  },
  workspace: {
    art: (
      <>
        <Bg />
        <rect x="44" y="44" width="72" height="50" rx="4" {...card} />
        <rect x="64" y="20" width="32" height="13" rx="4" {...ink} />
        <rect x="70" y="25" width="20" height="3" rx="1.5" fill="var(--illo-card)" />
        <rect x="38" y="33" width="84" height="13" rx="3" {...card} />
        <rect x="48.5" y="33.75" width="10.5" height="11.5" fill="var(--illo-pink)" />
        <rect x="69.5" y="33.75" width="10.5" height="11.5" fill="var(--illo-pink)" />
        <rect x="90.5" y="33.75" width="10.5" height="11.5" fill="var(--illo-pink)" />
        <rect x="111.5" y="33.75" width="9.75" height="11.5" fill="var(--illo-pink)" />
        <rect x="38" y="33" width="84" height="13" rx="3" fill="none" {...L} />
        <rect x="50" y="58" width="16" height="15" rx="2.5" fill="var(--illo-mint)" opacity=".8" stroke="var(--illo-line)" strokeWidth="1.5" />
        <rect x="94" y="58" width="16" height="15" rx="2.5" fill="var(--illo-mint)" opacity=".8" stroke="var(--illo-line)" strokeWidth="1.5" />
        <rect x="71" y="62" width="18" height="32" rx="3" {...pinkSoft} />
        <circle cx="84" cy="79" r="1.5" fill="var(--illo-line)" />
        <path d="M30 94h100" {...L} />
        <Spark x={132} y={24} s={0.8} tone="var(--illo-sun)" />
      </>
    ),
  },
  website: {
    art: (
      <>
        <Bg />
        <circle cx="74" cy="56" r="30" {...card} />
        <ellipse cx="74" cy="56" rx="13" ry="30" fill="none" {...L} />
        <path d="M44 56h60M48 42h52M48 70h52" {...L} />
        <path d="M58 34c6 3 8 8 6 12-2 3-7 2-9 6" fill="none" stroke="var(--illo-mint)" strokeWidth="3" strokeLinecap="round" opacity=".9" />
        <path d="M100 62l22 9-9.5 3.2-3.2 9.3Z" {...pink} />
        <path d="M120 58l3-3M126 66l4-1M113 54l-1-4" stroke="var(--illo-line)" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="22" y="84" width="40" height="13" rx="6.5" {...card} />
        <rect x="29" y="89" width="26" height="3" rx="1.5" fill="var(--illo-pink)" opacity=".8" />
        <Spark x={124} y={30} s={0.8} tone="var(--illo-sun)" />
      </>
    ),
  },
  upload: {
    art: (
      <>
        <Bg />
        <path d="M63 20h31l13 13v52a7 7 0 0 1-7 7H63a7 7 0 0 1-7-7V27a7 7 0 0 1 7-7Z" {...card} />
        <path d="M94 20v9a4 4 0 0 0 4 4h9" fill="none" {...L} />
        <rect x="46" y="40" width="26" height="12" rx="3" {...pink} />
        <rect x="51" y="44.5" width="16" height="3" rx="1.5" fill="#fff" />
        <rect x="66" y="60" width="30" height="4" rx="2" {...muted} />
        <rect x="66" y="68" width="24" height="4" rx="2" {...muted} />
        <rect x="66" y="76" width="28" height="4" rx="2" {...muted} />
        <circle cx="108" cy="84" r="14" {...mint} />
        <path d="M108 90v-12M103 82.5l5-5 5 5" stroke="var(--illo-line)" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Spark x={36} y={78} s={0.8} />
      </>
    ),
  },
  text: {
    art: (
      <>
        <Bg />
        <rect x="40" y="24" width="72" height="68" rx="8" {...card} />
        <rect x="40" y="24" width="72" height="14" rx="8" fill="var(--illo-sun)" stroke="var(--illo-line)" strokeWidth="1.5" />
        <path d="M40.75 34h70.5" stroke="var(--illo-sun)" strokeWidth="6" />
        <path d="M40 38h72" {...L} />
        <rect x="50" y="48" width="50" height="4" rx="2" {...muted} />
        <rect x="50" y="57" width="42" height="4" rx="2" {...muted} />
        <rect x="50" y="66" width="48" height="4" rx="2" {...muted} />
        <rect x="50" y="75" width="26" height="4" rx="2" {...muted} />
        <g transform="rotate(-42 112 78)">
          <rect x="98" y="73" width="38" height="10" rx="2" {...pink} />
          <path d="M98 73l-9 5 9 5Z" {...peach} />
          <rect x="132" y="73" width="7" height="10" rx="2" {...card} />
        </g>
        <Spark x={30} y={40} s={0.8} />
      </>
    ),
  },
  search: {
    art: (
      <>
        <Bg />
        <rect x="42" y="20" width="58" height="72" rx="7" {...card} />
        <rect x="51" y="31" width="26" height="5" rx="2.5" {...ink} />
        <rect x="51" y="43" width="40" height="4" rx="2" {...muted} />
        <rect x="49" y="51" width="44" height="9" rx="3" fill="var(--illo-sun)" opacity=".75" />
        <rect x="51" y="53.5" width="36" height="4" rx="2" fill="var(--illo-line)" opacity=".35" />
        <rect x="51" y="66" width="34" height="4" rx="2" {...muted} />
        <rect x="51" y="74" width="38" height="4" rx="2" {...muted} />
        <path d="M114 82l13 13" stroke="var(--illo-line)" strokeWidth="8" strokeLinecap="round" />
        <path d="M114 82l13 13" stroke="var(--illo-pink)" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="102" cy="70" r="17" fill="var(--illo-card)" fillOpacity=".55" stroke="var(--illo-line)" strokeWidth="2.5" />
        <Spark x={126} y={36} />
      </>
    ),
  },
  success: {
    art: (
      <>
        <Bg />
        <circle cx="80" cy="58" r="26" {...mint} />
        <path d="M68 58l8 8 16-17" stroke="var(--illo-line)" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="36" y="30" width="8" height="4" rx="2" fill="var(--illo-pink)" transform="rotate(-30 40 32)" />
        <rect x="118" y="34" width="8" height="4" rx="2" fill="var(--illo-sun)" transform="rotate(25 122 36)" />
        <rect x="120" y="80" width="8" height="4" rx="2" fill="var(--illo-pink-soft)" transform="rotate(-20 124 82)" />
        <circle cx="42" cy="84" r="3" fill="var(--illo-sun)" />
        <circle cx="112" cy="22" r="2.5" fill="var(--illo-pink)" />
        <Spark x={30} y={58} s={0.8} />
        <Spark x={134} y={60} s={0.7} tone="var(--illo-sun)" />
      </>
    ),
  },
  error: {
    art: (
      <>
        <Bg />
        <path d="M18 64h26" {...L} />
        <rect x="40" y="52" width="26" height="24" rx="5" {...card} />
        <path d="M66 58h8M66 70h8" stroke="var(--illo-line)" strokeWidth="3" strokeLinecap="round" />
        <rect x="88" y="52" width="26" height="24" rx="5" {...pinkSoft} />
        <rect x="80" y="58.5" width="8" height="11" rx="2" {...card} />
        <path d="M114 64h28" {...L} />
        <path d="M80 40l-3 6h5l-3 6" stroke="var(--illo-sun)" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M70 44l-4-4M90 44l4-4" stroke="var(--illo-line)" strokeWidth="1.5" strokeLinecap="round" />
      </>
    ),
  },
  launch: {
    art: (
      <>
        <Bg />
        <rect x="60" y="20" width="80" height="78" rx="10" {...card} />
        <rect x="70" y="30" width="34" height="5" rx="2.5" {...ink} />
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <circle cx="76" cy={50 + i * 13} r="4.5" fill={i < 2 ? "var(--illo-mint)" : "var(--illo-card)"} stroke="var(--illo-line)" strokeWidth="1.5" />
            {i < 2 && <path d={`M74 ${50 + i * 13}l1.6 1.6 3-3.2`} stroke="var(--illo-line)" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
            <rect x="86" y={48 + i * 13} width={[40, 32, 44, 28][i]} height="4" rx="2" fill={i < 2 ? "var(--illo-muted)" : "var(--illo-muted)"} opacity={i < 2 ? 0.6 : 1} />
          </g>
        ))}
        <rect x="16" y="14" width="34" height="18" rx="9" {...pink} />
        <circle cx="26" cy="23" r="1.8" fill="#fff" />
        <circle cx="33" cy="23" r="1.8" fill="#fff" />
        <circle cx="40" cy="23" r="1.8" fill="#fff" />
      </>
    ),
    mascot: { pose: "pointing", x: 8, y: 34, h: 64 },
  },
  team: {
    art: (
      <>
        <Bg />
        <circle cx="62" cy="48" r="14" {...peach} />
        <path d="M38 92a24 24 0 0 1 48 0Z" {...pinkSoft} />
        <circle cx="100" cy="52" r="12" {...sun} />
        <path d="M80 92a20 20 0 0 1 40 0Z" {...mint} />
        <circle cx="122" cy="34" r="9" {...card} />
        <path d="M122 30v8M118 34h8" stroke="var(--illo-line)" strokeWidth="1.75" strokeLinecap="round" />
      </>
    ),
  },
  security: {
    art: (
      <>
        <Bg />
        <path d="M80 20l30 12v22c0 19-13 33-30 40-17-7-30-21-30-40V32Z" {...card} />
        <path d="M80 30l21 8.5v15.5c0 13.5-9 23.5-21 28.5-12-5-21-15-21-28.5V38.5Z" fill="var(--illo-pink-soft)" />
        <rect x="71" y="52" width="18" height="14" rx="3" {...pink} />
        <path d="M75 52v-4a5 5 0 0 1 10 0v4" fill="none" {...L} />
        <Spark x={124} y={30} />
        <Spark x={36} y={76} s={0.7} tone="var(--illo-sun)" />
      </>
    ),
  },
  openai: {
    art: (
      <>
        <Bg />
        <rect x="46" y="26" width="68" height="68" rx="16" {...card} />
        <g transform="translate(80 60)" fill="none" stroke="var(--illo-line)" strokeWidth="3" strokeLinecap="round">
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <path key={a} d="M0-17c7 0 11 5 11 10v12" transform={`rotate(${a})`} />
          ))}
        </g>
        <Spark x={124} y={30} s={0.8} />
      </>
    ),
  },
  anthropic: {
    art: (
      <>
        <Bg />
        <rect x="46" y="26" width="68" height="68" rx="16" fill="var(--illo-peach)" stroke="var(--illo-line)" strokeWidth="1.5" />
        <path d="M68 78l10-36h5l10 36M72 66h18" fill="none" stroke="var(--illo-line)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <Spark x={124} y={30} s={0.8} />
      </>
    ),
  },
};

export interface IllustrationProps {
  name: IllustrationName;
  /** Width in px; height follows the 4:3 artboard. Default 120. */
  size?: number;
  className?: string;
  style?: CSSProperties;
  /** Gentle float loop (empty states only). */
  float?: boolean;
}

/** One spot illustration on a 160 x 120 artboard. Decorative: pair it with text. */
export function Illustration({ name, size = 120, className, style, float = false }: IllustrationProps) {
  const scene = SCENES[name];
  const h = (size * 120) / 160;
  return (
    <span
      aria-hidden="true"
      className={["ami-illo relative inline-block shrink-0", float ? "ami-float" : "", className ?? ""].join(" ")}
      style={{ width: size, height: h, ...style }}
    >
      <svg viewBox="0 0 160 120" width={size} height={h} style={{ display: "block", overflow: "visible" }}>
        {scene.art}
      </svg>
      {scene.mascot && (
        <span
          className="absolute"
          style={{ left: `${(scene.mascot.x / 160) * 100}%`, top: `${(scene.mascot.y / 120) * 100}%` }}
        >
          <AmiMascot pose={scene.mascot.pose} height={(scene.mascot.h / 120) * h} flip={scene.mascot.flip} label="" />
        </span>
      )}
    </span>
  );
}

/** Small illustrated tile (40–56px) for list rows and option cards: the illustration's mini mark. */
export function IlloTile({ name, size = 44, className }: { name: IllustrationName; size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={["ami-illo relative inline-block shrink-0 overflow-hidden rounded-tile border border-border bg-surface-2", className ?? ""].join(" ")}
      style={{ width: size, height: size }}
    >
      <Illustration
        name={name}
        size={size * 1.3}
        style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -48%)" }}
      />
    </span>
  );
}
