/**
 * Hero banner illustrations (1440 x 300): a bold colour wash that darkens towards the left edge
 * (where the white title sits) with an ink drawing on the right.
 */

import { useId, type ReactNode } from "react";
import {
  ArtFrame,
  At,
  Board,
  Bubble,
  Burst,
  COLORS,
  Cable,
  CodeBlock,
  Drop,
  Fill,
  Heart,
  INK,
  Ink,
  LEDS,
  Label,
  OpenHand,
  PointingHand,
  PottedPlant,
  Sparkle,
  Stroke,
  circle,
  heartPath,
  poly,
  rr,
  spread,
} from "./sketch";

export const HERO_WIDTH = 1440;
export const HERO_HEIGHT = 300;

export type HeroArtId = "start-here" | "micro-chat" | "hardware" | "intro" | "soil" | "coding-lab";

/* ------------------------------------------------------------------ */
/* backdrop                                                            */
/* ------------------------------------------------------------------ */

/** Deterministic pseudo-random numbers so the confetti never jumps between renders. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type ConfettiShape = "plus" | "ring" | "dot" | "led" | "heart" | "square";

function Confetti({ seed, shapes, count = 34 }: { seed: number; shapes: readonly ConfettiShape[]; count?: number }) {
  const rand = seeded(seed);
  const items: ReactNode[] = [];
  for (let i = 0; i < count; i++) {
    const x = 470 + rand() * 970;
    const y = 10 + rand() * 280;
    const size = 8 + rand() * 12;
    const shape = shapes[Math.floor(rand() * shapes.length)];
    const rot = Math.round(rand() * 80 - 40);
    let d: string;
    switch (shape) {
      case "plus":
        d = `M${x - size} ${y}H${x + size}M${x} ${y - size}V${y + size}`;
        items.push(<Stroke key={i} d={d} sw={4} color="#fff" opacity={0.22} />);
        continue;
      case "ring":
        items.push(<Stroke key={i} d={circle(x, y, size)} sw={4} color="#fff" opacity={0.2} />);
        continue;
      case "dot":
        d = circle(x, y, size * 0.45);
        break;
      case "led":
        d = rr(x - size * 0.3, y - size * 0.6, size * 0.6, size * 1.2, size * 0.2);
        break;
      case "heart":
        d = heartPath(x, y, size * 1.6);
        break;
      default:
        d = rr(x - size * 0.6, y - size * 0.6, size * 1.2, size * 1.2, size * 0.25);
        break;
    }
    items.push(
      <g key={i} transform={`rotate(${rot} ${x.toFixed(1)} ${y.toFixed(1)})`}>
        <Fill d={d} fill="#fff" opacity={0.18} />
      </g>,
    );
  }
  return <g>{items}</g>;
}

function Backdrop({ name, stops, children }: { name: string; stops: readonly [number, string][]; children?: ReactNode }) {
  const id = `hero-${name}-` + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0.18">
          {stops.map(([offset, color]) => (
            <stop key={offset} offset={offset} stopColor={color} />
          ))}
        </linearGradient>
      </defs>
      <rect width={HERO_WIDTH} height={HERO_HEIGHT} fill={`url(#${id})`} />
      {children}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* compositions                                                        */
/* ------------------------------------------------------------------ */

function StartHere() {
  return (
    <>
      <Burst cx={1010} cy={150} r1={190} r2={232} angles={spread(150, 210, 4)} sw={9} />
      <Burst cx={1010} cy={150} r1={190} r2={232} angles={spread(-30, 30, 4)} sw={9} />
      <Heart cx={720} cy={150} w={120} dots sw={6} />
      <At x={866} y={48} r={-8}>
        <Board w={300} leds={LEDS.heart} accent={COLORS.pink} sw={6} />
      </At>
      <At x={1120} y={128} r={-30} s={1.7}>
        <PointingHand cuff={COLORS.yellow} sw={3.4} />
      </At>
      <Heart cx={1300} cy={70} w={62} fill={COLORS.pink} sw={5} />
      <Heart cx={1360} cy={210} w={42} sw={4.4} />
      <Sparkle cx={620} cy={56} r={22} sw={4} />
      <Sparkle cx={1230} cy={250} r={16} fill={COLORS.cyan} sw={3.6} />
    </>
  );
}

