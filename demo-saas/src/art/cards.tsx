/**
 * Card illustrations (282 x 143) for tutorials and examples, one per motif key.
 * Each one is an original ink-and-colour sketch built from the kit in ./sketch.
 */

import type { ReactNode } from "react";
import {
  At,
  Board,
  Bubble,
  Burst,
  COLORS,
  Cable,
  Die,
  Drop,
  Face,
  Fill,
  Flame,
  Ghost,
  Heart,
  INK,
  Ink,
  Kid,
  LEDS,
  Label,
  LedMatrix,
  Note,
  OpenHand,
  PAPER,
  PointingHand,
  PottedPlant,
  Sparkle,
  Stroke,
  Waves,
  arcPath,
  circle,
  curve,
  ellipse,
  poly,
  rr,
  spread,
  starPath,
} from "./sketch";

export const CARD_WIDTH = 282;
export const CARD_HEIGHT = 143;

/* ------------------------------------------------------------------ */
/* shared pieces                                                       */
/* ------------------------------------------------------------------ */

function Morse({ x, y, code }: { x: number; y: number; code: string }) {
  let cx = x;
  const marks: ReactNode[] = [];
  for (const [i, ch] of [...code].entries()) {
    if (ch === ".") {
      marks.push(<Fill key={i} d={circle(cx + 4, y, 4.2)} />);
      cx += 16;
    } else {
      marks.push(<Fill key={i} d={rr(cx, y - 3.6, 20, 7.2, 3.6)} />);
      cx += 28;
    }
  }
  return <g>{marks}</g>;
}

function Checker({ w, h, cols, rows }: { w: number; h: number; cols: number; rows: number }) {
  const cells: ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((r + c) % 2 === 0) cells.push(<Fill key={`${r}-${c}`} d={rr((c * w) / cols, (r * h) / rows, w / cols, h / rows)} />);
    }
  }
  return (
    <g>
      <Ink d={rr(0, 0, w, h, 2)} />
      {cells}
      <Stroke d={rr(0, 0, w, h, 2)} />
    </g>
  );
}

function Potato({ cx, cy, w, mood = "worried" }: { cx: number; cy: number; w: number; mood?: "worried" | "happy" }) {
  const k = w / 160;
  const pts: [number, number][] = [
    [-78, 2], [-52, -30], [0, -38], [58, -32], [84, -4], [68, 30], [8, 42], [-52, 36],
  ];
  const at = (x: number, y: number) => [cx + x * k, cy + y * k] as const;
  return (
    <g>
      <Ink d={curve(pts.map(([x, y]) => at(x, y)))} fill={COLORS.tan} shift={2 * k} />
      <Fill d={ellipse(...at(-46, 16), 5 * k, 3.4 * k)} fill={COLORS.brown} />
      <Fill d={ellipse(...at(54, 12), 5.6 * k, 3.4 * k)} fill={COLORS.brown} />
      <Fill d={ellipse(...at(28, 30), 3.4 * k, 2.4 * k)} fill={COLORS.brown} />
      <Fill d={ellipse(...at(-16, -6), 4.4 * k, 6.4 * k)} />
      <Fill d={ellipse(...at(18, -6), 4.4 * k, 6.4 * k)} />
      {mood === "worried" ? (
        <Stroke
          d={`M${at(-16, 16).join(" ")}Q${at(-8, 10).join(" ")} ${at(0, 16).join(" ")}Q${at(8, 22).join(" ")} ${at(16, 16).join(" ")}`}
          sw={3}
        />
      ) : (
        <Stroke d={`M${at(-14, 12).join(" ")}Q${at(0, 26).join(" ")} ${at(14, 12).join(" ")}`} sw={3} />
      )}
    </g>
  );
}

function Firefly({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <At x={x} y={y} s={s}>
      <Fill d={circle(0, 9, 17)} fill={COLORS.yellow} opacity={0.38} />
      <Ink d={ellipse(-9, -5, 9, 6)} fill={COLORS.sky} sw={2} shift={0} />
      <Ink d={ellipse(9, -5, 9, 6)} fill={COLORS.sky} sw={2} shift={0} />
      <Ink d={ellipse(0, 0, 6, 9)} fill={COLORS.charcoal} sw={2.4} shift={0} />
      <Ink d={circle(0, 10, 6)} fill={COLORS.yellow} sw={2.4} shift={0} />
      <Stroke d="M-2 -8L-6 -15M2 -8L6 -15" sw={2} />
    </At>
  );
}

