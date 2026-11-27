// Sign in, sign up, verify email, forgot and reset password on Supabase Auth
import { useEffect, useRef, useState, type FormEvent, type MouseEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { AmiSprite, pointPoseFor } from "../../brand";
import { Button, ErrorNotice, Notice, Surface, TextField, Wordmark, cn } from "../../components/ui";
import { useGo } from "../app";
import { auth } from "../api";

export type AuthMode = "sign-in" | "sign-up" | "verify-email" | "forgot-password" | "reset-password";

const TITLES: Record<AuthMode, string> = {
  "sign-in": "Welcome back",
  "sign-up": "Create your account",
  "forgot-password": "Reset your password",
  "reset-password": "Choose a new password",
  "verify-email": "Check your email",
};
const DESCRIPTIONS: Record<AuthMode, string> = {
  "sign-in": "Pick up where you left off in your business workspace.",
  "sign-up": "A workspace for your knowledge, your agents, and the people they help.",
  "forgot-password": "Enter your email and we’ll send you a secure reset link.",
  "reset-password": "Choose a strong password to get back to your workspace.",
  "verify-email": "Follow the verification link to open your business workspace. Need another? Enter your email below.",
};
/** Neutral on purpose: never says whether an account exists. */
const LINK_SENT = "If an account matches this email, a link is on its way. Check your inbox.";
/** Sign-up remembers the address so the verify page can resend without retyping. */
const PENDING_EMAIL = "ami.pendingEmail";
const MIN_PASSWORD = 12;

const remember = (email: string) => {
  try {
    sessionStorage.setItem(PENDING_EMAIL, email);
  } catch {
    /* storage blocked */
  }
};
const recall = () => {
  try {
    return sessionStorage.getItem(PENDING_EMAIL) ?? "";
  } catch {
    return "";
  }
};
const errorText = (e: unknown) => (e instanceof Error ? e.message : "Could not complete this request.");

export function AuthScreen({ mode }: { mode: AuthMode }) {
  return (
    <main className="grid min-h-dvh grid-cols-1 bg-bg md:grid-cols-12">
      <AuthStory />
      <Surface
        as="section"
        texture="footprints"
        intensity="subtle"
        aria-labelledby="auth-heading"
        className="flex items-center justify-center px-6 py-12 md:col-span-7 md:px-16"
      >
        <AuthForm key={mode} mode={mode} />
      </Surface>
    </main>
  );
}

// ---- left panel ------------------------------------------------------------------------------------

function AuthStory() {
  return (
    <Surface
      as="aside"
      tone="ink"
      texture="footprints"
      intensity="subtle"
      aria-label="About Ami"
      className="hidden flex-col justify-between gap-10 p-10 md:col-span-5 md:flex"
    >
      <Wordmark size="md" tone="chrome" />
      <div className="flex flex-col gap-5">
        <p className="eyebrow">Knowledge into action</p>
        <h2 className="text-h1 font-display text-text">
          A little guidance.
          <br />A lot less friction.
        </h2>
        <p className="max-w-copy text-body text-text-2">
          Teach Ami how your business works.
          <br />
          Help visitors find their way and get things done.
        </p>
        <div aria-hidden="true" className="mt-4 flex items-center gap-2">
          <AmiSprite pose={pointPoseFor("right")} scale={5} label="" />
          <div className="flex min-w-0 flex-col gap-2 rounded-panel border border-border bg-surface p-4 shadow-overlay">
            <p className="rounded-bubble rounded-bl-code bg-surface-2 px-3 py-2 text-label text-text">
              Press <b>Share</b>, then add your team. I’ll show you where.
            </p>
            <span className="flex items-center gap-2 text-caption text-text-2">
              <span className="rounded-input border-2 border-text px-2.5 py-1 font-semibold text-text">Share</span>
              Help center · Sharing
            </span>
          </div>
        </div>
        <p className="text-label text-text-2">A little help, right where you need it.</p>
      </div>
      <p className="text-caption text-text-2">Your knowledge. Clear answers. You stay in control.</p>
    </Surface>
  );
}

// ---- the form --------------------------------------------------------------------------------------

function AuthForm({ mode }: { mode: AuthMode }) {
  const go = useGo();
  const [name, setName] = useState("");
  const [email, setEmail] = useState(() => (mode === "verify-email" ? recall() : ""));
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [step, setStep] = useState<"email" | "credentials">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ title: string; body?: ReactNode } | null>(null);
  const [info, setInfo] = useState("");
  /** reset-password only: is there a recovery session to update? */
  const [canReset, setCanReset] = useState<boolean | undefined>(mode === "reset-password" ? undefined : true);
  const formRef = useRef<HTMLFormElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const focusNext = useRef(false);
  const mounted = useRef(true);
  const entryFlow = mode === "sign-in" || mode === "sign-up";
  const credentialStep = mode === "sign-up" && step === "credentials";

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    if (step === "email") emailRef.current?.focus();
    else nameRef.current?.focus();
  }, [step]);

  // The recovery link signs the visitor in (PASSWORD_RECOVERY); without a session the link is stale.
  useEffect(() => {
    if (mode !== "reset-password") return;
    let active = true;
    void auth()
      .getSession()
      .then(({ data }) => active && setCanReset(!!data.session));
    const { data } = auth().onAuthStateChange((_event, session) => {
      if (active && session) setCanReset(true);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [mode]);

  function leave(to: string) {
    return (event: MouseEvent<HTMLAnchorElement>) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      go(to);
    };
  }

  function editEmail() {
    setPassword("");
    setConfirm("");
    setConfirmError("");
    setError(null);
    focusNext.current = true;
    setStep("email");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setInfo("");
    if (mode === "sign-up" && step === "email") {
      setEmail((value) => value.trim());
      focusNext.current = true;
      setStep("credentials");
      return;
    }
    if (mode === "sign-up" && password !== confirm) {
      setConfirmError("Passwords do not match. Enter the same password again.");
      confirmRef.current?.focus();
      return;
    }
    setBusy(true);
    const address = email.trim();
    try {
      if (mode === "sign-in") {
        const { error: failure } = await auth().signInWithPassword({ email: address, password });
        if (failure) {
          const code = (failure as { code?: string }).code;
          if (code === "email_not_confirmed" || /not confirmed/i.test(failure.message)) {
            remember(address);
            setError({
              title: "Verify your email first.",
              body: (
                <>
                  Open the link we sent you, or{" "}
                  <a href="/verify-email" onClick={leave("/verify-email")} className="underline underline-offset-4">
                    send it again
                  </a>
                  .
                </>
              ),
            });
          } else if (code === "invalid_credentials" || /invalid login/i.test(failure.message)) {
            setError({ title: "That email and password don’t match.", body: "Try again, or reset your password." });
          } else throw failure;
          return;
        }
        if (!mounted.current) return;
        setPassword("");
        go("/dashboard");
      } else if (mode === "sign-up") {
        const { data, error: failure } = await auth().signUp({
          email: address,
          password,
          options: { data: { name: name.trim() }, emailRedirectTo: `${window.location.origin}/welcome` },
        });
        if (failure) throw failure;
        if (!mounted.current) return;
        setPassword("");
        setConfirm("");
        remember(address);
        // Email confirmation off: a session comes back and the tour can start right away.
        go(data.session ? "/welcome" : "/verify-email");
      } else if (mode === "verify-email") {
        const { error: failure } = await auth().resend({
          type: "signup",
          email: address,
          options: { emailRedirectTo: `${window.location.origin}/welcome` },
        });
        if (failure) throw failure;
        remember(address);
        if (mounted.current) setInfo(LINK_SENT);
      } else if (mode === "forgot-password") {
        const { error: failure } = await auth().resetPasswordForEmail(address, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (failure) throw failure;
        if (mounted.current) setInfo(LINK_SENT);
      } else {
        const { error: failure } = await auth().updateUser({ password });
        if (failure) throw failure;
        if (!mounted.current) return;
        setPassword("");
        go("/dashboard");
      }
    } catch (failure) {
      if (mounted.current) setError({ title: "That didn’t go through.", body: errorText(failure) });
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  const submitLabel = busy
    ? "Please wait…"
    : mode === "sign-up" && !credentialStep
      ? "Continue"
      : mode === "sign-in"
        ? "Sign in"
        : mode === "sign-up"
          ? "Create account"
          : mode === "reset-password"
            ? "Update password"
            : mode === "verify-email"
              ? "Resend verification email"
              : "Send reset link";

  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <div className="md:hidden">
        <Wordmark size="md" />
      </div>
      <div className="flex flex-col gap-3">
        <p className="eyebrow">Ami for business</p>
        <h1 id="auth-heading" className="text-h1 font-display text-text">
          {credentialStep ? "Finish creating your account" : TITLES[mode]}
        </h1>
        <p className="text-body text-text-2">
          {credentialStep
            ? "Add your name and choose a password. We will then send your email verification link."
            : DESCRIPTIONS[mode]}
        </p>
      </div>

      {mode === "sign-up" && (
        <ol aria-label="Sign-up progress" className="flex gap-3">
          {[
            ["01", "Email", step === "email"],
            ["02", "Account details", credentialStep],
          ].map(([n, label, active]) => (
            <li
              key={String(n)}
              aria-current={active ? "step" : undefined}
              className={cn(
                "flex flex-1 items-center gap-2 border-t-2 pt-2 text-label",
                active ? "border-text font-semibold text-text" : "border-border text-text-2",
              )}
            >
              <span aria-hidden="true" className="font-mono text-keys nums text-text-3">
                {n}
              </span>
              {label}
            </li>
          ))}
        </ol>
      )}

      {entryFlow && <AuthGuide formRef={formRef} step={mode === "sign-in" ? "credentials" : step} mode={mode} busy={busy} />}

      {mode === "reset-password" && canReset === false ? (
        <ErrorNotice title="This reset link is invalid or has expired.">
          <a href="/forgot-password" onClick={leave("/forgot-password")} className="underline underline-offset-4">
            Request a new password reset
          </a>
          .
        </ErrorNotice>
      ) : (
        <form ref={formRef} onSubmit={(event) => void submit(event)} className="flex flex-col gap-5">
          {credentialStep && (
            <div className="flex items-center justify-between gap-4 rounded-tile border border-border bg-surface-2 px-4 py-3">
              <div className="flex min-w-0 flex-col">
                <span className="text-caption text-text-2">Email address</span>
                <p className="truncate text-label font-semibold text-text">{email}</p>
              </div>
              <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={editEmail}>
                Edit email
              </Button>
              <input type="hidden" name="username" autoComplete="username" value={email} />
            </div>
          )}
          {credentialStep && (
            <TextField
              ref={nameRef}
              data-auth-guide="name"
              label="Your name"
              name="name"
              autoComplete="name"
              required
              maxLength={120}
              disabled={busy}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          )}
          {mode !== "reset-password" && !credentialStep && (
            <TextField
              ref={emailRef}
              data-auth-guide="email"
              label="Email address"
              name="email"
              type="email"
              autoComplete={mode === "sign-in" ? "username" : "email"}
              helper={mode === "sign-up" ? "We will verify this address after you create your account." : undefined}
              required
              disabled={busy}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          )}
          {(mode === "sign-in" || credentialStep || mode === "reset-password") && (
            <TextField
              data-auth-guide="password"
              label="Password"
              name="password"
              type="password"
              autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
              minLength={mode === "sign-in" ? undefined : MIN_PASSWORD}
              maxLength={128}
              helper={mode === "sign-in" ? undefined : `Use at least ${MIN_PASSWORD} characters.`}
              required
              disabled={busy || canReset === undefined}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setConfirmError("");
              }}
            />
          )}
          {credentialStep && (
            <TextField
              ref={confirmRef}
              data-auth-guide="confirmation"
              label="Confirm password"
              name="confirm-password"
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSWORD}
              maxLength={128}
              error={confirmError || undefined}
              required
              disabled={busy}
              value={confirm}
              onChange={(event) => {
                setConfirm(event.target.value);
                setConfirmError("");
              }}
            />
          )}
          {error && <ErrorNotice title={error.title}>{error.body}</ErrorNotice>}
          {info && (
            <Notice tone="info" role="status">
              {info}
            </Notice>
          )}
          <Button
            type="submit"
            className="self-start"
            data-auth-guide={mode === "sign-up" && !credentialStep ? "continue" : "submit"}
            disabled={busy || canReset === undefined}
          >
            {submitLabel}
          </Button>
        </form>
      )}

      <nav aria-label="Account" className="flex flex-wrap gap-x-5 gap-y-2 text-label">
        {mode !== "sign-in" && (
          <a href="/sign-in" onClick={leave("/sign-in")} className="text-text underline underline-offset-4 hover:decoration-2">
            Sign in
          </a>
        )}
        {mode === "sign-in" && (
          <>
            <a href="/sign-up" onClick={leave("/sign-up")} className="text-text underline underline-offset-4 hover:decoration-2">
              Create an account
            </a>
            <a href="/forgot-password" onClick={leave("/forgot-password")} className="text-text underline underline-offset-4 hover:decoration-2">
              Forgot password?
            </a>
            <a href="/verify-email" onClick={leave("/verify-email")} className="text-text-2 underline underline-offset-4 hover:decoration-2">
              Resend verification email
            </a>
          </>
        )}
      </nav>
    </div>
  );
}