function MicroChatHero() {
  return (
    <>
      <At x={560} y={40} r={-8} s={1.25}>
        <CodeBlock w={250} text="radio send string" />
      </At>
      <At x={1010} y={10} r={-12} s={1.25}>
        <CodeBlock w={270} text="on button A pressed" color="#d400d4" />
      </At>
      <At x={880} y={200} r={8} s={1.25}>
        <CodeBlock w={240} text="radio set group 1" />
      </At>
      <At x={560} y={232} r={6} s={1.25}>
        <CodeBlock w={250} text="on radio received" />
      </At>
      <Cable d="M820 160C920 40 1060 290 1180 150" color={COLORS.gold} w={12} dash="30 20" />
      <At x={640} y={96} r={-12}>
        <Board w={190} leds={LEDS.happy} accent={COLORS.cyan} sw={5} />
      </At>
      <At x={1174} y={64} r={10}>
        <Board w={190} leds={LEDS.smallHeart} accent={COLORS.yellow} sw={5} />
      </At>
      <At x={830} y={24} s={1.6}>
        <Bubble w={84} h={40} tail="left" sw={2.6} />
      </At>
      <Label x={897} y={82} size={40}>
        Hi!
      </Label>
      <At x={1300} y={206} s={1.4}>
        <Bubble w={84} h={40} tail="none" sw={2.6} />
      </At>
      <Label x={1359} y={256} size={36}>
        Yo!
      </Label>
    </>
  );
}

function Hardware() {
  const traces = [
    "M480 40H620V90H700",
    "M520 260H660V200H760",
    "M560 150H640V120H720",
    "M1320 20V70H1400",
    "M1300 280V230H1420",
    "M760 30H820V60",
  ];
  return (
    <>
      {traces.map((d) => (
        <g key={d}>
          <Stroke d={d} sw={5} color={COLORS.cyan} opacity={0.5} />
        </g>
      ))}
      {[[700, 90], [760, 200], [720, 120], [1400, 70], [1420, 230], [820, 60]].map(([x, y]) => (
        <Ink key={`${x},${y}`} d={circle(x, y, 8)} fill={COLORS.cyan} sw={3} />
      ))}
      <At x={940} y={20} r={6}>
        <Board w={320} accent={COLORS.cyan} leds={LEDS.diamond} sw={6} />
      </At>
      <Cable d="M854 232L770 300" color={COLORS.charcoal} w={26} />
      <Ink d={circle(906, 168, 92)} fill={COLORS.sky} sw={7} shift={0} />
      <Ink d={rr(856, 120, 100, 96, 8)} fill={COLORS.charcoal} sw={5} shift={0} />
      <Stroke
        d={[0, 1, 2, 3, 4]
          .map((i) => `M${870 + i * 18} 120V106M${870 + i * 18} 216V230M856 ${134 + i * 17}H842M956 ${134 + i * 17}H970`)
          .join("")}
        sw={4}
      />
      <Ink d={rr(878, 142, 56, 52, 6)} fill={COLORS.steel} sw={3} shift={0} />
      <Stroke d={circle(906, 168, 92)} sw={10} />
      <Sparkle cx={1060} cy={262} r={18} fill={COLORS.yellow} sw={3.6} />
      <Sparkle cx={1350} cy={150} r={24} fill={COLORS.cyan} sw={4} />
    </>
  );
}

function Intro() {
  return (
    <>
      <At x={884} y={28} r={-4}>
        <Board w={320} leds={LEDS.happy} accent={COLORS.yellow} sw={6} />
      </At>
      <At x={862} y={106} r={30} s={1.6}>
        <OpenHand cuff={COLORS.cyan} sw={3.4} />
      </At>
      <At x={1222} y={88} r={-30} s={1.6} flip>
        <OpenHand cuff={COLORS.magenta} sw={3.4} />
      </At>
      <Label x={800} y={110} size={54} color="#fff">
        A
      </Label>
      <Label x={1300} y={86} size={54} color="#fff">
        B
      </Label>
      <Sparkle cx={700} cy={70} r={26} sw={4} />
      <Sparkle cx={760} cy={232} r={16} fill={COLORS.pink} sw={3.4} />
      <Sparkle cx={1370} cy={200} r={22} fill={COLORS.cyan} sw={4} />
      <Sparkle cx={1350} cy={40} r={14} fill={COLORS.lime} sw={3.2} />
    </>
  );
}

function Soil() {
  return (
    <>
      <Burst cx={1360} cy={64} r1={46} r2={66} angles={spread(0, 330, 12)} sw={6} />
      <Ink d={circle(1360, 64, 38)} fill={COLORS.yellow} sw={5} />
      <At x={690} y={44} r={-6}>
        <Board w={240} leds={LEDS.barGraph} led={COLORS.green} accent={COLORS.green} sw={5} />
      </At>
      <Cable d="M1080 86C1066 200 990 262 922 198" color={COLORS.red} w={7} />
      <Cable d="M1104 90C1096 320 790 312 732 216" color={COLORS.charcoal} w={7} />
      <At x={1140} y={150} s={2.3}>
        <PottedPlant leaves={5} fan={55} />
      </At>
      <Stroke d="M1080 90V200M1104 94V204" sw={12} color={COLORS.steel} />
      <Stroke d="M1066 90H1094M1090 94H1118" sw={6} />
      <At x={1010} y={40}>
        <Drop s={1.4} sw={3.4} />
      </At>
      <At x={1030} y={96}>
        <Drop s={1.1} sw={3.2} />
      </At>
      <At x={620} y={70}>
        <Drop s={1.2} sw={3.2} />
      </At>
    </>
  );
}

