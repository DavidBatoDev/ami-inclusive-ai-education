# Motion and mascot

Spec: `docs/ami-design-system.md` §5 (motion) and §10 (mascot). Tokens: `src/brand/motion.ts` (GSAP), `--ami-dur-*` / `--ami-ease-*` (CSS).

| | ms | GSAP | Use |
|---|---|---|---|
| instant | 80 | `DUR.instant` | Press, reduced-motion crossfade |
| fast | 140 | `DUR.fast` | Hover, chips, halo draw (Tailwind default transition) |
| base | 220 | `DUR.base` | Panel/card enter, tabs |
| slow | 360 | `DUR.slow` | Answer or widget panel enter, page transition |
| pointer | 520 | `DUR.pointer` | Ami flight |

Eases: `EASE.out` (enter), `EASE.inOut` (moves), `EASE.point` = `back.out(1.6)` (ami landing only), `EASE.step` = `steps(2)` (sprite frames, trail). Exits use the next shorter duration. Animate `transform`/`opacity` only.

## Ami flight (pointing)

On a visitor's page the widget does this in `widget/src/pointer.ts` (Ami 3× beside the control, one sun ring, follows it on scroll, flips sides when there is no room; its own timing values win). In the dashboard, welcome scenes and explainers, use the helpers below.

Use the helpers; never hand-roll a flight. Values live in `src/brand/motion.ts` (code wins over this file).

```ts
import { flyTo, haloIn, answerCardIn, placeBeside, pointPoseFor, MOMENT_POSE } from "../brand";

setPose(MOMENT_POSE.screenHelp);                 // or pointPoseFor("right" | "downRight")
const tl = flyTo(amiEl, targetRect, {          // arc + landing hop, pixel-snapped
  snap: 3,                                       // sprite scale (integer)
  onPlace: (p) => setFlip(p.flip),               // face the target; instant frame swap
});
tl.add(haloIn(targetEl)).add(answerCardIn(cardEl), "-=0.06");
```

| Step | Rule |
|---|---|
| Takeoff | Pose from `MOMENT_POSE`, flip toward the target (frame swap, never a mirror tween) |
| Landing | `placeBeside`: hand tip just outside the target's side, never over it or the caret |
| Flight | Short arc, `DUR.pointer`, x/y snapped to whole pixels, integer scale |
| Long flights | `MOMENT_POSE.moving` (walk frames) during the arc, optional |
| Then | Halo, then answer card |

## Halo

- Add `target-halo` to the one target (dark theme gives the two-ring version automatically; on ink chrome use `shadow-halo-dark`).
- Draw 0 → full in 140ms `EASE.out`, then **two** pulses (spread 3 → 6 → 3px, 360ms each, `EASE.inOut`), then still. No infinite pulse, no glow.
- Next step: fade the old halo 80ms before the ami takes off.

## Entrance choreography

| t | Event |
|---|---|
| 0 | Ami lands |
| 0–140ms | Halo draws |
| 80–440ms | Answer card: opacity 0→1, y 8→0, `DUR.slow`, `EASE.out` |
| 200ms+ | Answer text whole or by sentence (no per-letter typewriter) |
| after text | Source chips: 140ms, 40ms stagger |

Screens: blocks rise 8px + fade, 220ms, 40ms stagger, max 4 staggered items. Mascot appears with a 2-step pop (`steps(2)` scale 0→1), not a smooth scale.

## Page transitions (helpers in `src/brand/motion.ts`)

| Change | Helper | Motion |
|---|---|---|
| Route mount | `pageIn(el)` | Rise 8px + fade, `DUR.base` |
| Welcome tour slide | `stepIn(el, dir)` | Short slide in the step direction (1 forward, -1 back) + fade |
| Nav switch | crossfade | Opacity only, no slide |
| Lists, cards | `staggerIn(els)` | 40ms stagger, max 4 items |

## Sprite states

Pick poses with `MOMENT_POSE[moment]` (31 poses, `docs/brand/mascot-poses.md`); loops: `speakLoop`, `thinkingLoop`, `idleLoop`, `frameLoop(setPose, POSE_CYCLES.wave)`.

- Idle: still; `breathe` frame swap ~1.6s; `blink` for 120ms every 3–6s.
- Thinking: `thinking` ↔ `idle` every 400ms.
- Speaking: `speaking` ↔ `pointing` every 140–180ms while an Ami line appears (welcome scenes, agent studio).
- Pointing: still.
- Never while the user types. One Ami per screen.

## Reduced motion

`prefersReducedMotion()` true → teleport (80ms fade), no arc or trail; halo static; panels 80ms opacity only; sprite state swaps stay at half rate.

## Rendering

Integer scales only (2 small inline, 3 inline and the widget pointer, 5 sign-in visual, 6 empty state, 8 welcome tour, 12–16 hero/video). `pixelated`. No rotate, no blur, no shadow, no recolor, never redrawn by an image model.
