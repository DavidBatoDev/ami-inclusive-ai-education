// One example website shared by the first three slides; it stays mounted between them.
// - home: the helper's launcher waits in the corner (pressing it moves the tour on).
// - chat: a visitor asks in the composer, gets an answer, and Ami flies to the button the answer names.
// - team: Ami fills in an invite on another page and hands the final "Send invite" back.
// Only the launcher is a real control; everything else is decorative.
import { useEffect, useRef, type RefObject } from "react";
import { AmiHeadMark, AmiSprite, pointPoseFor } from "../../../brand";
import { ICON_PROPS, Icon } from "../../../brand/icons";
import { cn } from "../../../components/ui";
import { BrowserFrame, BubbleGlyph, Caret, SpotLabel, useScript, useSpot } from "./scene-kit";

export type SiteMode = "home" | "chat" | "team";

const AMI_SCALE = 2;
const AMI_SIZE = { w: Math.round((27 * AMI_SCALE * 290) / 332), h: 27 * AMI_SCALE };

export function SiteScene({ mode, onOpen }: { mode: SiteMode; onOpen?: () => void }) {
  const site = useRef<HTMLDivElement>(null);
  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <BrowserFrame
        className="h-full"
        url={
          <>
            app.yourbusiness.com<b className="font-medium text-text">{mode === "team" ? "/team" : ""}</b>
          </>
        }
      >
        <div ref={site} aria-hidden="true" className="relative flex min-h-0 flex-1 flex-col gap-4 overflow-hidden p-4">
          <nav className="flex items-center gap-4 text-caption text-text-2">
            <strong className="mr-2 flex items-center gap-1.5 text-label font-semibold text-text">
              <i className="size-3 rounded-code bg-text" /> Northstar
            </strong>
            <span className={cn(mode !== "team" && "font-semibold text-text")}>Dashboards</span>
            <span className={cn(mode === "team" && "font-semibold text-text")}>Team</span>
            <span>Docs</span>
            <b className="ml-auto grid size-7 place-items-center rounded-pill bg-surface-2 font-mono text-caption text-text-2">DM</b>
          </nav>
          {mode === "team" ? <TeamPage site={site} /> : <HomePage site={site} mode={mode} />}
        </div>
      </BrowserFrame>
      {mode === "home" ? (
        <button
          type="button"
          onClick={onOpen}
          aria-label="Open the helper (next slide)"
          className="absolute right-4 bottom-4 grid size-12 place-items-center rounded-button bg-inverse text-inverse-text shadow-overlay transition-transform hover:-translate-y-0.5"
        >
          <BubbleGlyph />
        </button>
      ) : null}
    </div>
  );
}

/* ---------- Shared pieces ---------- */

/** Ami as the pointer: flies between spots inside the site, label above. */
function PointingAmi({
  site,
  target,
  dependency,
  label,
}: {
  site: RefObject<HTMLDivElement | null>;
  target: RefObject<HTMLElement | null>;
  dependency: unknown;
  label: string;
}) {
  const spot = useSpot(site, target, AMI_SIZE, dependency);
  if (!spot) return null;
  return (
    <div
      className="absolute top-0 left-0 z-raised motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-gc-in-out"
      style={{ transform: `translate(${spot.x}px, ${spot.y}px)` }}
    >
      {label ? <SpotLabel flip={spot.flip}>{label}</SpotLabel> : null}
      <AmiSprite pose={pointPoseFor("right")} scale={AMI_SCALE} flip={spot.flip} label="" />
    </div>
  );
}

function FakeComposer({ text, typing, busy }: { text: string; typing: boolean; busy: boolean }) {
  return (
    <div className="absolute right-4 bottom-4 left-4 flex h-11 items-center gap-2.5 rounded-pill border-2 border-border-strong bg-surface pr-2 pl-2 shadow-card">
      <AmiHeadMark size={26} label="" />
      <span className="min-w-0 flex-1 truncate text-label text-text">
        {text || <span className="text-text-3">Ask about this page</span>}
        {typing ? <Caret /> : null}
      </span>
      {busy ? <Icon.processing {...ICON_PROPS} className="ami-icon-spin text-text-2" /> : null}
      <kbd className="rounded-keycap border border-keycap-border bg-keycap px-1.5 font-mono text-caption text-text-2">Enter</kbd>
    </div>
  );
}

/* ---------- Home and chat ---------- */