// ---- on-screen guide ---------------------------------------------------------------------------------

type GuideTarget = "email" | "name" | "password" | "confirmation" | "continue" | "submit";
type Box = { left: number; top: number; width: number; height: number };
interface Placement {
  key: string;
  ring: Box;
  button: boolean;
  cursor: { left: number; top: number; flip: boolean } | null;
  bubble: Box | null;
  message: string;
  animate: boolean;
}

const isGuideTarget = (value: string | undefined): value is GuideTarget =>
  ["email", "name", "password", "confirmation", "continue", "submit"].includes(value ?? "");

function fieldHint(kind: GuideTarget, mode: "sign-in" | "sign-up"): string {
  switch (kind) {
    case "email":
      return "Enter your email address.";
    case "name":
      return "What should we call you?";
    case "password":
      return mode === "sign-up" ? `Choose a password with at least ${MIN_PASSWORD} characters.` : "Enter your password to sign in.";
    case "confirmation":
      return "Enter the same password once more.";
    case "continue":
      return "Continue to set up your password.";
    case "submit":
      return mode === "sign-up" ? "Create your account, then check your email." : "Sign in when you are ready.";
  }
}

/** Ami's pixel pointer: drawn in the accent fill with an ink keyline. Points up-left; flip for right. */
function PointerArrow({ flip }: { flip: boolean }) {
  return (
    <svg
      width="18"
      height="27"
      viewBox="0 0 16 24"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      className="fill-accent stroke-text"
      style={{ transform: flip ? undefined : "scaleX(-1)" }}
    >
      <path d="M1 1h2v2h2v2h2v2h2v2h2v2h2v2h2v3H9v2h2v4H7v-4H5v-3H3v3H1V1Z" strokeWidth="1.5" strokeLinejoin="miter" />
    </svg>
  );
}