function CodingLab() {
  const flask = poly([
    [1120, 36],
    [1186, 36],
    [1186, 112],
    [1270, 270],
    [1036, 270],
    [1120, 112],
  ]);
  const liquid = poly([
    [1084, 180],
    [1222, 180],
    [1268, 266],
    [1038, 266],
  ]);
  return (
    <>
      <At x={560} y={52} r={-8} s={1.25}>
        <CodeBlock w={170} text="show icon" color="#1e90ff" />
      </At>
      <At x={620} y={214} r={6} s={1.25}>
        <CodeBlock w={190} text="pause (ms) 100" color="#1e90ff" />
      </At>
      <At x={1290} y={36} r={12} s={1.15}>
        <CodeBlock w={110} text="forever" color="#00aa00" />
      </At>
      <At x={808} y={70} r={8}>
        <Board w={220} leds={LEDS.plus} accent={COLORS.orange} sw={5} />
      </At>
      <Ink d={flask} sw={6} />
      <Fill d={liquid} fill={COLORS.lime} />
      <Stroke d={flask} sw={6} />
      <Ink d={rr(1108, 26, 90, 20, 6)} fill={COLORS.silver} sw={5} />
      {[[1120, 150, 12], [1160, 120, 9], [1150, 214, 10], [1200, 232, 8], [1100, 236, 7]].map(([x, y, r]) => (
        <Ink key={`${x},${y}`} d={circle(x, y, r)} fill={COLORS.red} sw={3} shift={0} />
      ))}
      <At x={1336} y={150} r={-14}>
        <Ink d={rr(0, 0, 36, 120, 18)} sw={5} />
        <Fill d={rr(4, 60, 28, 56, 14)} fill={COLORS.pink} />
        <Stroke d={rr(0, 0, 36, 120, 18)} sw={5} />
        <Ink d={rr(-6, -8, 48, 14, 4)} fill={COLORS.silver} sw={4} />
      </At>
      <Sparkle cx={1010} cy={40} r={22} sw={4} />
      <Sparkle cx={980} cy={260} r={14} fill={COLORS.cyan} sw={3.2} />
      <Fill d={circle(1400, 260, 6)} fill={INK} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* registry                                                            */
/* ------------------------------------------------------------------ */

interface HeroSpec {
  stops: readonly [number, string][];
  confetti: readonly ConfettiShape[];
  seed: number;
  draw: () => ReactNode;
}

const HEROES: Record<HeroArtId, HeroSpec> = {
  "start-here": {
    stops: [[0, "#14031f"], [0.32, "#6d0a52"], [0.62, "#d1007f"], [1, "#ff5a5f"]],
    confetti: ["heart", "plus", "dot"],
    seed: 11,
    draw: StartHere,
  },
  "micro-chat": {
    stops: [[0, "#0e1238"], [0.38, "#272c88"], [1, "#4d6cff"]],
    confetti: ["ring", "plus", "dot"],
    seed: 23,
    draw: MicroChatHero,
  },
  hardware: {
    stops: [[0, "#030507"], [0.42, "#0a3149"], [1, "#1fb5e8"]],
    confetti: ["square", "led", "dot"],
    seed: 37,
    draw: Hardware,
  },
  intro: {
    stops: [[0, "#03201b"], [0.42, "#0b6550"], [1, "#2fd3a0"]],
    confetti: ["plus", "led", "ring"],
    seed: 41,
    draw: Intro,
  },
  soil: {
    stops: [[0, "#1a0e06"], [0.42, "#5a3315"], [1, "#d9893a"]],
    confetti: ["dot", "ring", "plus"],
    seed: 53,
    draw: Soil,
  },
  "coding-lab": {
    stops: [[0, "#160b33"], [0.4, "#47228f"], [0.74, "#8c3fd0"], [1, "#ff7a3d"]],
    confetti: ["square", "plus", "dot"],
    seed: 67,
    draw: CodingLab,
  },
};

export interface HeroArtProps {
  id: HeroArtId;
  className?: string;
}

/** Full-bleed hero illustration; anchored to the right so the drawing stays visible on narrow screens. */
export function HeroArt({ id, className }: HeroArtProps) {
  const spec = HEROES[id];
  const Draw = spec.draw;
  return (
    <ArtFrame
      width={HERO_WIDTH}
      height={HERO_HEIGHT}
      wobble={4}
      frequency={0.018}
      seed={spec.seed}
      className={className}
      preserveAspectRatio="xMaxYMid slice"
      background={
        <Backdrop name={id} stops={spec.stops}>
          <Confetti seed={spec.seed} shapes={spec.confetti} />
        </Backdrop>
      }
    >
      <Draw />
    </ArtFrame>
  );
}