function Snowflake({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const parts: string[] = [];
  for (let k = 0; k < 6; k++) {
    const a = (k * 60 * Math.PI) / 180;
    const ex = cx + Math.cos(a) * r;
    const ey = cy + Math.sin(a) * r;
    parts.push(`M${cx} ${cy}L${ex.toFixed(1)} ${ey.toFixed(1)}`);
    const bx = cx + Math.cos(a) * r * 0.62;
    const by = cy + Math.sin(a) * r * 0.62;
    for (const side of [-1, 1]) {
      const b = a + side * 0.75;
      parts.push(`M${bx.toFixed(1)} ${by.toFixed(1)}L${(bx + Math.cos(b) * r * 0.3).toFixed(1)} ${(by + Math.sin(b) * r * 0.3).toFixed(1)}`);
    }
  }
  const d = parts.join("");
  return (
    <g>
      <Stroke d={d} sw={7} />
      <Stroke d={d} sw={3.4} color={COLORS.cyan} />
    </g>
  );
}

function Banana() {
  return (
    <g>
      <Ink d="M0 0C18 26 66 34 98 12C94 26 78 42 48 42C20 42 4 24 0 0Z" fill={COLORS.yellow} />
      <Ink d={rr(94, 4, 12, 9, 2)} fill={COLORS.brown} shift={0} />
      <Stroke d="M14 16C30 30 60 32 82 22" sw={2} />
    </g>
  );
}

function Ballot({ mark }: { mark: "yes" | "no" }) {
  return (
    <g>
      <Ink d={rr(0, 0, 46, 56, 4)} />
      {mark === "yes" ? (
        <Stroke d="M10 28L20 40L36 16" color={COLORS.green} sw={5.5} />
      ) : (
        <Stroke d="M12 16L34 40M34 16L12 40" color={COLORS.red} sw={5.5} />
      )}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* tutorials                                                           */
/* ------------------------------------------------------------------ */

function FlashingHeart() {
  return (
    <>
      <Burst cx={141} cy={70} r1={66} r2={86} angles={[158, 182, 206]} sw={3.6} />
      <Burst cx={141} cy={70} r1={66} r2={86} angles={[-26, -2, 22]} sw={3.6} />
      <Heart cx={141} cy={76} w={124} dots />
      <Sparkle cx={34} cy={30} r={9} fill={COLORS.pink} />
      <Sparkle cx={250} cy={118} r={8} fill={COLORS.yellow} />
    </>
  );
}

function NameTag() {
  return (
    <>
      <Cable d="M94 -6L124 26" color={COLORS.magenta} w={6} />
      <Cable d="M188 -6L158 26" color={COLORS.magenta} w={6} />
      <At x={74} y={24} r={-4}>
        <Board w={134} leds={LEDS.letterH} accent={COLORS.yellow} />
      </At>
      <Ink d={rr(128, 14, 26, 14, 4)} fill={COLORS.grey} sw={2.6} />
      <Label x={246} y={78} size={24} color={COLORS.red} rot={-6}>
        ELLO
      </Label>
      <Label x={40} y={84} size={22} color={COLORS.red} rot={6}>
        HI!
      </Label>
    </>
  );
}

function SmileyButtons() {
  return (
    <>
      <Burst cx={64} cy={70} r1={42} r2={55} angles={spread(0, 330, 12)} sw={3} />
      <At x={64} y={70}>
        <Face r={34} mood="happy" />
      </At>
      <At x={134} y={22} r={3}>
        <Board w={124} leds={LEDS.happy} accent={COLORS.yellow} />
      </At>
      <At x={243} y={73} r={-38} s={0.78}>
        <PointingHand cuff={COLORS.yellow} />
      </At>
    </>
  );
}

function Dice() {
  return (
    <>
      <Stroke d="M56 104L52 128H38M100 104L104 128H118" sw={3} />
      <Stroke d="M32 62C20 66 14 76 12 86" sw={3} />
      <Ink d={circle(12, 90, 6)} sw={2.6} />
      <Stroke d="M126 60C138 54 148 48 154 40" sw={3} />
      <Ink d={circle(157, 37, 6)} sw={2.6} />
      <At x={30} y={30}>
        <Board w={98} leds={LEDS.happy} accent={COLORS.cyan} />
      </At>
      <Stroke d="M166 30C190 14 216 22 228 48" sw={3} dash="5 8" />
      <At x={208} y={64} r={16}>
        <Die s={42} face={5} pip={COLORS.red} />
      </At>
    </>
  );
}

function LoveMeter() {
  return (
    <>
      <Heart cx={38} cy={38} w={32} fill={COLORS.pink} />
      <Heart cx={246} cy={32} w={24} />
      <Heart cx={254} cy={78} w={15} fill={COLORS.pink} sw={2.4} />
      <At x={72} y={4}>
        <Board w={138} leds={LEDS.meter} accent={COLORS.pink} />
      </At>
      <At x={86} y={104} r={8} s={0.72}>
        <PointingHand cuff={COLORS.magenta} />
      </At>
      <At x={196} y={104} r={-8} s={0.72} flip>
        <PointingHand cuff={COLORS.cyan} />
      </At>
    </>
  );
}

function MicroChat() {
  return (
    <>
      <At x={16} y={60} r={-10}>
        <Board w={86} leds={LEDS.happy} accent={COLORS.magenta} />
      </At>
      <At x={186} y={44} r={10}>
        <Board w={86} leds={LEDS.smallHeart} accent={COLORS.cyan} />
      </At>
      <Waves cx={141} cy={88} r={7} gap={9} dir={0} open={80} />
      <Waves cx={141} cy={88} r={7} gap={9} dir={180} open={80} />
      <At x={18} y={8}>
        <Bubble w={78} h={34} tail="right" />
      </At>
      <Label x={57} y={33} size={20}>
        Yo!
      </Label>
      <At x={188} y={4}>
        <Bubble w={76} h={32} tail="left" />
      </At>
      <Label x={226} y={28} size={20}>
        Hi!
      </Label>
    </>
  );
}

function PetHamster() {
  return (
    <>
      <Ink d={circle(92, 28, 16)} fill={COLORS.pink} />
      <Ink d={circle(190, 28, 16)} fill={COLORS.pink} />
      <At x={76} y={20}>
        <Board w={130} leds={LEDS.hamster} led={COLORS.green} accent={COLORS.green} />
      </At>
      <Stroke d="M72 74L48 66M72 82L46 86M210 74L234 66M210 82L236 86" sw={2.6} />
      <At x={30} y={74} r={26} s={0.74}>
        <OpenHand cuff={COLORS.green} />
      </At>
      <At x={252} y={74} r={-26} s={0.74} flip>
        <OpenHand cuff={COLORS.yellow} />
      </At>
      <Heart cx={34} cy={24} w={26} fill={COLORS.green} />
    </>
  );
}

function Countdown() {
  return (
    <>
      <Stroke d="M8 40H22M4 56H20M8 72H22" sw={3} />
      <At x={28} y={20}>
        <Board w={136} leds={LEDS.digit3} led={COLORS.cyan} accent={COLORS.cyan} />
      </At>
      <Stroke d="M212 8L246 140" sw={4.4} />
      <At x={213} y={12} r={-10}>
        <Checker w={60} h={40} cols={4} rows={3} />
      </At>
    </>
  );
}

function MorseChat() {
  return (
    <>
      <At x={46} y={106}>
        <Kid r={30} hair={COLORS.green} />
      </At>
      <At x={238} y={106}>
        <Kid r={30} hair={COLORS.cyan} />
      </At>
      <At x={98} y={52}>
        <Board w={86} leds={LEDS.dash} led={COLORS.magenta} accent={COLORS.magenta} />
      </At>
      <At x={8} y={8}>
        <Bubble w={96} h={34} tail="right" />
      </At>
      <Morse x={24} y={25} code=".-." />
      <At x={178} y={6}>
        <Bubble w={96} h={34} tail="left" />
      </At>
      <Morse x={186} y={23} code="-.-" />
    </>
  );
}

function ClapLights() {
  return (
    <>
      <Burst cx={72} cy={26} r1={20} r2={32} angles={[-160, -125, -90, -55, -20]} sw={3} color={COLORS.magenta} />
      <At x={62} y={42} r={20} s={0.76}>
        <OpenHand cuff={COLORS.cyan} />
      </At>
      <At x={82} y={42} r={-20} s={0.76} flip>
        <OpenHand cuff={COLORS.magenta} />
      </At>
      <At x={122} y={64}>
        <Board w={68} leds={LEDS.full} led={COLORS.yellow} accent={COLORS.magenta} />
      </At>
      <Burst cx={228} cy={50} r1={36} r2={48} angles={spread(-165, -15, 6)} sw={3} color={COLORS.magenta} />
      <Ink d={circle(228, 50, 30)} fill={COLORS.yellow} />
      <Stroke d="M221 58L228 66L235 58M228 66V78" sw={2.4} />
      <Ink d={rr(214, 76, 28, 22, 4)} fill={COLORS.grey} />
      <Stroke d="M214 84H242M214 91H242" sw={2.4} />
    </>
  );
}

function BlowAway() {
  return (
    <>
      <Stroke d="M8 46C34 36 58 50 84 44C98 40 102 28 92 24C84 22 80 32 88 34" sw={3.4} color={COLORS.cyan} />
      <Stroke d="M14 76C42 68 70 80 104 74" sw={3} />
      <Stroke d="M6 106C34 98 56 110 82 104C96 100 100 90 92 86C86 84 82 92 88 94" sw={3.4} color={COLORS.cyan} />
      <At x={116} y={24}>
        <Board w={132} leds={LEDS.ghost} led={COLORS.cyan} accent={COLORS.cyan} />
      </At>
      <At x={244} y={4} r={18} s={0.9}>
        <Ghost />
      </At>
    </>
  );
}

function CatNapping() {
  return (
    <>
      <At x={22} y={34}>
        <Board w={122} leds={LEDS.asleep} accent={COLORS.purple} />
      </At>
      <Cable d="M258 112C278 100 274 78 256 80" color={COLORS.orange} w={8} />
      <Ink d={ellipse(214, 108, 52, 26)} fill={COLORS.orange} />
      <Ink d={poly([[166, 86], [170, 60], [186, 74]])} fill={COLORS.orange} />
      <Ink d={poly([[192, 74], [206, 60], [208, 86]])} fill={COLORS.orange} />
      <Ink d={ellipse(187, 92, 24, 20)} fill={COLORS.orange} />
      <Stroke d="M174 92Q178 97 182 92M192 92Q196 97 200 92M184 102Q187 105 190 102" sw={2.4} />
      <Stroke d="M162 96L146 92M162 102L146 104" sw={2} />
      <Label x={214} y={52} size={24} rot={-10}>
        Z
      </Label>
      <Label x={234} y={36} size={18} rot={-10}>
        z
      </Label>
      <Label x={250} y={22} size={13} rot={-10}>
        z
      </Label>
    </>
  );
}

function IntroMicrobit() {
  return (
    <>
      <Sparkle cx={36} cy={34} r={14} />
      <Sparkle cx={250} cy={30} r={11} fill={COLORS.cyan} />
      <Sparkle cx={252} cy={112} r={9} fill={COLORS.pink} />
      <Sparkle cx={30} cy={112} r={8} fill={COLORS.green} />
      <At x={66} y={12}>
        <Board w={150} leds={LEDS.happy} accent={COLORS.yellow} />
      </At>
      <Label x={58} y={56} size={20} color={COLORS.violet}>
        A
      </Label>
      <Label x={226} y={56} size={20} color={COLORS.violet}>
        B
      </Label>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* games                                                               */
/* ------------------------------------------------------------------ */

function RockPaperScissors() {
  return (
    <>
      <Ink d={curve([[20, 104], [30, 72], [58, 60], [88, 70], [98, 100], [80, 122], [44, 124]])} fill={COLORS.grey} />
      <Stroke d="M46 78L58 92L54 104M74 96L86 104" sw={2.4} />
      <At x={110} y={24} r={-6}>
        <Ink d={poly([[0, 0], [50, 0], [64, 14], [64, 86], [0, 86]])} fill={COLORS.sky} />
        <Stroke d="M50 0V14H64M10 32H52M10 46H52M10 60H38" sw={2.4} />
      </At>
      <Ink d={poly([[218, 94], [254, 18], [262, 22], [228, 98]])} fill={COLORS.silver} />
      <Ink d={poly([[240, 94], [204, 18], [196, 22], [230, 98]])} fill={COLORS.silver} />
      <Fill d={circle(229, 62, 3.4)} />
      <Ink d={circle(214, 108, 14)} fill={COLORS.red} />
      <Ink d={circle(214, 108, 6)} />
      <Ink d={circle(246, 106, 14)} fill={COLORS.red} />
      <Ink d={circle(246, 106, 6)} />
    </>
  );
}

function CoinFlipper() {
  return (
    <>
      <Stroke d={arcPath(141, 70, 64, 200, 250)} sw={3.4} dash="2 9" />
      <Stroke d={arcPath(141, 70, 64, 20, 70)} sw={3.4} dash="2 9" />
      <Ink d={ellipse(148, 74, 46, 40)} fill="#c98d0c" />
      <Ink d={ellipse(141, 70, 46, 40)} fill={COLORS.gold} />
      <Stroke d={ellipse(141, 70, 34, 29)} sw={2.4} />
      <Ink d={starPath(141, 70, 18, 8)} fill={COLORS.yellow} sw={2.6} />
      <At x={18} y={78} r={-10}>
        <Board w={70} leds={LEDS.diamond} accent={COLORS.gold} />
      </At>
      <Sparkle cx={228} cy={26} r={10} />
      <Sparkle cx={240} cy={112} r={8} fill={COLORS.gold} />
    </>
  );
}

function HotPotato() {
  return (
    <>
      <At x={106} y={6}>
        <Flame />
      </At>
      <At x={144} y={0} s={1.15}>
        <Flame />
      </At>
      <At x={182} y={10}>
        <Flame />
      </At>
      <Potato cx={146} cy={86} w={170} />
      <At x={232} y={40} r={20}>
        <Drop s={0.8} />
      </At>
      <At x={54} y={52} r={-20}>
        <Drop s={0.7} />
      </At>
    </>
  );
}

function ReactionTime() {
  return (
    <>
      <Ink d={poly([[54, 8], [24, 70], [48, 70], [32, 130], [88, 54], [62, 54], [82, 8]])} fill={COLORS.yellow} />
      <At x={96} y={20}>
        <Board w={122} leds={LEDS.target} accent={COLORS.yellow} />
      </At>
      <At x={110} y={64} r={20} s={0.7}>
        <PointingHand cuff={COLORS.magenta} />
      </At>
      <At x={204} y={64} r={-20} s={0.7} flip>
        <PointingHand cuff={COLORS.cyan} />
      </At>
      <Label x={252} y={44} size={34} color={COLORS.red}>
        !
      </Label>
    </>
  );
}

function TugOfLed() {
  return (
    <>
      <Fill d={circle(141, 80, 32)} fill={COLORS.red} opacity={0.2} />
      <Cable d="M8 88C60 76 100 92 141 82C182 72 222 90 274 78" color={COLORS.tan} w={10} dash="7 4" />
      <Ink d={rr(131, 62, 20, 36, 7)} fill={COLORS.red} />
      <Ink d={rr(24, 70, 34, 34, 12)} />
      <Stroke d="M32 74V88M41 72V88M50 74V88" sw={2.2} />
      <Ink d={rr(224, 60, 34, 34, 12)} />
      <Stroke d="M232 64V78M241 62V78M250 64V78" sw={2.2} />
      <Label x={42} y={44} size={28} color={COLORS.magenta}>
        A
      </Label>
      <Label x={240} y={40} size={28} color={COLORS.cyan}>
        B
      </Label>
      <Stroke d="M96 40H66M74 32L66 40L74 48M186 40H216M208 32L216 40L208 48" sw={3} />
    </>
  );
}

function MagicButtonTrick() {
  return (
    <>
      <Cable d="M34 24V62C34 94 84 94 84 62V24" color={COLORS.red} w={16} />
      <Ink d={rr(23, 12, 22, 14, 2)} fill={COLORS.silver} sw={2.6} />
      <Ink d={rr(73, 12, 22, 14, 2)} fill={COLORS.silver} sw={2.6} />
      <At x={130} y={8} r={-8}>
        <Board w={56} leds={LEDS.yes} led={COLORS.green} accent={COLORS.green} />
      </At>
      <Ink d={ellipse(156, 102, 58, 12)} fill={COLORS.charcoal} />
      <Ink d={rr(120, 34, 72, 68, 6)} fill={COLORS.charcoal} />
      <Ink d={rr(120, 76, 72, 13)} fill={COLORS.red} shift={0} />
      <Cable d="M200 126L246 60" color={INK} w={6} />
      <Cable d="M241 67L246 60" color={PAPER} w={6} />
      <Sparkle cx={254} cy={44} r={14} />
      <Sparkle cx={226} cy={28} r={8} fill={COLORS.cyan} />
      <Sparkle cx={262} cy={86} r={7} fill={COLORS.pink} />
    </>
  );
}

function SnapTheDot() {
  return (
    <>
      <At x={66} y={10}>
        <Board w={150} leds={LEDS.dot} accent={COLORS.green} />
      </At>
      <Stroke d={circle(141, 63, 17)} sw={2.6} color={COLORS.red} dash="5 5" />
      <Stroke d="M104 22H90M95 17L90 22L95 27M178 22H192M187 17L192 22L187 27" sw={2.6} />
      <At x={83} y={64} r={18} s={0.74}>
        <PointingHand cuff={COLORS.green} />
      </At>
    </>
  );
}

function KarelTheLed() {
  return (
    <>
      <At x={66} y={12}>
        <LedMatrix cell={24} leds={"###....#....###....#....#"} />
      </At>
      <Stroke d="M230 30V18" sw={3} />
      <Ink d={circle(230, 14, 5)} fill={COLORS.red} sw={2.4} />
      <Ink d={rr(208, 30, 44, 34, 8)} fill={COLORS.cyan} />
      <Fill d={circle(222, 45, 4)} />
      <Fill d={circle(238, 45, 4)} />
      <Stroke d="M222 55H238" sw={2.6} />
      <Stroke d="M204 82L188 98M256 82L272 98M218 114V132M242 114V132" sw={3} />
      <Ink d={rr(202, 68, 56, 46, 8)} fill={COLORS.yellow} />
      <Ink d={circle(222, 90, 5)} fill={COLORS.red} sw={2.2} />
      <Ink d={circle(238, 90, 5)} fill={COLORS.green} sw={2.2} />
      <Stroke d={arcPath(40, 70, 18, -80, 190)} sw={3} />
      <Stroke d="M28 82L22 88L32 90" sw={3} />
    </>
  );
}

function CrashyBird() {
  return (
    <>
      <Ink d={rr(152, -10, 34, 46)} fill={COLORS.green} />
      <Ink d={rr(146, 30, 46, 14, 3)} fill={COLORS.green} />
      <Ink d={rr(152, 98, 34, 60)} fill={COLORS.green} />
      <Ink d={rr(146, 92, 46, 14, 3)} fill={COLORS.green} />
      <Ink d={rr(238, -10, 34, 68)} fill={COLORS.green} />
      <Ink d={rr(232, 54, 46, 14, 3)} fill={COLORS.green} />
      <Ink d={rr(238, 124, 34, 40)} fill={COLORS.green} />
      <Ink d={rr(232, 118, 46, 14, 3)} fill={COLORS.green} />
      <Stroke d="M14 62H42M8 74H38M16 86H44" sw={3} />
      <Ink d={poly([[102, 64], [122, 70], [102, 78]])} fill={COLORS.orange} />
      <Ink d={circle(82, 72, 24)} fill={COLORS.yellow} />
      <Ink d={ellipse(70, 80, 13, 8)} fill={COLORS.orange} />
      <Ink d={circle(92, 63, 7)} sw={2.4} />
      <Fill d={circle(94, 63, 3)} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* radio games                                                         */
/* ------------------------------------------------------------------ */

function MultiDice() {
  return (
    <>
      <At x={18} y={46} r={-8}>
        <Board w={92} leds={LEDS.die5} accent={COLORS.cyan} />
      </At>
      <At x={178} y={34} r={8}>
        <Board w={92} leds={LEDS.die3} accent={COLORS.magenta} />
      </At>
      <Waves cx={141} cy={96} r={7} dir={0} open={80} />
      <Waves cx={141} cy={96} r={7} dir={180} open={80} />
      <At x={124} y={16} r={-12}>
        <Die s={30} face={6} pip={COLORS.magenta} sw={2.6} />
      </At>
    </>
  );
}

function MoodRadio() {
  return (
    <>
      <At x={58} y={76}>
        <Face r={36} mood="happy" />
      </At>
      <At x={224} y={76}>
        <Face r={36} mood="sad" fill={COLORS.cyan} />
      </At>
      <Waves cx={141} cy={76} r={7} dir={0} open={80} />
      <Waves cx={141} cy={76} r={7} dir={180} open={80} />
      <At x={141} y={24}>
        <Face r={16} mood="meh" fill={COLORS.pink} sw={2.4} />
      </At>
      <Heart cx={141} cy={124} w={22} sw={2.4} />
    </>
  );
}

function TelePotato() {
  return (
    <>
      <At x={8} y={60} r={-12}>
        <Board w={62} leds={LEDS.chessboard} accent={COLORS.orange} />
      </At>
      <At x={214} y={46} r={12}>
        <Board w={62} leds={LEDS.chessboard} accent={COLORS.cyan} />
      </At>
      <Waves cx={92} cy={76} r={6} count={2} gap={8} dir={180} open={70} />
      <Waves cx={190} cy={76} r={6} count={2} gap={8} dir={0} open={70} />
      <At x={142} y={14} s={0.75}>
        <Flame />
      </At>
      <Potato cx={141} cy={80} w={104} />
    </>
  );
}

function Fireflies() {
  return (
    <>
      <Stroke d="M20 120C50 60 90 130 120 80C140 50 170 60 186 90" sw={2.4} dash="2 7" />
      <Stroke d="M150 30C190 10 230 40 262 20" sw={2.4} dash="2 7" />
      <Stroke d="M0 142L8 122M14 142L18 118M26 142L34 124M232 142L238 120M246 142L250 116M258 142L266 124M270 142L276 122" sw={3} color={COLORS.green} />
      <At x={94} y={74}>
        <Board w={64} leds={LEDS.sun} led={COLORS.yellow} accent={COLORS.green} />
      </At>
      <Firefly x={36} y={38} />
      <Firefly x={190} y={92} s={0.8} />
      <Firefly x={214} y={36} s={1.1} />
      <Firefly x={258} y={92} s={0.7} />
    </>
  );
}

function HotOrCold() {
  return (
    <>
      <Snowflake cx={58} cy={70} r={34} />
      <Ink d={rr(128, 12, 26, 96, 13)} />
      <Ink d={circle(141, 112, 18)} fill={COLORS.red} />
      <Ink d={rr(135, 50, 12, 62, 6)} fill={COLORS.red} knock={false} shift={0} />
      <Stroke d="M158 30H166M158 46H166M158 62H166M158 78H166" sw={2.4} />
      <At x={226} y={30} s={1.5}>
        <Flame />
      </At>
    </>
  );
}

function VotingMachine() {
  return (
    <>
      <At x={28} y={28} r={-14}>
        <Ballot mark="no" />
      </At>
      <At x={210} y={24} r={12}>
        <Ballot mark="yes" />
      </At>
      <At x={118} y={10} r={-4}>
        <Ballot mark="yes" />
      </At>
      <Ink d={rr(76, 58, 130, 82, 6)} fill={COLORS.blue} />
      <Ink d={rr(104, 64, 74, 8, 4)} fill={INK} shift={0} />
      <At x={110} y={84}>
        <Board w={62} leds={LEDS.yes} led={COLORS.green} accent={COLORS.green} />
      </At>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* fashion                                                             */
/* ------------------------------------------------------------------ */

function DuctTapeWallet() {
  return (
    <>
      <At x={152} y={2} r={10}>
        <Board w={80} leds={LEDS.dollar} led={COLORS.green} accent={COLORS.green} />
      </At>
      <Ink d={rr(50, 40, 180, 98, 10)} fill={COLORS.silver} />
      <Stroke d="M54 84H226M54 104H226M54 124H226" sw={1.8} color={COLORS.steel} />
      <Ink d={rr(50, 40, 180, 34, 10)} fill="#c3cbd5" />
      <Stroke d="M54 56H226" sw={1.8} color={COLORS.steel} />
      <Ink d={rr(126, 60, 28, 18, 6)} fill={COLORS.magenta} />
      <Ink d={circle(28, 108, 16)} fill={COLORS.gold} />
      <Label x={28} y={115} size={18}>
        $
      </Label>
      <Ink d={circle(256, 116, 14)} fill={COLORS.gold} />
      <Label x={256} y={122} size={16}>
        $
      </Label>
    </>
  );
}

function Watch() {
  return (
    <>
      <Stroke d="M0 36C80 42 200 72 282 74" sw={3} />
      <Stroke d="M0 110C90 114 200 134 282 138" sw={3} />
      <Ink d={poly([[110, 4], [166, 12], [156, 142], [100, 138]])} fill={COLORS.magenta} />
      <Fill d={circle(130, 126, 3.4)} />
      <Fill d={circle(129, 136, 3.4)} />
      <At x={88} y={30} r={4}>
        <Board w={92} leds={LEDS.clock} accent={COLORS.magenta} />
      </At>
      <Sparkle cx={228} cy={30} r={10} />
      <Sparkle cx={40} cy={74} r={8} fill={COLORS.cyan} />
    </>
  );
}

function StepCounter() {
  const prints: [number, number, number][] = [
    [184, 118, -24],
    [208, 96, -16],
    [222, 70, -24],
    [246, 50, -16],
    [258, 24, -24],
  ];
  return (
    <>
      {prints.map(([x, y, r]) => (
        <At key={`${x},${y}`} x={x} y={y} r={r}>
          <Ink d={ellipse(0, 0, 7, 11)} fill={COLORS.grey} sw={2.2} shift={0} />
          <Ink d={ellipse(0, 15, 5, 5)} fill={COLORS.grey} sw={2.2} shift={0} />
        </At>
      ))}
      <Ink d={curve([[18, 112], [22, 82], [46, 76], [72, 88], [112, 90], [150, 102], [160, 118], [150, 128], [22, 128]])} fill={COLORS.cyan} />
      <Ink d={rr(14, 120, 152, 13, 6)} />
      <Stroke d="M60 86L68 78M74 90L82 82M88 92L96 84" sw={2.6} />
      <At x={56} y={20} r={-8}>
        <Board w={72} leds={LEDS.digit3} accent={COLORS.cyan} />
      </At>
    </>
  );
}

function NameBadge() {
  return (
    <>
      <Cable d="M100 -6L134 20" color={COLORS.blue} w={7} />
      <Cable d="M182 -6L148 20" color={COLORS.blue} w={7} />
      <Ink d={rr(80, 26, 122, 116, 10)} fill="#eaf4ff" />
      <Ink d={rr(134, 14, 14, 18, 3)} fill={COLORS.silver} />
      <Ink d={rr(88, 36, 106, 22, 5)} fill={COLORS.red} shift={0} />
      <Label x={141} y={53} size={14} color="#fff">
        HELLO
      </Label>
      <At x={102} y={64}>
        <Board w={78} leds={LEDS.smallHeart} accent={COLORS.blue} />
      </At>
      <Sparkle cx={42} cy={46} r={12} fill={COLORS.pink} />
      <Sparkle cx={240} cy={92} r={10} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* music                                                               */
/* ------------------------------------------------------------------ */

function HackYourHeadphones() {
  return (
    <>
      <Cable d="M74 92C70 30 100 12 141 12C182 12 212 30 208 92" color={COLORS.charcoal} w={8} />
      <Ink d={rr(56, 76, 34, 52, 12)} fill={COLORS.magenta} />
      <Ink d={rr(192, 76, 34, 52, 12)} fill={COLORS.magenta} />
      <At x={110} y={70}>
        <Board w={62} leds={LEDS.music} accent={COLORS.magenta} />
      </At>
      <Cable d="M88 116C100 122 106 120 116 116" color={COLORS.red} w={3} />
      <Cable d="M194 116C182 122 176 120 166 116" color={COLORS.charcoal} w={3} />
      <At x={34} y={50}>
        <Note fill={COLORS.cyan} />
      </At>
      <At x={238} y={50}>
        <Note double fill={COLORS.yellow} />
      </At>
    </>
  );
}

function BananaKeyboard() {
  return (
    <>
      <Cable d="M58 48C64 80 100 100 112 132" color={COLORS.red} w={3} />
      <Cable d="M140 40C140 70 141 100 141 132" color={COLORS.green} w={3} />
      <Cable d="M224 56C214 90 184 104 170 132" color={COLORS.blue} w={3} />
      <At x={10} y={14} r={-6} s={0.86}>
        <Banana />
      </At>
      <At x={96} y={4} r={4} s={0.86}>
        <Banana />
      </At>
      <At x={178} y={16} r={10} s={0.86}>
        <Banana />
      </At>
      <At x={104} y={88}>
        <Board w={74} leds={LEDS.music} accent={COLORS.yellow} />
      </At>
      <At x={30} y={122}>
        <Note fill={COLORS.pink} />
      </At>
      <At x={234} y={124}>
        <Note double fill={COLORS.cyan} />
      </At>
    </>
  );
}

function Guitar() {
  return (
    <>
      <At x={128} y={64} r={-22}>
        <Ink d={rr(0, -8, 140, 16, 3)} fill={COLORS.brown} />
        <Stroke d="M30 -8V8M56 -8V8M80 -8V8M102 -8V8" sw={2} />
        <Ink d={rr(132, -14, 28, 28, 5)} fill={COLORS.charcoal} />
      </At>
      <Ink d={curve([[20, 72], [34, 38], [72, 32], [100, 48], [134, 42], [160, 64], [150, 106], [112, 114], [82, 106], [50, 126], [22, 110]])} fill={COLORS.tan} />
      <Ink d={circle(110, 76, 14)} fill={COLORS.charcoal} shift={0} />
      <Ink d={rr(58, 72, 10, 24, 2)} fill={COLORS.charcoal} shift={0} />
      <Stroke d="M64 78L252 2M64 84L254 8M64 90L256 14" sw={1.4} />
      <At x={22} y={62} r={-8}>
        <Board w={52} leds={LEDS.music} accent={COLORS.orange} />
      </At>
      <At x={200} y={112}>
        <Note fill={COLORS.cyan} />
      </At>
      <At x={238} y={100}>
        <Note double fill={COLORS.pink} />
      </At>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* toys                                                                */
/* ------------------------------------------------------------------ */

function Inchworm() {
  return (
    <>
      <Stroke d="M0 134H282" sw={3} />
      <Cable d="M40 126C40 40 170 20 196 88C204 110 214 122 230 124" color={COLORS.green} w={22} dash="13 4" />
      <Ink d={circle(242, 116, 17)} fill={COLORS.lime} />
      <Fill d={circle(247, 110, 3.4)} />
      <Stroke d="M250 120Q246 124 242 122" sw={2.4} />
      <Stroke d="M236 100L230 86M248 100L254 86" sw={2.6} />
      <Ink d={circle(230, 84, 4)} fill={COLORS.pink} sw={2.2} shift={0} />
      <Ink d={circle(255, 84, 4)} fill={COLORS.pink} sw={2.2} shift={0} />
      <At x={84} y={12} r={8}>
        <Board w={66} leds={LEDS.happy} accent={COLORS.green} />
      </At>
    </>
  );
}

function MilkCartonRobot() {
  return (
    <>
      <Stroke d="M92 94L62 82L54 62M190 94L220 82L228 62" sw={4} />
      <Stroke d="M46 58L54 62L60 54M236 58L228 62L222 54" sw={3} />
      <Ink d={rr(134, 4, 14, 14, 2)} fill={COLORS.sky} />
      <Ink d={poly([[92, 44], [141, 14], [190, 44]])} fill={COLORS.sky} />
      <Ink d={rr(92, 44, 98, 96, 3)} />
      <Ink d={rr(92, 104, 98, 18)} fill={COLORS.blue} knock={false} shift={0} />
      <At x={106} y={52}>
        <Board w={70} leds={LEDS.happy} accent={COLORS.cyan} />
      </At>
      <Sparkle cx={36} cy={26} r={10} />
      <Sparkle cx={250} cy={30} r={8} fill={COLORS.pink} />
    </>
  );
}

function RobotUnicorn() {
  return (
    <>
      <Cable d="M98 42C72 52 66 82 76 112" color={COLORS.red} w={7} />
      <Cable d="M110 38C86 54 82 86 92 118" color={COLORS.yellow} w={7} />
      <Cable d="M122 36C102 56 100 88 110 122" color={COLORS.cyan} w={7} />
      <Ink d={poly([[136, 38], [142, 14], [156, 36]])} fill={COLORS.pink} />
      <Ink d={curve([[100, 62], [124, 34], [166, 32], [196, 52], [228, 80], [232, 104], [208, 118], [172, 110], [142, 120], [110, 110]])} />
      <Ink d={poly([[158, 36], [180, 0], [176, 40]])} fill={COLORS.yellow} />
      <Stroke d="M163 28L176 22M166 18L178 12" sw={2} />
      <Fill d={ellipse(172, 62, 4, 6)} />
      <Fill d={ellipse(220, 98, 2.6, 3.6)} />
      <At x={130} y={70} r={-6}>
        <Board w={48} leds={LEDS.heart} accent={COLORS.pink} sw={1.8} />
      </At>
      <Sparkle cx={250} cy={34} r={11} fill={COLORS.pink} />
      <Sparkle cx={40} cy={30} r={9} fill={COLORS.cyan} />
    </>
  );
}

function TwoPlayerMaze() {
  return (
    <>
      <Ink d={rr(16, 54, 22, 36, 3)} fill={COLORS.silver} />
      <Ink d={rr(244, 54, 22, 36, 3)} fill={COLORS.silver} />
      <Ink d={rr(44, 10, 194, 124, 6)} fill={COLORS.sand} />
      <Stroke d="M44 40H120M150 10V60M90 70H200M200 40H238M120 70V104M44 104H90M160 100V134M200 100H238" sw={4} />
      <Stroke d="M62 26C80 26 100 30 106 54C110 80 140 86 180 86" sw={2.4} dash="2 6" color={COLORS.red} />
      <Ink d={circle(62, 26, 8)} fill={COLORS.red} />
      <Ink d={circle(220, 118, 8)} fill={COLORS.blue} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* science                                                             */
/* ------------------------------------------------------------------ */

function TimingGates() {
  return (
    <>
      <Stroke d="M0 130H282" sw={3} />
      <Stroke d="M58 130V32M98 130V32M190 130V32M230 130V32" sw={4} />
      <Ink d={rr(52, 26, 52, 12, 3)} fill={COLORS.silver} />
      <Ink d={rr(184, 26, 52, 12, 3)} fill={COLORS.silver} />
      <Ink d={poly([[124, 94], [134, 78], [156, 78], [166, 94]])} fill={COLORS.sky} />
      <Ink d={rr(112, 92, 64, 24, 8)} fill={COLORS.red} />
      <Ink d={circle(128, 118, 9)} fill={COLORS.charcoal} />
      <Ink d={circle(162, 118, 9)} fill={COLORS.charcoal} />
      <Stroke d="M80 98H104M76 108H100" sw={3} />
      <At x={116} y={4}>
        <Board w={54} leds={LEDS.digit3} accent={COLORS.yellow} />
      </At>
    </>
  );
}

function SoilMoisture() {
  return (
    <>
      <At x={10} y={24} r={-4}>
        <Board w={96} leds={LEDS.barGraph} led={COLORS.green} accent={COLORS.green} />
      </At>
      <At x={190} y={80}>
        <PottedPlant leaves={3} fan={35} />
      </At>
      <Stroke d="M160 56V94M172 58V96" sw={5} color={COLORS.steel} />
      <Stroke d="M154 56H166M166 58H178" sw={3} />
      <Cable d="M160 54C140 30 96 40 60 88" color={COLORS.red} w={3} />
      <Cable d="M172 56C150 130 110 132 96 92" color={COLORS.charcoal} w={3} />
    </>
  );
}

function PlantWatering() {
  return (
    <>
      <Cable d="M44 52C44 18 98 18 98 52" color={COLORS.charcoal} w={6} />
      <Ink d={poly([[108, 88], [156, 50], [164, 58], [110, 102]])} fill={COLORS.cyan} />
      <Ink d={rr(150, 40, 20, 16, 4)} fill={COLORS.cyan} />
      <Ink d={rr(28, 50, 84, 64, 10)} fill={COLORS.cyan} />
      <At x={46} y={60}>
        <Board w={48} leds={LEDS.drop} led={COLORS.blue} accent={COLORS.blue} sw={1.8} />
      </At>
      <At x={182} y={66}>
        <Drop s={0.75} />
      </At>
      <At x={196} y={86}>
        <Drop s={0.7} />
      </At>
      <At x={184} y={100}>
        <Drop s={0.6} />
      </At>
      <At x={236} y={94} s={0.74}>
        <PottedPlant />
      </At>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* tools                                                               */
/* ------------------------------------------------------------------ */

function Stopwatch() {
  return (
    <>
      <Burst cx={141} cy={80} r1={66} r2={78} angles={[-30, 0, 30]} sw={3} />
      <Burst cx={141} cy={80} r1={66} r2={78} angles={[150, 180, 210]} sw={3} />
      <Ink d={rr(136, 14, 10, 10, 1)} fill={COLORS.silver} />
      <Ink d={rr(128, 4, 26, 12, 3)} fill={COLORS.silver} />
      <At x={186} y={30} r={45}>
        <Ink d={rr(-8, -5, 16, 10, 3)} fill={COLORS.silver} />
      </At>
      <Ink d={circle(141, 80, 58)} fill={COLORS.yellow} />
      <Ink d={circle(141, 80, 48)} />
      <At x={105} y={51}>
        <Board w={72} leds={LEDS.clock} accent={COLORS.yellow} />
      </At>
    </>
  );
}

function Level() {
  return (
    <>
      <At x={92} y={4} r={-5}>
        <Board w={96} leds={LEDS.dot} accent={COLORS.yellow} />
      </At>
      <Ink d={rr(16, 84, 250, 36, 6)} fill={COLORS.yellow} />
      <Ink d={rr(16, 84, 24, 36, 6)} fill={COLORS.charcoal} shift={0} />
      <Ink d={rr(242, 84, 24, 36, 6)} fill={COLORS.charcoal} shift={0} />
      <Ink d={rr(110, 92, 62, 20, 10)} fill={COLORS.sky} />
      <Ink d={ellipse(141, 102, 10, 6)} sw={2.4} />
      <Stroke d="M126 92V112M156 92V112" sw={2} />
    </>
  );
}

function Compass() {
  return (
    <>
      <Ink d={circle(96, 74, 58)} fill={COLORS.silver} />
      <Ink d={circle(96, 74, 48)} />
      <Burst cx={96} cy={74} r1={42} r2={47} angles={spread(0, 345, 24)} sw={1.8} />
      <Label x={96} y={46} size={13}>
        N
      </Label>
      <Label x={124} y={79} size={13}>
        E
      </Label>
      <Label x={96} y={112} size={13}>
        S
      </Label>
      <Label x={68} y={79} size={13}>
        W
      </Label>
      <Ink d={poly([[96, 50], [104, 74], [88, 74]])} fill={COLORS.red} shift={0} sw={2.6} />
      <Ink d={poly([[88, 74], [104, 74], [96, 98]])} fill={COLORS.grey} shift={0} sw={2.6} />
      <Ink d={circle(96, 74, 5)} fill={COLORS.charcoal} sw={2.4} shift={0} />
      <At x={176} y={32} r={6}>
        <Board w={94} leds={LEDS.letterN} accent={COLORS.red} />
      </At>
    </>
  );
}

function PlotAcceleration() {
  return (
    <>
      <Stroke d="M26 70H268" sw={1.6} dash="4 6" opacity={0.5} />
      <Stroke d="M26 16V124H268M20 24L26 16L32 24M260 118L268 124L260 130" sw={3} />
      <Cable
        d={curve([[30, 70], [52, 42], [74, 96], [96, 32], [118, 88], [140, 58], [162, 104], [184, 46], [206, 80], [228, 62], [250, 72]], false)}
        color={COLORS.magenta}
        w={3}
      />
      <At x={198} y={4} r={16}>
        <Board w={58} leds={LEDS.arrowRight} accent={COLORS.magenta} />
      </At>
      <Stroke d={arcPath(226, 34, 40, 200, 240)} sw={2.6} />
    </>
  );
}

function LightLevelMeter() {
  return (
    <>
      <Burst cx={58} cy={56} r1={32} r2={44} angles={spread(0, 315, 8)} sw={3.4} />
      <Ink d={circle(58, 56, 26)} fill={COLORS.yellow} />
      <Stroke d="M96 52L132 64M92 70L132 84M88 88L130 102" sw={2.6} dash="3 7" color={COLORS.gold} />
      <At x={138} y={22}>
        <Board w={128} leds={LEDS.bars} accent={COLORS.yellow} />
      </At>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* registry                                                            */
/* ------------------------------------------------------------------ */

/** Motif key -> drawing. Keys match `Tutorial.art`. */
export const CARD_MOTIFS: Readonly<Record<string, () => ReactNode>> = {
  "flashing-heart": FlashingHeart,
  "name-tag": NameTag,
  "smiley-buttons": SmileyButtons,
  dice: Dice,
  "love-meter": LoveMeter,
  "micro-chat": MicroChat,
  "pet-hamster": PetHamster,
  countdown: Countdown,
  "morse-chat": MorseChat,
  "clap-lights": ClapLights,
  "blow-away": BlowAway,
  "cat-napping": CatNapping,
  "intro-microbit": IntroMicrobit,
  "rock-paper-scissors": RockPaperScissors,
  "coin-flipper": CoinFlipper,
  "hot-potato": HotPotato,
  "reaction-time": ReactionTime,
  "tug-of-led": TugOfLed,
  "magic-button-trick": MagicButtonTrick,
  "snap-the-dot": SnapTheDot,
  "karel-the-led": KarelTheLed,
  "crashy-bird": CrashyBird,
  "multi-dice": MultiDice,
  "mood-radio": MoodRadio,
  "tele-potato": TelePotato,
  fireflies: Fireflies,
  "hot-or-cold": HotOrCold,
  "voting-machine": VotingMachine,
  "duct-tape-wallet": DuctTapeWallet,
  watch: Watch,
  "step-counter": StepCounter,
  "name-badge": NameBadge,
  "hack-your-headphones": HackYourHeadphones,
  "banana-keyboard": BananaKeyboard,
  guitar: Guitar,
  inchworm: Inchworm,
  "milk-carton-robot": MilkCartonRobot,
  "robot-unicorn": RobotUnicorn,
  "two-player-maze": TwoPlayerMaze,
  "timing-gates": TimingGates,
  "soil-moisture": SoilMoisture,
  "plant-watering": PlantWatering,
  stopwatch: Stopwatch,
  level: Level,
  compass: Compass,
  "plot-acceleration": PlotAcceleration,
  "light-level-meter": LightLevelMeter,
};

export const DEFAULT_MOTIF = "intro-microbit";