/**
 * A local, decorative tutorial: a sun ring on the field in focus, Ami's pointer beside it and a one-line
 * hint. It reads focus and geometry, never credential values. Typing hides it for 8 s; Escape turns it
 * off; reduced motion moves it without animation.
 */
function AuthGuide({
  formRef,
  step,
  mode,
  busy,
}: {
  formRef: RefObject<HTMLFormElement | null>;
  step: "email" | "credentials";
  mode: "sign-in" | "sign-up";
  busy: boolean;
}) {
  const [enabled, setEnabled] = useState(true);
  const [place, setPlace] = useState<Placement | null>(null);

  // A passive effect: the form below is a later sibling, so its ref is only attached after layout effects.
  useEffect(() => {
    const form = formRef.current;
    setPlace(null);
    if (!form || !enabled || busy) return;
    const container = form.parentElement;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = motion.matches;
    let target: HTMLElement | null = null;
    let animate = false;
    let paused = document.hidden;
    let frame = 0;
    let idleTimer: number | undefined;
    const observer = new ResizeObserver(() => schedule());

    const usable = (el: Element | null): el is HTMLElement => {
      if (!(el instanceof HTMLElement) || el.matches(":disabled")) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const eligible = (el: Element | null): el is HTMLElement =>
      usable(el) && form.contains(el) && isGuideTarget(el.dataset.authGuide);

    function schedule() {
      if (!frame && !paused) frame = requestAnimationFrame(measure);
    }
    function measure() {
      frame = 0;
      if (paused || document.hidden || !form) return;
      if (!target?.isConnected || !usable(target)) return setPlace(null);
      const kind = target.dataset.authGuide as GuideTarget;
      const rect = target.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const edge = 4;
      const inView = rect.top >= edge && rect.bottom <= vh - edge && rect.left >= edge && rect.right <= vw - edge;
      if (!inView) return setPlace(null);
      const cw = 18;
      const ch = 27;
      const gap = 6;
      const leftRoom = rect.left - edge;
      const rightRoom = vw - edge - rect.right;
      const onLeft = leftRoom >= cw + gap;
      const hasCursor = onLeft || rightRoom >= cw + gap;
      const cursorLeft = onLeft ? rect.left - cw - gap : rect.right + gap;
      const cursorTop = Math.min(Math.max(rect.top + rect.height / 2 - 2, edge), vh - ch - edge);
      // Hints stay inside the form's own section, never over the story panel.
      const area = form.closest("section")?.getBoundingClientRect();
      const minX = Math.max(8, (area?.left ?? 0) + 8);
      const maxX = Math.min(vw - 8, (area?.right ?? vw) - 8);
      const bw = Math.min(200, vw - 24);
      const leftWidth = Math.min(bw, cursorLeft - 10 - minX);
      const bh = 76;
      const centred = Math.max(12, Math.min(rect.left + rect.width / 2 - bw / 2, vw - bw - 12));
      const candidates: Box[] = [
        { left: cursorLeft - 10 - leftWidth, top: cursorTop - 16, width: leftWidth, height: bh + 20 },
        { left: cursorLeft + cw + 10, top: cursorTop - 16, width: bw, height: bh },
        { left: centred, top: rect.top - bh - 12, width: bw, height: bh },
        { left: centred, top: rect.bottom + 12, width: bw, height: bh },
      ];
      // Keep the hint off controls, labels and copy.
      const obstacles = [
        rect,
        ...[...form.querySelectorAll("input,button,a,label,p"), ...(container?.querySelectorAll("a,p,h1,h2,ol") ?? [])]
          .filter(usable)
          .map((el) => el.getBoundingClientRect()),
      ];
      const bubble =
        candidates.find(
          (b) =>
            b.width >= 150 &&
            b.left >= minX &&
            b.left + b.width <= maxX &&
            b.top >= 8 &&
            b.top + b.height <= vh - 8 &&
            !obstacles.some((o) => b.left < o.right + 4 && b.left + b.width > o.left - 4 && b.top < o.bottom + 4 && b.top + b.height > o.top - 4),
        ) ?? null;
      setPlace({
        key: `${mode}-${step}-${kind}`,
        ring: { left: rect.left - 4, top: rect.top - 4, width: rect.width + 8, height: rect.height + 8 },
        button: target.tagName === "BUTTON",
        cursor: hasCursor ? { left: cursorLeft, top: cursorTop, flip: !onLeft } : null,
        bubble,
        message: fieldHint(kind, mode),
        animate: animate && !reduced,
      });
    }
    function choose(el: HTMLElement, moving: boolean) {
      paused = false;
      target = el;
      animate = moving;
      observer.observe(el);
      schedule();
    }
    function showFocused() {
      window.clearTimeout(idleTimer);
      if (!form || document.hidden) return;
      const active = document.activeElement;
      const first = [...form.querySelectorAll("[data-auth-guide]")].find(eligible);
      if (eligible(active)) choose(active, false);
      else if (first) choose(first, false);
    }
    function pauseUntilIdle() {
      window.clearTimeout(idleTimer);
      paused = true;
      cancelAnimationFrame(frame);
      frame = 0;
      setPlace(null);
      if (!document.hidden) idleTimer = window.setTimeout(showFocused, 8000);
    }
    function focus(event: FocusEvent) {
      if (!(event.target instanceof Element) || !form?.contains(event.target)) return;
      window.clearTimeout(idleTimer);
      const el = event.target.closest("[data-auth-guide]");
      if (eligible(el)) choose(el, !reduced);
    }
    function interact(event: Event) {
      if (reduced || !(event.target instanceof Element) || !form?.contains(event.target)) return;
      pauseUntilIdle();
    }
    function keydown(event: KeyboardEvent) {
      if (event.key === "Escape") setEnabled(false);
    }
    function visibility() {
      if (document.hidden) pauseUntilIdle();
      else showFocused();
    }
    function motionChanged(event: MediaQueryListEvent) {
      reduced = event.matches;
      showFocused();
    }
    const onResize = () => schedule();

    observer.observe(form);
    if (container) observer.observe(container);
    form.addEventListener("focusin", focus);
    form.addEventListener("pointerdown", interact);
    form.addEventListener("input", interact);
    window.addEventListener("keydown", keydown);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    document.addEventListener("visibilitychange", visibility);
    motion.addEventListener("change", motionChanged);
    if (!document.hidden) showFocused();
    return () => {
      paused = true;
      window.clearTimeout(idleTimer);
      observer.disconnect();
      cancelAnimationFrame(frame);
      form.removeEventListener("focusin", focus);
      form.removeEventListener("pointerdown", interact);
      form.removeEventListener("input", interact);
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
      document.removeEventListener("visibilitychange", visibility);
      motion.removeEventListener("change", motionChanged);
    };
  }, [formRef, step, mode, enabled, busy]);

  if (!enabled || busy || !place) return null;
  const move = place.animate ? "transition-transform duration-300 ease-gc-out" : "";
  return createPortal(
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-sticky">
      <span
        key={place.key}
        className={cn("target-halo absolute top-0 left-0 ami-rise-in", place.button ? "rounded-button" : "rounded-input")}
        style={{ transform: `translate(${place.ring.left}px, ${place.ring.top}px)`, width: place.ring.width, height: place.ring.height }}
      />
      {place.cursor && (
        <span className={cn("absolute top-0 left-0", move)} style={{ transform: `translate(${place.cursor.left}px, ${place.cursor.top}px)` }}>
          <PointerArrow flip={place.cursor.flip} />
        </span>
      )}
      {place.bubble && (
        <span
          className="ami-rise-in absolute rounded-button bg-inverse px-3 py-2 text-label text-inverse-text shadow-overlay"
          style={{ left: place.bubble.left, top: place.bubble.top, width: place.bubble.width }}
        >
          {place.message}
          <span className="mt-0.5 block text-caption opacity-70">Esc hides hints</span>
        </span>
      )}
    </div>,
    document.body,
  );
}
