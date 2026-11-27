// Ami for the welcome tour: each motion plays a few frames, then holds a still pose.
// Nothing loops forever (brand: no infinite pulses), and reduced motion shows only the still pose.
// Tour motions map to Ami's moments:
//   wave -> MOMENT_POSE.onboarding (wave, arm down between beats)
//   talk -> MOMENT_POSE.speaking, alternating with the pointing rest pose (speakLoop's pair)
//   read -> MOMENT_POSE.processing (reading) with its blink frame
//   point -> MOMENT_POSE.screenHelp, settling on pointPoseFor("right")
//   walk -> MOMENT_POSE.moving (POSE_CYCLES.walk) plus a stepped hop, settling on MOMENT_POSE.ready
//   idle -> idle with a blink (MOMENT_POSE.idle is "sleeping", which reads as paused, not waiting)
//   celebrate -> MOMENT_POSE.endCard (POSE_CYCLES.celebrate)
import { useEffect, useRef, useState } from "react";
import { AmiSprite, MOMENT_POSE, POSE_CYCLES, frameLoop, pointPoseFor, prefersReducedMotion, type Pose } from "../../../brand";

export type MascotMotion = "wave" | "talk" | "read" | "point" | "walk" | "idle" | "celebrate";
type Frames = ReadonlyArray<readonly [Pose, number]>;

export const MOTIONS: Record<MascotMotion, { frames: Frames; repeat: number; still: Pose; hop?: boolean }> = {
  wave: { frames: [[MOMENT_POSE.onboarding, 0.32], ["idle", 0.24]], repeat: 3, still: MOMENT_POSE.onboarding },
  talk: { frames: [[MOMENT_POSE.speaking, 0.28], ["pointing", 0.22]], repeat: 4, still: MOMENT_POSE.speaking },
  read: { frames: [[MOMENT_POSE.processing, 1.1], ["readingBlink", 0.14]], repeat: 2, still: MOMENT_POSE.processing },
  point: { frames: [[MOMENT_POSE.screenHelp, 0.5], [pointPoseFor("right"), 0.9]], repeat: 1, still: pointPoseFor("right") },
  walk: { frames: POSE_CYCLES.walk, repeat: 6, still: MOMENT_POSE.ready, hop: true },
  idle: { frames: [["idle", 2.4], ["blink", 0.14]], repeat: 2, still: "idle" },
  celebrate: { frames: POSE_CYCLES.celebrate, repeat: 4, still: MOMENT_POSE.endCard },
};

export function WelcomeMascot({
  motion,
  scale = 6,
  flip = false,
  label = "",
}: {
  motion: MascotMotion;
  scale?: number;
  flip?: boolean;
  label?: string;
}) {
  const plan = MOTIONS[motion];
  const [pose, setPose] = useState<Pose>(plan.still);
  const body = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setPose(plan.still);
      return;
    }
    const timeline = frameLoop(setPose, plan.frames, { repeat: plan.repeat - 1, endPose: plan.still });
    // The vector Ami shares one drawing between walk frames, so a stepped hop carries the walk.
    const hop = plan.hop
      ? body.current?.animate([{ translate: "0 0" }, { translate: `0 -${scale}px` }, { translate: "0 0" }], {
          duration: 320,
          iterations: plan.repeat,
          easing: "steps(2, jump-none)",
        })
      : undefined;
    const visibility = () => {
      if (document.hidden) {
        timeline.pause();
        hop?.pause();
      } else {
        timeline.resume();
        if (hop && hop.playState === "paused") hop.play();
      }
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      timeline.kill();
      hop?.cancel();
    };
  }, [plan, scale]);

  return (
    <span ref={body} data-pose={pose} className="inline-block leading-none">
      <AmiSprite pose={pose} scale={scale} flip={flip} label={label} />
    </span>
  );
}
