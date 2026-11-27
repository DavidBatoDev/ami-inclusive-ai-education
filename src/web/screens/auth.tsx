// Sign in, sign up, verify email, forgot and reset password on Supabase Auth
import { useEffect, useRef, useState, type FormEvent, type MouseEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Illustration, type IllustrationName } from "../../brand/illustrations";
import { AmiMascot } from "../../brand/mascot/AmiMascot";
import { Button, ErrorNotice, Notice, TextField, Wordmark, cn } from "../../components/ui";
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
    <main className="grid min-h-dvh grid-cols-1 bg-surface md:grid-cols-12">
      <section
        aria-labelledby="auth-heading"
        className="flex flex-col px-6 py-8 md:col-span-6 md:px-14 lg:col-span-5"
      >
        <Wordmark size="md" />
        <div className="flex flex-1 items-center justify-center py-10">
          <AuthForm key={mode} mode={mode} />
        </div>
        <p className="text-caption text-text-3">Your knowledge. Clear answers. You stay in control.</p>
      </section>
      <AuthStory />
    </main>
  );
}

// ---- story panel -----------------------------------------------------------------------------------

function AuthStory() {
  return (
    <aside
      aria-label="About Ami"
      className="relative m-3 hidden overflow-hidden rounded-panel border border-border bg-surface-2 md:col-span-6 md:flex md:flex-col md:justify-center lg:col-span-7"
    >
      <div className="mx-auto flex w-full max-w-lg flex-col gap-8 px-10 py-12">
        <div className="ami-page-in flex flex-col gap-3">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-pill border border-border bg-surface px-2.5 py-1 text-caption font-medium text-text-2 shadow-card">
            <span className="size-1.5 rounded-full bg-accent" />
            Knowledge into action
          </span>
          <h2 className="text-display text-text">
            A little guidance.
            <br />
            <span className="text-text-3">A lot less friction.</span>
          </h2>
          <p className="max-w-copy text-body text-text-2">
            Teach Ami how your business works. Help visitors find their way and get things done.
          </p>
        </div>

        {/* A tiny scene: a visitor asks, Ami answers from your knowledge and points at the button. */}
        <div aria-hidden="true" className="relative">
          <div className="ami-page-in rounded-panel border border-border bg-surface shadow-overlay" style={{ animationDelay: "120ms" }}>
            <div className="flex items-center gap-1.5 border-b border-border px-4 py-2.5">
              <span className="size-2 rounded-full bg-border-strong" />
              <span className="size-2 rounded-full bg-border-strong" />
              <span className="size-2 rounded-full bg-border-strong" />
              <span className="ml-3 h-4 w-40 rounded-pill bg-surface-2" />
            </div>
            <div className="flex flex-col gap-3 p-4">
              <p className="ml-auto max-w-[75%] rounded-bubble rounded-br-md bg-surface-2 px-3 py-2 text-label text-text">
                How do I add my team?
              </p>
              <div className="flex items-end gap-2">
                <span className="shrink-0">
                  <AmiMascot pose="pointing" height={56} label="" />
                </span>
                <div className="flex max-w-[80%] flex-col gap-2 rounded-bubble rounded-bl-md bg-accent-wash px-3 py-2">
                  <p className="text-label text-text">
                    Press <b>Share</b>, then add your team. I’ll show you where.
                  </p>
                  <span className="inline-flex w-fit items-center gap-1 rounded-pill bg-surface px-2 py-0.5 text-caption text-accent-text">
                    Help center · Sharing
                  </span>
                </div>
              </div>
              <div className="flex justify-end">
                <span className="target-halo rounded-button bg-inverse px-3 py-1.5 text-label font-medium text-inverse-text">Share</span>
              </div>
            </div>
          </div>
          <div className="ami-page-in absolute -top-5 -right-4 rounded-panel border border-border bg-surface px-3 py-2 shadow-overlay" style={{ animationDelay: "260ms" }}>
            <p className="text-caption text-text-3">Answers come from</p>
            <p className="text-label font-medium text-text">what you publish</p>
          </div>
        </div>

        <ul className="grid grid-cols-3 gap-3">
          {[
            ["knowledge", "Teach it once"],
            ["deployments", "Add one script"],
            ["executions", "Watch it help"],
          ].map(([name, label], i) => (
            <li key={name} className="ami-page-in flex flex-col items-center gap-1 text-center" style={{ animationDelay: `${360 + i * 80}ms` }}>
              <Illustration name={name as IllustrationName} size={96} />
              <span className="text-caption font-medium text-text-2">{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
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
    <div className="ami-page-in flex w-full max-w-sm flex-col gap-6">
      <div className="flex flex-col gap-2">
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
        <ol aria-label="Sign-up progress" className="flex items-center gap-2">
          {[
            ["1", "Email", step === "email", credentialStep],
            ["2", "Account details", credentialStep, false],
          ].map(([n, label, active, done], i) => (
            <li key={String(n)} aria-current={active ? "step" : undefined} className="flex flex-1 items-center gap-2 text-label">
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded-full text-caption font-semibold transition-colors duration-300",
                  active ? "bg-inverse text-inverse-text" : done ? "bg-accent text-paper" : "bg-surface-2 text-text-3 ring-1 ring-border",
                )}
              >
                {done ? "✓" : n}
              </span>
              <span className={cn(active ? "font-medium text-text" : "text-text-3")}>{label}</span>
              {i === 0 && <span aria-hidden="true" className={cn("h-px flex-1 transition-colors duration-300", credentialStep ? "bg-accent" : "bg-border")} />}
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
        <form ref={formRef} onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
          {credentialStep && (
            <div className="ami-expand flex items-center justify-between gap-4 rounded-tile border border-border bg-surface-2 px-3.5 py-2.5">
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
            size="lg"
            className="mt-1 w-full"
            data-auth-guide={mode === "sign-up" && !credentialStep ? "continue" : "submit"}
            disabled={busy || canReset === undefined}
          >
            {submitLabel}
          </Button>
        </form>
      )}

      <nav aria-label="Account" className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-5 text-label">
        {mode !== "sign-in" && (
          <a href="/sign-in" onClick={leave("/sign-in")} className="font-medium text-text no-underline hover:text-accent-text">
            Sign in
          </a>
        )}
        {mode === "sign-in" && (
          <>
            <a href="/sign-up" onClick={leave("/sign-up")} className="font-medium text-text no-underline hover:text-accent-text">
              Create an account
            </a>
            <a href="/forgot-password" onClick={leave("/forgot-password")} className="font-medium text-text no-underline hover:text-accent-text">
              Forgot password?
            </a>
            <a href="/verify-email" onClick={leave("/verify-email")} className="text-text-3 no-underline hover:text-text">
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

/** Ami's pointer: a soft accent cursor with a white keyline. Points up-left; flip for right. */
function PointerArrow({ flip }: { flip: boolean }) {
  return (
    <svg
      width="18"
      height="27"
      viewBox="0 0 16 24"
      aria-hidden="true"
      focusable="false"
      style={{ transform: flip ? undefined : "scaleX(-1)", filter: "drop-shadow(0 2px 3px rgb(20 21 28 / 0.25))" }}
    >
      <path d="M1.5 1.5v17.2l4.3-4 2.9 6.6 2.9-1.3-2.8-6.4h5.9Z" fill="var(--ami-accent-fill)" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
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
          className="ami-rise-in absolute rounded-panel bg-inverse px-3 py-2 text-label text-inverse-text shadow-overlay"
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