const QUESTION = "How do I share a dashboard with my team?";
const TYPE_MS = 45;
/** chat script: type, think, answer, then Ami guides to Share. */
const CHAT = [450, ...Array<number>(QUESTION.length).fill(TYPE_MS), 1100, 1400, 1600, 2600];
const BARS = [38, 52, 44, 66, 58, 74, 90];

function HomePage({ site, mode }: { site: RefObject<HTMLDivElement | null>; mode: SiteMode }) {
  const share = useRef<HTMLSpanElement>(null);
  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2 pt-1">
          <small className="w-fit rounded-pill bg-surface-2 px-2 text-caption text-text-2">New · Shared dashboards</small>
          <h3 className="text-title font-display text-text">Reports your whole team can trust.</h3>
          <p className="text-caption text-text-2">Connect your data, build a dashboard in minutes and share it with one link.</p>
          <div className="mt-1 flex gap-2 text-caption font-semibold">
            <b className="rounded-input bg-inverse px-2.5 py-1.5 text-inverse-text">Start free trial</b>
            <span className="rounded-input border border-border-strong px-2.5 py-1.5 text-text">Book a demo</span>
          </div>
        </div>
        <div className="flex flex-col gap-3 rounded-tile border border-border bg-surface-2 p-3">
          <p className="flex items-start justify-between">
            <span className="flex flex-col">
              <small className="text-caption text-text-2">Revenue</small>
              <b className="font-mono text-label nums text-text">$7,010</b>
            </span>
            <span
              ref={share}
              className={cn(
                "rounded-input border border-border-strong bg-surface px-2.5 py-1 text-caption font-semibold text-text",
              )}
            >
              Share
            </span>
          </p>
          <div className="flex h-20 items-end gap-1.5">
            {BARS.map((height, index) => (
              <i
                key={index}
                className={cn("flex-1", index === BARS.length - 1 ? "bg-text-2" : "bg-border-strong")}
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[
          ["Connect", "40+ data sources"],
          ["Build", "Drag-and-drop charts"],
          ["Share", "Links and team roles"],
        ].map(([title, detail]) => (
          <p key={title} className="flex flex-col gap-1 rounded-tile border border-border p-2.5">
            <i className="size-3 bg-border-strong" />
            <b className="text-caption font-semibold text-text">{title}</b>
            <span className="text-caption text-text-3">{detail}</span>
          </p>
        ))}
      </div>
      {mode === "chat" ? <Conversation site={site} share={share} /> : null}
    </>
  );
}

function Conversation({ site, share }: { site: RefObject<HTMLDivElement | null>; share: RefObject<HTMLSpanElement | null> }) {
  const step = useScript(CHAT);
  const answer = useRef<HTMLDivElement>(null);
  const typed = Math.min(QUESTION.length, Math.max(0, step));
  const sent = step > QUESTION.length;
  const answered = step > QUESTION.length + 1;
  const guiding = step > QUESTION.length + 2;
  const arrived = step > QUESTION.length + 3;
  // The one sun halo goes on Share once Ami has arrived beside it.
  useEffect(() => {
    const el = share.current;
    el?.classList.toggle("target-halo", arrived);
    return () => el?.classList.remove("target-halo");
  }, [share, arrived]);
  return (
    <>
      {answered ? (
        <div
          ref={answer}
          className="ami-rise-in absolute right-4 bottom-18 flex w-72 flex-col gap-2 rounded-panel border border-border bg-surface p-4 shadow-overlay"
        >
          <p className="text-caption text-text">
            Open the dashboard and press <b>Share</b>. Add teammates by email and choose <b>Viewer</b> or <b>Editor</b>. I’ll
            show you where.
          </p>
          <small className="flex items-center gap-1.5 text-caption text-text-3">
            <span className="rounded-pill bg-surface-2 px-2 font-semibold text-text-2">Source</span> Help center · Sharing
            dashboards
          </small>
        </div>
      ) : null}
      {answered ? (
        <PointingAmi site={site} target={guiding ? share : answer} dependency={`${guiding}-${answered}`} label={arrived ? "Press Share" : "This way"} />
      ) : null}
      <FakeComposer text={QUESTION.slice(0, typed)} typing={!sent} busy={sent && !answered} />
    </>
  );
}

/* ---------- Team page: the last click is yours ---------- */

const EMAIL = "maya@yourbusiness.com";
type Target = "rest" | "invite" | "email" | "role" | "send";
interface Frame {
  spot: Target;
  note: string;
  modal: boolean;
  typed: number;
  role: "Member" | "Admin";
  pressed: boolean;
  handBack: boolean;
}
const TEAM_START: Frame = { spot: "rest", note: "", modal: false, typed: 0, role: "Member", pressed: false, handBack: false };
const TEAM: [number, Partial<Frame>][] = [
  [900, {}],
  [900, { spot: "invite", note: "Opening the invite form" }],
  [250, { pressed: true }],
  [600, { pressed: false, modal: true }],
  [800, { spot: "email", note: "Typing Maya’s email" }],
  ...EMAIL.split("").map((_, index): [number, Partial<Frame>] => [60, { typed: index + 1 }]),
  [500, {}],
  [800, { spot: "role", note: "Setting the role to Admin" }],
  [250, { pressed: true }],
  [450, { pressed: false, role: "Admin" }],
  [900, { spot: "send", note: "This sends Maya an email. The last click is yours.", handBack: true }],
  [3400, {}],
];
const TEAM_FRAMES = TEAM.reduce<Frame[]>((frames, [, change]) => [...frames, { ...(frames[frames.length - 1] ?? TEAM_START), ...change }], []);
const TEAM_DURATIONS = TEAM.map(([duration]) => duration);
const MEMBERS = [
  ["Ada Okafor", "ada@yourbusiness.com", "Owner"],
  ["Jonas Berg", "jonas@yourbusiness.com", "Admin"],
  ["Priya Raman", "priya@yourbusiness.com", "Member"],
  ["Leo Marchetti", "leo@yourbusiness.com", "Member"],
] as const;

function TeamPage({ site }: { site: RefObject<HTMLDivElement | null> }) {
  const frame = TEAM_FRAMES[useScript(TEAM_DURATIONS)];
  const refs = {
    rest: useRef<HTMLSpanElement>(null),
    invite: useRef<HTMLSpanElement>(null),
    email: useRef<HTMLParagraphElement>(null),
    role: useRef<HTMLParagraphElement>(null),
    send: useRef<HTMLSpanElement>(null),
  };
  const target = refs[frame.spot] as RefObject<HTMLElement | null>;
  return (
    <>
      <div className="flex items-center justify-between">
        <h3 className="text-title font-display text-text">Team</h3>
        <span
          ref={refs.invite}
          className={cn(
            "rounded-input bg-inverse px-2.5 py-1.5 text-caption font-semibold text-inverse-text transition-transform",
            frame.spot === "invite" && frame.pressed && "translate-y-px",
          )}
        >
          Invite people
        </span>
      </div>
      <div className={cn("flex flex-col transition-opacity", frame.modal && "opacity-40")}>
        {MEMBERS.map(([name, email, role]) => (
          <p key={name} className="grid grid-cols-3 items-center gap-2 border-b border-border py-2 text-caption">
            <b className="font-semibold text-text">{name}</b>
            <span className="truncate text-text-3">{email}</span>
            <em className="justify-self-end not-italic text-text-2">{role}</em>
          </p>
        ))}
      </div>
      <span ref={refs.rest} className="absolute top-1/2 right-1/3 size-2" />
      {frame.modal ? (
        <div className="absolute top-14 left-1/2 w-72 -translate-x-1/2">
        <div className="ami-rise-in flex flex-col gap-2.5 rounded-panel border border-border bg-surface p-4 shadow-overlay">
          <p className="text-label font-semibold text-text">Invite people</p>
          <p
            ref={refs.email}
            className={cn(
              "flex h-8 items-center rounded-input border px-2 text-caption text-text",
              frame.spot === "email" ? "border-focus" : "border-border-strong",
            )}
          >
            {EMAIL.slice(0, frame.typed) || <span className="text-text-3">Email</span>}
            {frame.spot === "email" && frame.typed < EMAIL.length ? <Caret /> : null}
          </p>
          <p
            ref={refs.role}
            className={cn(
              "flex h-8 items-center rounded-input border px-2 text-caption text-text",
              frame.spot === "role" ? "border-focus" : "border-border-strong",
            )}
          >
            {frame.role}
          </p>
          <div className="flex justify-between gap-2 pt-1 text-caption font-semibold">
            <span className="px-2 py-1.5 text-text-2 underline underline-offset-4">Cancel</span>
            <span ref={refs.send} className={cn("rounded-input bg-inverse px-2.5 py-1.5 text-inverse-text", frame.handBack && "target-halo")}>
              Send invite
            </span>
          </div>
        </div>
        </div>
      ) : null}
      <PointingAmi site={site} target={target} dependency={`${frame.spot}-${frame.modal}`} label={frame.note} />
      <FakeComposer text="Invite maya@yourbusiness.com as an admin" typing={false} busy={!frame.handBack} />
    </>
  );
}
