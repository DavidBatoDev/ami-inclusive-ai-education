import { createPilotClient, SaasApiError } from "./vendor/api-client";
import type {
  GuideAction,
  GuidePlan,
  GuideReplanReason,
  GuideStep,
  PilotCommand,
  PilotExecution,
  PilotSession,
  PageObservation,
} from "./vendor/contracts";
import {
  dockBottom,
  hostObstacles,
  obstaclesUnder,
  overlapArea,
  pickSide,
  type Area,
} from "./dock";
import { DragWatch } from "./drag-watch";
import { plainLabel } from "./label-match";
import { blockMarkdown, inlineMarkdown } from "./markdown";
import { PageActivity } from "./page-activity";
import { PageSurface } from "./page-surface";
import { Pointer } from "./pointer";
import { amiSvg } from "./vendor/mascot";
import { PilotState, type PendingTask } from "./pilot-state";
import { STYLES } from "./styles";
import { PILOT_STYLES } from "./pilot-styles";

const TERMINAL = new Set([
  "succeeded",
  "failed",
  "cancelled",
  "needs_assistance",
  "declined",
  "handed_back",
]);
/** Guide mode: the plan being walked on this page, and the step the visitor is on. */
interface GuideWalk {
  executionId: string;
  plan: GuidePlan;
  index: number;
  /** The step index the pointer currently highlights (-1 while finding the next target). */
  pointed: number;
  /** Bumped by every lookup, so a slow earlier lookup never points over a newer step. */
  attempt: number;
  /** How often each step sent the visitor back to the step before it (its target vanished). */
  backtracks: Map<number, number>;
  /** A one-off instruction for one step: "Open Basic again", or a drag correction. */
  note: { index: number; text: string } | null;
  /** After re-opening an earlier panel, the step to go back to (the steps between are done). */
  resume: number | null;
  /** An earlier step the visitor is looking at again with Back/Next: shown as is, never skipped. */
  reviewing: number | null;
  /** The furthest step reached in this part, so a step behind it reads as looking back. */
  furthest: number;
  /** The last step_done report; the next chunk is requested after it lands. */
  reported: Promise<unknown>;
}
/** A replan that failed: the stalled plan waits for Retry instead of being walked again. */
interface StalledReplan {
  executionId: string;
  version: number;
  index: number;
  reason: GuideReplanReason;
  detail: string;
}
/** Re-opening the step before a vanished target, at most this often per step, before replanning. */
const MAX_BACKTRACKS = 2;
/** How long to look for a step's target (after a navigation, a panel opening) before giving up. */
const FIND_MS = 3000;
/** The same, when the panel that would show it is closed (it won't appear unless reopened). */
const REVEAL_FIND_MS = 700;
/** The plan says nothing: "type" when the step carries a value, otherwise "click". */
const actionOf = (step: GuideStep): GuideAction => step.action ?? (step.value ? "type" : "click");
/** A category, tab or menu button that reports itself open (expanded, selected, current). */
const isOpen = (element: Element) =>
  element.getAttribute("aria-expanded") === "true" ||
  element.getAttribute("aria-selected") === "true" ||
  (element.getAttribute("aria-current") ?? "false") !== "false";
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
export interface VisitorIdentity {
  userId: string;
  userHash: string;
}
export interface PilotConfig {
  apiUrl: string;
  publicId: string;
  identity?: VisitorIdentity | null;
}
const el = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = "",
  text = "",
): HTMLElementTagNameMap[K] => {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
};
/** An element showing model text, with **bold** and `code` rendered as nodes (never as HTML). */
const rich = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text: string,
  multiline = false,
): HTMLElementTagNameMap[K] => {
  const element = el(tag, className);
  element.append(multiline ? blockMarkdown(text) : inlineMarkdown(text));
  return element;
};
/** Minimal Web Speech API surface (not in the DOM lib). */
interface SpeechAlternativeLike {
  readonly transcript: string;
}
interface SpeechResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  readonly [index: number]: SpeechAlternativeLike;
}
interface SpeechResultEventLike extends Event {
  readonly resultIndex: number;
  readonly results: { readonly length: number; readonly [index: number]: SpeechResultLike };
}
interface SpeechErrorEventLike extends Event {
  readonly error: string;
}
interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechResultEventLike) => void) | null;
  onerror: ((event: SpeechErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;
const speechRecognition = (): SpeechRecognitionCtor | null => {
  const scope = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
};
const PLACEHOLDER = "Ask Ami or tell it what to do…";
const TALK_HINT = "Hold Ctrl+Space to talk";
/** A press on the mic shorter than this toggles listening instead of push-to-talk. */
const TAP_MS = 250;
const errorText = (failure: unknown) =>
  failure instanceof Error ? failure.message : "The assistant is temporarily unavailable.";

/** HTTP website pilot. The backend owns plans, authorization, approvals, claims, and verification. */
export class PilotWidget {
  private readonly root: ShadowRoot;
  private readonly surface: PageSurface;
  private readonly activity: PageActivity;
  private readonly state: PilotState;
  private readonly api: ReturnType<typeof createPilotClient>;
  private session: PilotSession | null = null;
  private execution: PilotExecution | null = null;
  private executionId: string | null = null;
  private consumed: string[] = [];
  private pending: PendingTask | undefined;
  private open = false;
  private busy = false;
  /** The item the visitor last dragged into place: its controls win ties with identical twins. */
  private placed: { task: string; element: Element } | null = null;
  private working = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private signature = "";
  private point: PilotCommand | null = null;
  private readonly pointer: Pointer;
  private durable = true;
  private dispatching = false;
  private leaving = false;
  private handoff: PilotCommand | null = null;
  private routeTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly identity: VisitorIdentity | null;
  private readonly stopped = new Set<string>();
  private readonly panel = el("section", "panel");
  private readonly launcher = el("button", "launcher");
  private readonly log = el("div", "log");
  private readonly earlier = el("button", "earlier");
  private readonly history = el("div", "history");
  private placeFrame = 0;
  private readonly pill = el("div", "pill");
  private readonly taskLine = el("p", "pill-task");
  private readonly status = el("p", "status");
  private readonly controls = el("div", "pilot-controls");
  private readonly composer = el("form", "composer");
  private readonly input = el("textarea");
  private readonly send = el("button", "send");
  private readonly mic = el("button", "icon-button mic");
  private readonly Speech = speechRecognition();
  private recognition: SpeechRecognitionLike | null = null;
  /** How listening was started: the shortcut, the mic held/tapped, or not listening. */
  private listening: "key" | "pointer" | null = null;
  private heard = { base: "", final: "", interim: "" };
  private submitHeard = false;
  private readonly menuButton = el("button", "icon-button");
  private readonly menu = el("div", "menu");
  private readonly modeItem = el("button", "menu-item");
  private readonly alert = el("p", "line error");
  private readonly cancel = el("button", "stop", "Stop");
  /** The visitor's current request, shown as the status pill's task line. */
  private task = "";
  /** Mode preselected on the consent card (the menu's mode switch sets it). */
  private preferredMode: "guide" | "act" = "guide";
  private walk: GuideWalk | null = null;
  /** The drag step being watched for its drop. */
  private drag: DragWatch | null = null;
  private stalled: StalledReplan | null = null;
  private dockTimer: ReturnType<typeof setTimeout> | undefined;
  /** How far the step card is raised off a host control it would cover (px). */
  private cardLift = 0;
  /** True for this widget's own nodes (the shadow host and everything in it). */
  private readonly isOwn: (node: Node) => boolean;

  constructor(config: PilotConfig, host: HTMLElement) {
    this.identity = config.identity ?? null;
    this.isOwn = (node) => host === node || host.contains(node);
    this.root = host.attachShadow({ mode: "open" });
    const style = el("style");
    style.textContent = STYLES + PILOT_STYLES;
    this.root.append(style);
    this.pointer = new Pointer(this.root);
    // The visitor did the highlighted step themselves: continue without waiting for the button.
    this.pointer.onDone = () => {
      if (this.walk) {
        if (this.walk.pointed === this.walk.index) this.advanceGuide();
      } else if (this.point) void this.completePoint();
    };
    this.pointer.onLost = () => this.targetLost();
    this.surface = new PageSurface(document, this.isOwn, this.pointer);
    const apiOrigin = new URL(config.apiUrl).origin;
    this.activity = new PageActivity(
      window,
      (url) => {
        try {
          return new URL(url, location.href).origin === apiOrigin;
        } catch {
          return false;
        }
      },
      this.isOwn,
    ).install();
    let storage: Storage | null = null;
    try {
      storage = sessionStorage;
    } catch {
      /* action mode requires persistent claim history */
    }
    this.state = new PilotState(
      storage,
      new URL(config.apiUrl).origin,
      config.publicId,
      location.origin,
      this.identity?.userHash,
    );
    const saved = this.state.read();
    if (saved) {
      this.session = saved.session;
      this.executionId = saved.executionId;
      this.consumed = saved.consumed;
      this.open = saved.open;
      this.pending = saved.pending;
    }
    this.api = createPilotClient({
      baseUrl: config.apiUrl,
      publicId: config.publicId,
      token: () => this.session?.token ?? "",
    });
    this.build(host);
    this.visibility();
    this.renderConsent();
    if (this.pending) this.input.value = this.pending.message;
    if (this.session && this.executionId) void this.resume();
    this.watchRoutes();
    this.followModals(host);
    // Host apps often render their toolbars after this script runs: check the spot again later.
    this.redockSoon();
    addEventListener("load", () => this.redockSoon(), { once: true });
  }
  /**
   * A modal <dialog> makes the rest of the page inert, including this widget. While one is open,
   * live inside it so the visitor can still read, approve and stop; move back when it closes.
   */
  private followModals(host: HTMLElement) {
    const place = () => {
      const modal = document.querySelector<HTMLDialogElement>("dialog:modal");
      const parent = modal ?? document.documentElement;
      if (host.parentElement !== parent) parent.append(host);
      // Inside a dialog, the dialog's transform/overflow would trap and clip the widget. Promote it to
      // the top layer (as a dialog descendant, so it stays interactive) to keep it pinned to the viewport.
      const lift = Boolean(modal) && typeof host.showPopover === "function";
      if (lift && !host.matches(":popover-open")) {
        host.popover = "manual";
        Object.assign(host.style, {
          position: "fixed", inset: "0 auto auto 0", width: "0", height: "0", margin: "0",
          padding: "0", border: "0", background: "transparent", overflow: "visible",
        });
        try { host.showPopover(); } catch { /* not supported: stays inline */ }
      } else if (!modal && host.hasAttribute("popover")) {
        if (host.matches(":popover-open")) host.hidePopover();
        host.removeAttribute("popover");
        host.removeAttribute("style");
      }
    };
    new MutationObserver(place).observe(document.documentElement, {
      subtree: true,
      attributes: true,
      attributeFilter: ["open"],
      childList: true,
    });
    setInterval(place, 500);
  }
  /** History-routed apps change pages without a reload; re-observe so plans stay current. */
  private watchRoutes() {
    const changed = () => {
      clearTimeout(this.routeTimer);
      this.routeTimer = setTimeout(() => void this.routeChanged(), 400);
      this.redockSoon();
    };
    for (const method of ["pushState", "replaceState"] as const) {
      const original = history[method].bind(history);
      history[method] = (...args: Parameters<History["pushState"]>) => {
        const result = original(...args);
        changed();
        return result;
      };
    }
    addEventListener("popstate", changed);
    addEventListener("hashchange", changed);
  }
  private async routeChanged() {
    // Our own dispatched step reports its result itself; observing now would race it.
    if (this.dispatching || this.working || this.busy) return;
    if (!this.session || !this.executionId || !this.execution) return;
    if (TERMINAL.has(this.execution.status) || this.execution.status === "guiding") return;
    try {
      this.accept(
        await this.api.observe(this.session.session_id, this.executionId, this.surface.snapshot()),
      );
      this.schedule();
    } catch (failure) {
      this.setError(this.failure(failure));
    }
  }
  private save(): boolean {
    if (!this.session) return false;
    return this.state.save({
      session: this.session,
      executionId: this.executionId,
      consumed: this.consumed,
      open: this.open,
      ...(this.pending ? { pending: this.pending } : {}),
    });
  }
  private button(text: string, className: string, run: () => void): HTMLButtonElement {
    const button = el("button", className, text);
    button.type = "button";
    button.addEventListener("click", run);
    return button;
  }
  private build(host: HTMLElement) {
    this.launcher.type = "button";
    this.launcher.setAttribute("aria-label", "Open Ami website assistant");
    this.launcher.setAttribute("aria-controls", "ami-pilot-panel");
    this.launcher.append(amiSvg("wave", 28), el("span", "launcher-label", "Ask Ami"));
    this.launcher.addEventListener("click", () => {
      this.open = true;
      this.visibility();
      this.save();
      this.focusStack();
    });
    this.panel.id = "ami-pilot-panel";
    this.panel.setAttribute("aria-label", "Ami website assistant");
    // History: earlier turns stay collapsed above the current answer until asked for.
    this.earlier.type = "button";
    this.earlier.hidden = true;
    this.earlier.setAttribute("aria-expanded", "false");
    this.earlier.addEventListener("click", () => {
      const expanded = !this.log.classList.contains("show-past");
      this.log.classList.toggle("show-past", expanded);
      this.earlier.setAttribute("aria-expanded", String(expanded));
      this.updateEarlier();
    });
    this.log.setAttribute("role", "log");
    this.log.setAttribute("aria-live", "polite");
    this.log.setAttribute("aria-relevant", "additions text");
    this.log.hidden = true;
    // Status pill: dot, bold task line, live status line, quiet Stop.
    this.status.setAttribute("role", "status");
    const pillText = el("div", "pill-text");
    pillText.append(this.taskLine, this.status);
    this.cancel.type = "button";
    this.cancel.hidden = true;
    this.cancel.setAttribute("aria-label", "Stop this task");
    this.cancel.addEventListener("click", () => void this.cancelTask());
    this.pill.append(el("span", "dot"), pillText, this.cancel);
    this.alert.setAttribute("role", "alert");
    this.alert.classList.add("pilot-alert");
    // Command bar.
    this.input.rows = 1;
    this.input.maxLength = 8000;
    this.input.required = true;
    this.input.placeholder = PLACEHOLDER;
    this.input.setAttribute("aria-label", "Your request");
    const grow = () => {
      this.input.style.height = "auto";
      this.input.style.height = `${Math.min(this.input.scrollHeight, 132)}px`;
    };
    this.input.addEventListener("input", grow);
    this.input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        this.composer.requestSubmit();
      }
    });
    this.send.type = "submit";
    this.send.setAttribute("aria-label", "Send");
    this.send.innerHTML =
      '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10 15.5V4.5M5 9.5l5-5 5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    this.menuButton.type = "button";
    this.menuButton.setAttribute("aria-label", "More options");
    this.menuButton.setAttribute("aria-haspopup", "menu");
    this.menuButton.setAttribute("aria-expanded", "false");
    this.menuButton.setAttribute("aria-controls", "ami-pilot-menu");
    this.menuButton.innerHTML =
      '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="4.5" cy="10" r="1.6" fill="currentColor"/><circle cx="10" cy="10" r="1.6" fill="currentColor"/><circle cx="15.5" cy="10" r="1.6" fill="currentColor"/></svg>';
    this.menuButton.addEventListener("click", () => this.toggleMenu(this.menu.hidden === true));
    this.menu.id = "ami-pilot-menu";
    this.menu.setAttribute("role", "menu");
    this.menu.hidden = true;
    this.modeItem.type = "button";
    this.modeItem.setAttribute("role", "menuitem");
    this.modeItem.addEventListener("click", () => {
      this.toggleMenu(false);
      this.switchMode();
    });
    const newItem = this.button("New session", "menu-item", () => {
      this.toggleMenu(false);
      void this.newSession();
    });
    const closeItem = this.button("Close", "menu-item", () => {
      this.toggleMenu(false);
      this.close();
    });
    newItem.setAttribute("role", "menuitem");
    closeItem.setAttribute("role", "menuitem");
    this.menu.append(newItem, this.modeItem, closeItem);
    const mark = el("span", "bar-mark");
    mark.append(amiSvg("idle", 26));
    const menuWrap = el("div", "menu-wrap");
    menuWrap.append(this.menuButton, this.menu);
    this.buildMic(host);
    this.composer.append(mark, this.input, this.mic, this.send, menuWrap);
    this.composer.addEventListener("submit", (event) => {
      event.preventDefault();
      void this.submit();
    });
    this.history.hidden = true;
    this.history.append(this.earlier, this.log);
    this.panel.append(this.history, this.alert, this.controls, this.pill, this.composer);
    this.panel.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        if (!this.menu.hidden) {
          this.toggleMenu(false);
          this.menuButton.focus();
          return;
        }
        this.close();
      }
    });
    this.root.addEventListener("click", (event) => {
      if (!this.menu.hidden && !event.composedPath().includes(menuWrap)) this.toggleMenu(false);
    });
    this.root.append(this.launcher, this.panel);
    // Keep the stack off the highlighted target: dock right, swap left when they would overlap.
    this.pointer.onTargetChange = () => this.schedulePlace();
    window.addEventListener("scroll", () => this.schedulePlace(), { capture: true, passive: true });
    window.addEventListener(
      "resize",
      () => {
        this.schedulePlace();
        this.redock(200);
      },
      { passive: true },
    );
    new ResizeObserver(() => this.schedulePlace()).observe(this.panel);
    new MutationObserver(() => this.updatePill()).observe(this.status, {
      childList: true,
      characterData: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-state"],
    });
    this.updatePill();
  }
  private close() {
    this.stopListening(false);
    this.toggleMenu(false);
    this.open = false;
    this.visibility();
    this.save();
    this.launcher.focus();
  }
  // ---- push-to-talk: hold Ctrl+Space or the mic to dictate a request ---------------------------
  private buildMic(host: HTMLElement) {
    this.mic.type = "button";
    this.mic.setAttribute("aria-label", "Hold to talk");
    this.mic.setAttribute("aria-pressed", "false");
    this.mic.title = "Hold to talk (Ctrl+Space)";
    this.mic.innerHTML =
      '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><rect x="7" y="2.5" width="6" height="10" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
    if (!this.Speech) {
      this.mic.hidden = true;
      return;
    }
    this.input.title = TALK_HINT;
    let downAt = 0;
    let wasListening = false;
    this.mic.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      downAt = performance.now();
      wasListening = this.listening !== null;
      if (!wasListening) this.startListening("pointer");
      try {
        this.mic.setPointerCapture(event.pointerId);
      } catch {
        /* capture is best-effort */
      }
    });
    this.mic.addEventListener("pointerup", () => {
      if (!downAt) return;
      const held = performance.now() - downAt >= TAP_MS;
      downAt = 0;
      // A tap turns listening on; the next tap (or releasing a hold) sends.
      if (wasListening || held) this.stopListening(true);
    });
    this.mic.addEventListener("pointercancel", () => {
      downAt = 0;
      this.stopListening(false);
    });
    // Keyboard activation of the focused mic toggles listening.
    this.mic.addEventListener("click", (event) => {
      if (event.detail !== 0) return;
      if (this.listening) this.stopListening(true);
      else this.startListening("pointer");
    });
    const keydown = (event: KeyboardEvent) => {
      if (!host.isConnected) return detach();
      if (event.key === "Escape" && this.listening) {
        this.stopListening(false);
        return;
      }
      if (!event.ctrlKey || event.code !== "Space") return;
      event.preventDefault();
      if (event.repeat || this.listening) return;
      this.startListening("key");
    };
    const keyup = (event: KeyboardEvent) => {
      if (!host.isConnected) return detach();
      if (this.listening !== "key") return;
      if (event.code === "Space" || event.key === "Control") {
        event.preventDefault();
        this.stopListening(true);
      }
    };
    // Releasing the keys outside the page never sends keyup: send what was heard.
    const blur = () => {
      if (this.listening === "key") this.stopListening(true);
    };
    const detach = () => {
      this.stopListening(false);
      removeEventListener("keydown", keydown, true);
      removeEventListener("keyup", keyup, true);
      removeEventListener("blur", blur);
    };
    addEventListener("keydown", keydown, true);
    addEventListener("keyup", keyup, true);
    addEventListener("blur", blur);
  }
  private startListening(source: "key" | "pointer") {
    if (!this.Speech || this.listening) return;
    if (!this.open) {
      this.open = true;
      this.visibility();
      this.save();
    }
    // Before consent there is nothing to send to: opening the panel shows the consent card.
    if (this.composer.hidden || this.send.disabled || this.busy) return;
    const recognition = new this.Speech();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = document.documentElement.lang || navigator.language;
    this.heard = { base: this.input.value.trim(), final: "", interim: "" };
    this.submitHeard = false;
    recognition.onresult = (event) => {
      if (this.recognition !== recognition) return;
      let final = "";
      let interim = "";
      for (let index = 0; index < event.results.length; index += 1) {
        const result = event.results[index]!;
        const text = result[0]?.transcript ?? "";
        if (result.isFinal) final += text;
        else interim += text;
      }
      this.heard.final = final;
      this.heard.interim = interim;
      this.showHeard();
    };
    recognition.onerror = (event) => {
      if (this.recognition !== recognition) return;
      if (event.error === "not-allowed" || event.error === "service-not-allowed")
        this.setError("Microphone access was blocked. Allow it in your browser to talk to Ami.");
      // no-speech, aborted and network errors reset quietly.
      this.submitHeard = false;
      this.endListening();
    };
    recognition.onend = () => {
      if (this.recognition !== recognition) return;
      this.endListening();
    };
    try {
      recognition.start();
    } catch {
      return;
    }
    this.recognition = recognition;
    this.listening = source;
    this.setListeningUi(true);
    this.input.focus();
  }
  /** Stops listening; with `send`, submits what was heard once the recognizer delivers its last words. */
  private stopListening(send: boolean) {
    const recognition = this.recognition;
    if (!recognition) return;
    this.submitHeard = send;
    this.setListeningUi(false);
    try {
      if (send) recognition.stop();
      else recognition.abort();
    } catch {
      this.endListening();
      return;
    }
    if (!send) this.endListening();
  }
  private endListening() {
    if (!this.recognition) return;
    this.recognition = null;
    this.listening = null;
    this.setListeningUi(false);
    const spoken = `${this.heard.final}${this.heard.interim}`.trim();
    const send = this.submitHeard && spoken !== "";
    this.submitHeard = false;
    this.heard.final = send ? spoken : "";
    this.heard.interim = "";
    this.showHeard();
    if (send) this.composer.requestSubmit();
  }
  private showHeard() {
    const spoken = `${this.heard.final}${this.heard.interim}`.trim();
    this.input.value = [this.heard.base, spoken].filter(Boolean).join(" ");
    this.input.dispatchEvent(new Event("input"));
  }
  private setListeningUi(on: boolean) {
    this.composer.classList.toggle("listening", on);
    this.mic.setAttribute("aria-pressed", String(on));
    this.input.placeholder = on ? "Listening… release to send" : PLACEHOLDER;
  }
  private focusStack() {
    if (!this.composer.hidden) this.input.focus();
    else this.controls.querySelector<HTMLElement>("input,button")?.focus();
  }
  private toggleMenu(show: boolean) {
    this.menu.hidden = !show;
    this.menuButton.setAttribute("aria-expanded", String(show));
    if (!show) return;
    const mode = this.session?.mode ?? this.preferredMode;
    this.modeItem.textContent = mode === "guide" ? "Switch to Do it for me" : "Switch to Guide me";
    this.modeItem.disabled = mode === "guide" && !this.durable;
    this.menu.querySelector<HTMLElement>(".menu-item")?.focus();
  }
  /** Mode is fixed per session, so switching re-runs the consent flow with the other mode chosen. */
  private switchMode() {
    const current = this.session?.mode ?? this.preferredMode;
    this.preferredMode = current === "guide" ? "act" : "guide";
    if (this.session) void this.newSession();
    else this.renderConsent();
  }
  /** Shows the pill while there is something to report; the dot pulses while a task runs. */
  private updatePill() {
    const state = this.status.dataset.state ?? "";
    this.pill.dataset.state = state;
    this.pill.classList.toggle("running", state !== "" && !TERMINAL.has(state));
    this.taskLine.textContent = this.task || (this.session ? "Ready when you are" : "Ami");
    this.pill.hidden = !this.status.textContent;
  }
  private updateEarlier() {
    const past = this.log.querySelectorAll(":scope > .turn.past").length;
    // While a task runs, the pill (and step card) report it; its answer card appears when it ends.
    const running = !!this.execution && !TERMINAL.has(this.execution.status);
    this.log.classList.toggle("running", running);
    this.earlier.hidden = past === 0;
    this.earlier.textContent = this.log.classList.contains("show-past")
      ? "Hide earlier"
      : `Show ${past} earlier`;
    this.log.hidden = !this.log.childElementCount;
    const current = this.log.querySelector(":scope > .turn.current");
    this.history.hidden = running || (past === 0 && !current);
    this.schedulePlace();
  }
  private schedulePlace() {
    if (this.placeFrame) return;
    this.placeFrame = requestAnimationFrame(() => {
      this.placeFrame = 0;
      this.place();
    });
  }
  /**
   * While guiding, dock the stack right or left, whichever covers no highlighted area (a target, a
   * drag's destination) and the fewest host controls and media (a simulator the visitor watches);
   * then lift the step card off any host control it still covers (a dialog's close button).
   */
  private place() {
    const targets = this.pointer.targetRects();
    if (this.panel.hidden || window.innerWidth <= 480 || (!targets.length && !this.walk)) {
      this.panel.classList.remove("left");
      this.liftCard(null, targets);
      return;
    }
    const box = this.panel.getBoundingClientRect();
    const width = box.width;
    const viewport = document.documentElement.clientWidth || window.innerWidth;
    this.panel.style.setProperty("--swap", `${-Math.max(0, viewport - 40 - width)}px`);
    // Both docked positions are scored, so the stack swaps back as soon as the right side is better.
    const areas = [viewport - 20 - width, 20].map((left) => ({
      left,
      right: left + width,
      top: box.top,
      bottom: box.bottom,
    }));
    const side = pickSide(areas, targets, this.isOwn);
    this.panel.classList.toggle("left", side === 1);
    this.liftCard({ ...areas[side]!, shift: areas[side]!.left - box.left }, targets);
  }
  /**
   * Raises the step card above a host control it would cover at the chosen side, when it still fits
   * on screen clear of the highlighted areas; otherwise leaves it in place.
   */
  private liftCard(area: (Area & { shift: number }) | null, targets: Area[]) {
    let lift = 0;
    const card = this.controls.firstElementChild;
    if (area && card) {
      const rect = card.getBoundingClientRect();
      // Where the card sits unlifted, at the chosen side.
      const base = {
        left: rect.left + area.shift,
        right: rect.right + area.shift,
        top: rect.top + this.cardLift,
        bottom: rect.bottom + this.cardLift,
      };
      const obstacles = hostObstacles(this.isOwn);
      const covered = obstaclesUnder(base, obstacles, this.isOwn);
      if (covered.length) {
        const need = Math.ceil(base.bottom - Math.min(...covered.map(({ rect }) => rect.top)) + 8);
        const lifted = { ...base, top: base.top - need, bottom: base.bottom - need };
        const clear =
          lifted.top >= 8 &&
          overlapArea(lifted, targets, 4) === 0 &&
          !obstaclesUnder(lifted, obstacles, this.isOwn).length;
        if (clear) lift = need;
      }
    }
    if (lift === this.cardLift) return;
    this.cardLift = lift;
    this.controls.style.setProperty("--card-lift", `${lift}px`);
  }
  private visibility() {
    // Ami follows the visitor's cursor while the panel is open.
    this.pointer.setCompanion(this.open);
    this.panel.hidden = !this.open;
    this.schedulePlace();
    this.launcher.hidden = this.open;
    this.launcher.setAttribute("aria-expanded", String(this.open));
    this.redock(0);
  }
  private redock(delay: number) {
    clearTimeout(this.dockTimer);
    this.dockTimer = setTimeout(() => requestAnimationFrame(() => this.dock()), delay);
  }
  /** Docks again now and after the host has had time to render (route changes, late toolbars). */
  private redockSoon() {
    this.redock(300);
    setTimeout(() => this.redock(0), 1500);
  }
  /**
   * Moves the launcher and the command bar off the host page's own controls (an editor's undo and
   * zoom buttons, a chat bubble): see dockBottom. Both share one offset so opening doesn't jump.
   */
  private dock() {
    const narrow = window.innerWidth <= 480;
    const margin = narrow ? 12 : 20;
    const viewport = document.documentElement.clientWidth || window.innerWidth;
    let width: number;
    let height: number;
    if (this.open) {
      width = narrow ? viewport - 24 : Math.min(380, viewport - 24);
      // The command bar and the status pill; cards above them come and go with each step.
      height = [this.pill, this.composer]
        .filter((part) => !part.hidden)
        .reduce((sum, part, index) => sum + part.getBoundingClientRect().height + (index ? 8 : 0), 0);
      height = Math.max(height, 52);
    } else {
      const rect = this.launcher.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
    }
    if (!width || !height) return;
    const bottom = `${dockBottom({ width, height, margin }, this.isOwn)}px`;
    for (const part of [this.panel, this.launcher]) part.style.setProperty("--dock-bottom", bottom);
  }
  private async newSession() {
    if (this.busy) return;
    this.busy = true;
    try {
      if (
        this.session &&
        this.executionId &&
        this.execution &&
        !TERMINAL.has(this.execution.status)
      ) {
        this.stopped.add(this.executionId);
        this.accept(await this.api.cancel(this.session.session_id, this.executionId));
      }
      clearTimeout(this.timer);
      this.stopWalk();
      this.stalled = null;
      this.state.clear();
      this.surface.clearPoint();
      this.point = null;
      this.session = null;
      this.execution = null;
      this.executionId = null;
      this.pending = undefined;
      this.consumed = [];
      this.log.replaceChildren();
      this.log.classList.remove("show-past");
      this.task = "";
      this.updateEarlier();
      this.setError("");
      this.cancel.hidden = true;
      this.send.disabled = false;
      this.renderConsent();
      this.status.textContent = "Choose a mode and consent to start a new session.";
    } catch (failure) {
      this.setError(this.failure(failure));
    } finally {
      this.busy = false;
    }
  }
  private setError(message: string) {
    this.alert.textContent = message;
    this.alert.hidden = !message;
  }
  private failure(failure: unknown): string {
    if (failure instanceof SaasApiError && [401, 403].includes(failure.status)) {
      clearTimeout(this.timer);
      this.stopWalk();
      this.stalled = null;
      this.state.clear();
      this.surface.clearPoint();
      this.session = null;
      this.execution = null;
      this.executionId = null;
      this.point = null;
      this.pending = undefined;
      this.cancel.hidden = true;
      this.renderConsent();
      return `${failure.message} Start a new session to continue. Check any previous uncertain outcome before requesting an action again.`;
    }
    return errorText(failure);
  }
  private renderConsent() {
    this.status.dataset.state = "";
    this.controls.replaceChildren();
    this.composer.hidden = !this.session;
    if (this.session) {
      this.status.textContent = `${this.session.mode === "guide" ? "Guide mode" : "Do it for me · you approve changes; final steps stay yours"} · session expires ${new Date(this.session.expires_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
      return;
    }
    this.status.textContent = "";
    const card = el("div", "card consent");
    card.setAttribute("role", "group");
    card.setAttribute("aria-labelledby", "ami-consent-title");
    const head = el("div", "card-head");
    const mark = el("span", "card-mark");
    mark.append(amiSvg("wave", 34));
    const title = el("p", "card-title", "Hi, I’m Ami");
    title.id = "ami-consent-title";
    const dismiss = this.button("", "icon-button", () => this.close());
    dismiss.setAttribute("aria-label", "Close assistant");
    dismiss.innerHTML =
      '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    head.append(mark, title, dismiss);
    card.append(
      head,
      el(
        "p",
        "small",
        "I answer from this business’s published knowledge and a redacted view of this page. I can’t see other tabs or your passwords, and I can be wrong, so check the sources.",
      ),
    );
    const modes = el("fieldset", "modes");
    modes.append(el("legend", "", "How should I help?"));
    let selected: "guide" | "act" = this.preferredMode === "act" && this.durable ? "act" : "guide";
    for (const [value, label, hint] of [
      ["guide", "Guide me", "I point at each step and you do it."],
      ["act", "Do it for me", "I do the steps; you approve changes."],
    ] as const) {
      const option = el("label", "mode");
      const radio = el("input");
      radio.type = "radio";
      radio.name = "ami-mode";
      radio.value = value;
      radio.checked = value === selected;
      if (value === "act" && !this.durable) radio.disabled = true;
      radio.addEventListener("change", () => {
        if (radio.checked) selected = value;
      });
      const text = el("span", "mode-text");
      text.append(el("strong", "", label), el("span", "", hint));
      option.append(radio, text);
      modes.append(option);
    }
    const label = el("label", "agree");
    const consent = el("input");
    consent.type = "checkbox";
    label.append(
      consent,
      el(
        "span",
        "",
        "I agree to share the pages I visit in this app with this business’s configured AI provider. In Do it for me mode I review changes before they are saved and press anything irreversible myself.",
      ),
    );
    const start = this.button("Start", "primary", () => void this.start(selected, consent.checked));
    start.disabled = true;
    consent.addEventListener("change", () => {
      start.disabled = !consent.checked;
    });
    card.append(modes, label, start);
    this.controls.append(card);
  }
  private async start(mode: "guide" | "act", consent: boolean) {
    if (this.busy || !consent) return;
    this.busy = true;
    this.setError("");
    try {
      this.session = await this.api.start(mode, consent, this.identity);
      this.execution = null;
      this.executionId = null;
      this.consumed = [];
      this.pending = undefined;
      const saved = this.save();
      if (mode === "act" && !saved) {
        this.durable = false;
        this.session = null;
        this.setError(
          "Browser session storage is unavailable. Select Guide me and consent again to receive guidance; action mode requires durable duplicate protection.",
        );
      }
      this.renderConsent();
      if (this.session) this.input.focus();
    } catch (failure) {
      this.setError(this.failure(failure));
    } finally {
      this.busy = false;
    }
  }
  /** The turn the current execution renders into; earlier turns collapse into history. */
  private currentTurn(): HTMLElement {
    const existing = this.log.querySelector<HTMLElement>(":scope > .turn.current");
    if (existing) return existing;
    const turn = el("div", "turn current");
    this.log.append(turn);
    return turn;
  }
  private async submit() {
    const stuck = this.stalledExecution();
    if (
      this.busy ||
      !this.session ||
      (this.execution && !TERMINAL.has(this.execution.status) && !stuck)
    )
      return;
    const message = this.input.value.trim();
    if (!message) return;
    if (this.pending && this.pending.message !== message) {
      this.setError("Retry the previous request first; its submission outcome is still uncertain.");
      return;
    }
    this.busy = true;
    this.send.disabled = true;
    this.setError("");
    // A guide whose next step couldn't be planned gives way to the new request.
    if (stuck) await this.abandon(stuck);
    this.status.textContent = "Submitting your request…";
    this.pending ??= {
      idempotency_key: crypto.randomUUID(),
      message,
      observation: this.surface.snapshot(),
    };
    this.save();
    try {
      const execution = await this.api.task(
        this.session.session_id,
        message,
        this.pending.observation,
        this.pending.idempotency_key,
      );
      this.pending = undefined;
      this.executionId = execution.id;
      this.save();
      this.log.querySelectorAll(":scope > .turn.current").forEach((turn) => {
        turn.classList.replace("current", "past");
      });
      this.log.classList.remove("show-past");
      this.currentTurn().append(el("p", "line user", message));
      this.task = message;
      this.updateEarlier();
      this.input.value = "";
      this.input.style.height = "";
      this.signature = "";
      this.accept(execution);
      this.schedule();
    } catch (failure) {
      this.status.textContent = "Request submission is uncertain. Retry the same request.";
      this.setError(
        `${this.failure(failure)} Retry Send to recover this same request without creating a duplicate.`,
      );
    } finally {
      this.busy = false;
      this.send.disabled = !!this.execution && !TERMINAL.has(this.execution.status);
    }
  }
  private accept(execution: PilotExecution) {
    this.execution = execution;
    this.executionId = execution.id;
    this.save();
    const signature = JSON.stringify(execution);
    if (signature !== this.signature) {
      this.signature = signature;
      this.renderExecution();
    }
    this.cancel.hidden = TERMINAL.has(execution.status);
    // After syncGuide, which drops a stalled replan once a newer plan arrives.
    this.syncGuide();
    this.send.disabled = !TERMINAL.has(execution.status) && !this.stalledExecution();
  }
  /** The guided task stuck on a failed replan, if it is the current one: a new request may replace it. */
  private stalledExecution(): string | null {
    const execution = this.execution;
    return this.stalled &&
      execution?.id === this.stalled.executionId &&
      !TERMINAL.has(execution.status)
      ? execution.id
      : null;
  }
  /** Stops a stuck guided task so a new request can start. */
  private async abandon(executionId: string) {
    this.stalled = null;
    this.stopped.add(executionId);
    try {
      if (this.session) this.accept(await this.api.cancel(this.session.session_id, executionId));
    } catch {
      /* the new request goes ahead either way */
    }
  }
  private renderExecution() {
    const execution = this.execution;
    if (!execution) return;
    const labels: Record<PilotExecution["status"], string> = {
      queued: "Getting started…",
      planning: "Thinking…",
      waiting_approval: "Needs your OK",
      awaiting_surface: "Working on this page",
      verifying: "Checking the result",
      waiting_user: "Your turn",
      guiding: "Guiding you",
      succeeded: "Done",
      failed: "Couldn’t finish this",
      cancelled: "Stopped",
      needs_assistance: "Please check the page",
      declined: "Not something I can do here",
      handed_back: "Left the final step to you",
    };
    this.status.textContent = labels[execution.status];
    this.status.dataset.state = execution.status;
    const turn = this.currentTurn();
    turn.querySelectorAll("[data-execution]").forEach((node) => node.remove());
    const history = el("div", "answer");
    history.dataset.execution = "true";
    if (execution.summary) history.append(rich("p", "line agent", execution.summary, true));
    if (execution.status === "needs_assistance")
      history.append(
        el(
          "p",
          "line note",
          "Check the website before trying again. This action will not be repeated automatically.",
        ),
      );
    const notes: Record<string, string> = {
      queued: "Request received.",
      planning: "Reading the page and published guidance.",
      approval_required: "A page change is ready for you to review.",
      approval: "Your decision was recorded.",
      dispatch: "The step was sent to this page.",
      verified: "The expected result was checked on this page.",
      recovery: "Reconnected. Checking the page without repeating the action.",
      guidance: "Preparing to highlight a control on the page.",
      observation: "Reading the current page.",
      cancelled: "Request stopped.",
      succeeded: "Request completed.",
      auto_approved: "A routine step ran without changing anything durable.",
      handoff: "Everything is ready. The final press is yours.",
      declined: "Declined; nothing was changed.",
      handed_back: "Stopped before the final step; nothing irreversible was pressed.",
      page_changed: "The page changed; planning from the new page.",
    };
    if (execution.events.length) {
      const activity = el("details", "pilot-activity steps");
      activity.append(el("summary", "", "Show steps"));
      const list = el("ol", "steps-list");
      for (const event of execution.events.slice(-20))
        list.append(el("li", "line note", notes[event.type] ?? event.message));
      activity.append(list);
      history.append(activity);
    }
    if (execution.citations.length) {
      const sources = el("ol", "pilot-sources");
      sources.setAttribute("aria-label", "Answer sources");
      for (const [index, source] of execution.citations.entries()) {
        const item = el("li");
        const citation = el("details", "chip");
        const heading = el("summary");
        heading.append(
          el("strong", "", `${index + 1}. ${source.title}`),
          el("span", "pilot-meta", ` \u00b7 ${source.location}`),
        );
        citation.append(heading, el("blockquote", "", source.quote));
        if (source.url && /^https?:\/\//.test(source.url)) {
          const link = el("a", "", "Open source");
          link.href = source.url;
          link.target = "_blank";
          link.rel = "noreferrer";
          citation.append(link);
        }
        const reference = el("details");
        reference.append(
          el("summary", "pilot-meta", "Source reference"),
          el(
            "p",
            "pilot-meta",
            `Document ${source.document_id} / version ${source.version_id} / chunk ${source.chunk_id}`,
          ),
        );
        citation.append(reference);
        item.append(citation);
        sources.append(item);
      }
      history.append(sources);
    }
    // Sources sit under the answer, steps last.
    const steps = history.querySelector(":scope > .steps");
    if (steps) history.append(steps);
    if (history.childElementCount) turn.append(history);
    this.updateEarlier();
    this.log.scrollTop = this.log.scrollHeight;
    this.controls.replaceChildren();
    if (execution.status === "waiting_approval" && execution.approval && execution.command) {
      const approval = execution.approval;
      const card = el("div", "card step approval");
      card.setAttribute("role", "group");
      card.setAttribute("aria-label", "Action approval");
      const command = execution.command;
      const target = command.guard_label ?? "this control";
      const description = command.name === "form_input" ? `Fill "${target}"` : `Click "${target}"`;
      card.append(
        el("p", "card-kicker", "Needs your OK"),
        el("p", "card-title", description),
        el("p", "small", "Review this one change before Ami continues."),
      );
      if (command.name === "form_input") {
        const values = el("dl", "pilot-values");
        values.append(el("dt", "", "New value"), el("dd", "", String(command.input.text ?? "")));
        card.append(values);
      }
      if (command.verification)
        card.append(el("p", "small", `Expected result: ${command.verification.value}`));
      const technical = el("details", "pilot-activity");
      technical.append(
        el("summary", "", "Exact action details"),
        el(
          "pre",
          "pilot-parameters",
          JSON.stringify(
            { action: command.name, target: command.guard_label, parameters: command.input },
            null,
            2,
          ),
        ),
      );
      card.append(
        technical,
        el(
          "p",
          "small",
          `Approval expires at ${new Date(approval.expires_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.`,
        ),
      );
      const actions = el("div", "pilot-actions");
      const approve = this.button("Approve", "primary", () => void this.decide("approve"));
      approve.disabled = Date.parse(approval.expires_at) <= Date.now();
      actions.append(
        approve,
        this.button("Not now", "secondary", () => void this.decide("reject")),
      );
      card.append(actions);
      this.controls.append(card);
    }
    if (execution.status === "waiting_user" && execution.command?.kind === "handoff")
      this.renderHandoff(execution.command);
    else if (this.handoff) {
      this.handoff = null;
      this.surface.clearPoint();
    }
    if (this.point && execution.command?.id === this.point.id) this.renderContinue();
    if (this.walk && execution.status === "guiding" && this.walk.executionId === execution.id)
      this.renderGuideStep();
    else if (execution.status === "guiding" && this.stalledExecution() === execution.id)
      this.renderStalled();
  }
  private renderHandoff(command: PilotCommand) {
    if (this.handoff?.id !== command.id) {
      this.handoff = command;
      this.surface.showHandoff(command);
    }
    const target = command.guard_label ?? "the highlighted control";
    const card = el("div", "card step handoff");
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", "Final step");
    card.append(
      el("p", "card-kicker", "Your turn"),
      el("p", "card-title", `This one is yours — press “${target}” when ready.`),
      el(
        "p",
        "small",
        "This can’t be undone, so Ami leaves the final press to you. Everything before it is ready.",
      ),
    );
    const actions = el("div", "pilot-actions");
    actions.append(
      this.button("Done", "primary", () => void this.settleHandoff(command)),
      this.button("Skip", "secondary", () => void this.settleHandoff(command)),
    );
    card.append(actions);
    this.controls.replaceChildren(card);
  }
  private async settleHandoff(command: PilotCommand) {
    if (this.busy || !this.session || !this.executionId) return;
    this.busy = true;
    this.surface.clearPoint();
    this.handoff = null;
    try {
      this.accept(
        await this.api.handoff(
          this.session.session_id,
          this.executionId,
          command.id,
          this.surface.snapshot(),
        ),
      );
    } catch (failure) {
      this.setError(this.failure(failure));
    } finally {
      this.busy = false;
    }
  }
  private renderContinue() {
    const card = el("div", "card step guide");
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", "Current step");
    const say = typeof this.point?.input?.say === "string" ? this.point.input.say.trim() : "";
    const footer = el("div", "guide-footer");
    footer.append(
      el("p", "hint", "I’ll continue when you’ve done it"),
      this.button("I’ve done this", "text-button", () => void this.completePoint()),
    );
    card.append(
      el("p", "card-kicker", "Your turn"),
      rich("p", "say", say || "Follow the highlighted step on the page."),
      footer,
    );
    this.controls.replaceChildren(card);
    this.status.textContent = "Your turn";
  }
  private async decide(decision: "approve" | "reject") {
    const execution = this.execution;
    if (this.busy || !execution?.approval || !this.session) return;
    this.busy = true;
    this.setError("");
    try {
      this.accept(
        await this.api.decide(
          this.session.session_id,
          execution.id,
          execution.approval.id,
          execution.approval.action_digest,
          decision,
        ),
      );
      this.schedule();
    } catch (failure) {
      this.setError(this.failure(failure));
    } finally {
      this.busy = false;
    }
  }
  private schedule() {
    clearTimeout(this.timer);
    // Only poll while the server is working; a guide plan is walked locally without polling.
    if (
      this.execution &&
      !TERMINAL.has(this.execution.status) &&
      this.execution.status !== "guiding"
    )
      this.timer = setTimeout(() => void this.poll(), 1000);
  }
  private async poll() {
    if (!this.session || !this.executionId || this.working) return;
    this.working = true;
    try {
      this.accept(await this.api.execution(this.session.session_id, this.executionId));
      const command = this.execution?.command;
      if (
        command &&
        !this.point &&
        (this.execution?.status === "awaiting_surface" ||
          (this.execution?.status === "verifying" && command.kind === "read"))
      ) {
        await this.run(command);
      }
    } catch (failure) {
      this.setError(
        `${this.failure(failure)} Waiting to reconnect; actions are never replayed automatically.`,
      );
    } finally {
      this.working = false;
      this.schedule();
    }
  }
  private async run(command: PilotCommand) {
    if (!this.session || !this.executionId) return;
    if (this.consumed.includes(command.id)) return;
    this.consumed.push(command.id);
    const saved = this.save();
    if (command.kind === "action" && (!saved || this.session.mode !== "act")) {
      this.setError(
        "This action was not executed because its one-time record could not be stored safely.",
      );
      this.accept(await this.api.cancel(this.session.session_id, this.executionId));
      return;
    }
    if (command.kind === "handoff") return;
    const claimed = await this.api.claim(this.session.session_id, this.executionId, command.id);
    if (this.stopped.has(this.executionId)) return;
    // A navigation may unload this page before the result is posted. The claim is recorded,
    // so after reload resume() re-observes and the backend verifies it; it is never replayed.
    this.dispatching = true;
    this.leaving = false;
    const leave = () => {
      this.leaving = true;
    };
    addEventListener("beforeunload", leave, { once: true });
    addEventListener("pagehide", leave, { once: true });
    let result;
    try {
      result = await this.surface.executePilot(claimed);
      // A click that submits a form or follows a link starts unloading within a few ms.
      if (claimed.kind === "action") await new Promise((resolve) => setTimeout(resolve, 150));
      // Single-page apps save with fetch and then re-render: wait for that to finish.
      if (claimed.kind === "action" && !this.leaving) await this.activity.idle();
    } finally {
      this.dispatching = false;
    }
    // The next page reports this claimed step through resume(); posting now would verify the
    // outcome against the page that is going away.
    if (this.leaving || (claimed.name === "navigate" && result.ok)) return;
    if (claimed.kind === "point" && result.ok) {
      this.point = claimed;
      this.renderContinue();
      return;
    }
    const observation = result.ok ? await this.observeOutcome(claimed) : this.surface.snapshot();
    if (this.leaving) return;
    this.accept(
      await this.api.result(
        this.session.session_id,
        this.executionId,
        command.id,
        result.ok,
        observation,
        `result:${command.id}`,
        result.error,
      ),
    );
  }
  private async observeOutcome(command: PilotCommand): Promise<PageObservation> {
    const expected = command.verification;
    let observation = this.surface.snapshot();
    if (!expected) return observation;
    const matches = (value: PageObservation) =>
      expected.kind === "text_present"
        ? // Same rule as the server: typed field values are not displayed outcomes.
          value.targets
            .reduce(
              (text, target) =>
                // Only the field's rendered value, so a saved title in a heading still counts.
                target.value && target.value.length >= 3
                  ? text.split(`value="${target.value.slice(0, 200)}"`).join("")
                  : text,
              value.text,
            )
            .toLocaleLowerCase()
            .includes(expected.value.toLocaleLowerCase())
        : expected.kind === "url_equals"
          ? [value.url, new URL(value.url).pathname + new URL(value.url).search].includes(
              expected.value,
            ) || new URL(value.url).pathname === expected.value
          : value.targets.some(
              (target) => target.ref === expected.target_ref && target.value === expected.value,
            );
    const deadline = Date.now() + 3000;
    while (!matches(observation) && Date.now() < deadline && !this.leaving) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      observation = this.surface.snapshot();
    }
    return observation;
  }
  private async completePoint() {
    if (this.busy || !this.point || !this.session || !this.executionId) return;
    this.busy = true;
    const command = this.point;
    this.point = null;
    this.surface.clearPoint();
    try {
      this.accept(
        await this.api.result(
          this.session.session_id,
          this.executionId,
          command.id,
          true,
          this.surface.snapshot(),
          `result:${command.id}`,
        ),
      );
      this.schedule();
    } catch (failure) {
      this.setError(this.failure(failure));
    } finally {
      this.busy = false;
    }
  }
  private async resume() {
    if (!this.session || !this.executionId) return;
    // Let the new page render before observing it (single-page apps hydrate after load).
    if (document.readyState !== "complete")
      await new Promise((resolve) => addEventListener("load", resolve, { once: true }));
    await this.activity.idle(300, 4000);
    try {
      this.accept(await this.api.execution(this.session.session_id, this.executionId));
      if (!TERMINAL.has(this.execution!.status) && this.execution!.status !== "guiding")
        this.accept(
          await this.api.observe(
            this.session.session_id,
            this.executionId,
            this.surface.snapshot(),
          ),
        );
      this.schedule();
    } catch (failure) {
      this.setError(`${this.failure(failure)} The previous action will not be repeated.`);
    }
  }
  private async cancelTask() {
    if (!this.session || !this.executionId || this.busy) return;
    this.busy = true;
    this.stopWalk();
    this.stalled = null;
    this.surface.clearPoint();
    this.point = null;
    this.stopped.add(this.executionId);
    try {
      this.accept(await this.api.cancel(this.session.session_id, this.executionId));
      clearTimeout(this.timer);
    } catch (failure) {
      this.setError(this.failure(failure));
    } finally {
      this.busy = false;
    }
  }

  // ---- guide mode: walk the stored plan on this page ------------------------------------------
  private guideKey(executionId: string) {
    return `ami.guide:${executionId}`;
  }
  private readGuideIndex(executionId: string, version: number): number {
    try {
      const value: unknown = JSON.parse(sessionStorage.getItem(this.guideKey(executionId)) ?? "null");
      if (
        value &&
        typeof value === "object" &&
        "version" in value &&
        "index" in value &&
        value.version === version &&
        typeof value.index === "number" &&
        Number.isInteger(value.index)
      )
        return value.index;
    } catch {
      /* optional storage: the server's index is used instead */
    }
    return 0;
  }
  private saveGuideIndex(executionId: string, version: number, index: number) {
    try {
      sessionStorage.setItem(this.guideKey(executionId), JSON.stringify({ version, index }));
    } catch {
      /* optional storage */
    }
  }
  /** Starts (or resumes, after a reload) walking the execution's guide plan; stops when it ends. */
  private syncGuide() {
    const execution = this.execution;
    if (!execution || execution.status !== "guiding" || !execution.guide) {
      if (this.walk) this.stopWalk();
      return;
    }
    const plan = execution.guide;
    if (this.walk?.executionId === execution.id && this.walk.plan.version === plan.version) return;
    // After a failed replan the same plan would lead into the same dead end: it waits for Retry.
    if (this.stalled?.executionId === execution.id && this.stalled.version === plan.version) {
      this.renderStalled();
      return;
    }
    this.stalled = null;
    this.stopWalk();
    const index = Math.max(plan.index, this.readGuideIndex(execution.id, plan.version));
    this.walk = {
      executionId: execution.id,
      plan,
      index,
      pointed: -1,
      attempt: 0,
      backtracks: new Map(),
      resume: null,
      reviewing: null,
      furthest: 0,
      note: null,
      reported: Promise.resolve(),
    };
    void this.walkStep();
  }
  private stopWalk() {
    this.stopDrag();
    if (!this.walk) return;
    this.walk = null;
    this.surface.clearPoint();
  }
  private stopDrag() {
    this.drag?.stop();
    this.drag = null;
  }
  /** Finds the current step's target (waiting while it renders) and points at it. */
  private async walkStep(): Promise<void> {
    const walk = this.walk;
    if (!walk) return;
    this.stopDrag();
    const attempt = ++walk.attempt;
    const live = () => this.walk === walk && walk.attempt === attempt;
    if (walk.index >= walk.plan.steps.length)
      // The server checks the page once more before finishing (a plain finish for old servers).
      return this.requestNextChunk(walk);
    const step = walk.plan.steps[walk.index]!;
    const action = actionOf(step);
    walk.pointed = -1;
    this.renderGuideStep();
    // After a navigation or a panel opening, the target can take a moment to render. Meanwhile the
    // ring must not stay on the previous step's target.
    // A drag from a panel the plan opened (a toolbox flyout) that has closed again: reopen it, rather
    // than pointing at a copy of the item already placed elsewhere on the page.
    const reviewing = walk.reviewing === walk.index;
    if (!reviewing && action === "drag" && this.closedReveal(walk, true) !== null) return this.targetMissing(walk, step);
    let element = this.locate(step);
    if (!element) {
      this.surface.clearPoint();
      // The panel it lives in is closed: no point waiting long for it to render by itself.
      const wait = this.closedReveal(walk) !== null ? REVEAL_FIND_MS : FIND_MS;
      element = await this.surface.waitFor(() => this.locate(step), wait, () => !live());
    }
    if (!live()) return;
    if (!element) return this.targetMissing(walk, step);
    const fills = action !== "drag" && action !== "observe";
    if (!reviewing && fills && step.value && this.surface.hasValue(element, step.value)) return this.advanceGuide();
    // A reveal click on something already open (its category selected, its menu expanded) would
    // close it again: when more steps follow, count it as done.
    if (!reviewing && action === "click" && this.alreadyOpen(walk, element)) return this.advanceGuide();
    walk.pointed = walk.index;
    if (action === "drag") return this.pointDrag(walk, step, element);
    this.pointer.show(element, this.instruction(walk, step), {
      watch: action === "observe" ? false : action === "edit" ? "edit" : "act",
      name: step.target.label,
    });
    // A click that loads a new page may unload before onDone fires: record the progress now.
    if (fills && action !== "edit" && !element.matches("input, select, textarea")) {
      const index = walk.index;
      element.addEventListener(
        "click",
        () => {
          if (this.walk === walk && walk.index === index)
            this.saveGuideIndex(walk.executionId, walk.plan.version, index + 1);
        },
        { capture: true, once: true },
      );
    }
  }
  /** The element reports itself open (expanded, selected, current) and the next step's target is visible. */
  private alreadyOpen(walk: GuideWalk, element: Element): boolean {
    // Even when the next target can't be found yet: clicking would close it again, and a missing
    // next target replans instead of coming back here (targetMissing).
    return isOpen(element) && walk.index + 1 < walk.plan.steps.length;
  }
  /** A step's element; for a drag, the item to drag, never a copy already in its destination. */
  private locate(step: GuideStep): Element | null {
    // Twins (two "A" dropdowns): the one in the block the visitor just placed is "the new one".
    const mine = this.placed && this.placed.task === this.walk?.executionId ? this.placed.element : null;
    const placed = mine?.isConnected ? mine : null;
    const prefer = placed ? (candidate: Element) => placed.contains(candidate) : undefined;
    const element = this.surface.findGuideTarget(step, { prefer });
    if (!element || actionOf(step) !== "drag" || !step.drop) return element;
    const drop = this.surface.findDropTarget(step.drop, element);
    if (!drop || !(drop.contains(element) || element.contains(drop))) return element;
    return this.surface.findGuideTarget(step, {
      prefer,
      exclude: (candidate) => drop.contains(candidate) || candidate.contains(drop),
    });
  }
  /** The bubble's text: a one-off note for this step, or its instruction (plus the value to enter). */
  private instruction(walk: GuideWalk, step: GuideStep): string {
    if (walk.note?.index === walk.index) return walk.note.text;
    const action = actionOf(step);
    const value = step.value && action !== "drag" && action !== "observe" ? step.value : "";
    return value && !step.say.toLowerCase().includes(value.toLowerCase())
      ? `${step.say} “${value}”`
      : step.say;
  }
  /** Rings the item and its destination, then waits for the item to land there. */
  private pointDrag(walk: GuideWalk, step: GuideStep, source: Element) {
    const index = walk.index;
    const live = () => this.walk === walk && walk.index === index;
    const findDrop = (item: Element) =>
      step.drop ? this.surface.findDropTarget(step.drop, item) : null;
    const names = { source: step.target.label, drop: step.drop?.label };
    const drag = new DragWatch(source, findDrop(source), {
      matching: (root) => this.surface.namedLike(step.target.label, root),
      findDrop,
      onDone: (placed) => {
        if (!live()) return;
        this.placed = placed ? { task: walk.executionId, element: placed } : null;
        this.advanceGuide();
      },
      onLoose: (loose) => {
        if (!live()) return;
        // Dropped beside the destination: say where it goes, and follow the loose copy.
        const where = step.drop ? `**${plainLabel(step.drop.label)}**` : "the highlighted area";
        walk.note = { index, text: `Almost! Drop it inside ${where} so it snaps in.` };
        drag.retarget(loose);
        walk.pointed = index;
        this.pointer.showDrag(loose, drag.destination(), walk.note.text, names);
        this.renderGuideStep();
      },
      onMiss: () => {
        if (live() && !this.pointer.targetRect()) this.targetLost();
      },
    });
    this.drag = drag;
    this.pointer.showDrag(source, drag.destination(), this.instruction(walk, step), names);
  }
  /**
   * The pointed target vanished or collapsed (a panel closed). Mid-drag that is expected and the drop
   * check decides; otherwise look for it again, then step back or replan (targetMissing).
   */
  private targetLost() {
    const walk = this.walk;
    if (!walk) {
      this.surface.clearPoint();
      return;
    }
    if (walk.pointed !== walk.index || this.drag?.busy) return;
    void this.walkStep();
  }
  /**
   * A step's target isn't on the page. When the step before it was a click that can be done again
   * (a toolbox category or menu that closed), send the visitor back there; otherwise replan.
   */
  private targetMissing(walk: GuideWalk, step: GuideStep): Promise<void> | void {
    // Nothing to point at for a look-and-see step: the card still says what to notice.
    if (actionOf(step) === "observe") return;
    // Looking back at a done step whose target has changed or closed: the card is enough.
    if (walk.reviewing === walk.index) return;
    const used = walk.backtracks.get(walk.index) ?? 0;
    const back = used < MAX_BACKTRACKS ? this.closedReveal(walk) : null;
    if (back !== null) {
      const reveal = walk.plan.steps[back]!;
      walk.backtracks.set(walk.index, used + 1);
      // A panel that closed after a later step (a drag closes the toolbox flyout): reopen it, then
      // come straight back here instead of redoing the steps in between.
      walk.resume = back < walk.index - 1 ? walk.index : null;
      walk.index = back;
      walk.note = { index: back, text: `Open **${plainLabel(reveal.target.label)}** again` };
      return this.walkStep();
    }
    return this.replanGuide("not_found");
  }
  /**
   * The step that opened the panel a missing target lives in, when that panel is closed now: the
   * step just before (any click), or the nearest earlier click on a control with an open state (a
   * toolbox category, a tab, a menu button); with opensOnly, always such a control. Null when it is open (clicking would close it: the
   * plan is wrong, so replan) or there is none.
   */
  private closedReveal(walk: GuideWalk, opensOnly = false): number | null {
    for (let i = walk.index - 1; i >= 0; i--) {
      const step = walk.plan.steps[i]!;
      if (actionOf(step) !== "click") continue;
      const element = this.surface.findGuideTarget(step);
      const opens = !!element && (element.hasAttribute("aria-expanded") || element.hasAttribute("aria-selected"));
      // Earlier clicks that open nothing (a value field, a button), or whose target changed since,
      // are skipped: keep looking for the category or menu that opened the panel.
      if ((opensOnly || i < walk.index - 1) && !opens) continue;
      if (!element) return null;
      return isOpen(element) ? null : i;
    }
    return null;
  }
  /** Back: show the step before this one again (in this part of the task), without undoing anything. */
  private guideBack() {
    const walk = this.walk;
    if (!walk || walk.index === 0) return;
    this.stopDrag();
    walk.index -= 1;
    walk.reviewing = walk.index;
    walk.resume = null;
    walk.note = null;
    walk.pointed = -1;
    void this.walkStep();
  }
  /**
   * "I've done this": look at the page first. When it shows the step done (the item landed, the
   * value is set, the panel is open), move on. When the page can't tell, Ami reads the screen and
   * plans from there: the next step if it's done, this one again if not.
   */
  private confirmDone() {
    const walk = this.walk;
    const step = walk?.plan.steps[walk.index];
    if (!walk || !step) return;
    const action = actionOf(step);
    const element = this.surface.findGuideTarget(step);
    const seen =
      action === "drag"
        ? !!this.drag?.landed()
        : step.value && action !== "observe"
          ? !!element && this.surface.hasValue(element, step.value)
          : action === "click"
            ? !!element && isOpen(element)
            : action === "observe";
    if (seen) return this.advanceGuide();
    return this.replanGuide("check");
  }
  /** Next: forward through steps already shown, up to the newest one; never ahead of it. */
  private guideNext() {
    const walk = this.walk;
    if (!walk || walk.index >= walk.furthest) return;
    this.stopDrag();
    walk.index += 1;
    walk.reviewing = walk.index < walk.furthest ? walk.index : null;
    walk.note = null;
    walk.pointed = -1;
    void this.walkStep();
  }
  /** The visitor did the current step: report it in the background and point at the next one. */
  private advanceGuide(chosen = false) {
    const walk = this.walk;
    if (!walk || !this.session) return;
    this.stopDrag();
    const done = walk.index;
    walk.index = walk.resume !== null && done < walk.resume ? walk.resume : done + 1;
    walk.resume = null;
    walk.reviewing = null;
    walk.furthest = Math.max(walk.furthest, walk.index);
    walk.pointed = -1;
    if (walk.note && walk.note.index < walk.index) walk.note = null;
    this.saveGuideIndex(walk.executionId, walk.plan.version, walk.index);
    walk.reported = this.api
      .guideStepDone(this.session.session_id, walk.executionId, done, walk.plan.version, chosen)
      .catch(() => undefined);
    void this.walkStep();
  }
  private async finishGuide() {
    const walk = this.walk;
    if (!walk || !this.session) return;
    this.stopWalk();
    try {
      sessionStorage.removeItem(this.guideKey(walk.executionId));
    } catch {
      /* optional storage */
    }
    try {
      this.accept(await this.api.guideFinished(this.session.session_id, walk.executionId));
    } catch (failure) {
      this.setError(this.failure(failure));
    }
  }
  /** The chunk is done and the task goes on: plan the next steps from the page as it is now. */
  private async requestNextChunk(walk: GuideWalk) {
    this.renderPlanning(walk.plan.continues ? "Planning the next step…" : "Checking your work…");
    // The last step_done must land first, or it could move the next plan's progress on.
    await Promise.race([walk.reported, sleep(2000)]);
    if (this.walk !== walk) return;
    return this.replanGuide("continue");
  }
  /**
   * Asks for a new plan from this page (one model call): a target is missing ("not_found") or the
   * chunk is done ("continue"). On failure the task stays put with a Retry button, polling resumes
   * (the request may have reached the server) and Send works again.
   */
  private async replanGuide(reason: GuideReplanReason, retry?: StalledReplan) {
    const walk = this.walk;
    const request: StalledReplan | null =
      retry ??
      (walk && {
        executionId: walk.executionId,
        version: walk.plan.version,
        index: reason === "continue" ? walk.plan.steps.length : walk.index,
        reason,
        detail: "",
      });
    if (!request || !this.session) return;
    this.stopWalk();
    this.stalled = null;
    clearTimeout(this.timer);
    this.renderPlanning(
      request.reason === "continue"
        ? "Planning the next step…"
        : request.reason === "check"
          ? "Checking your screen…"
          : "Finding the next step…",
    );
    this.send.disabled = true;
    try {
      this.accept(
        await this.api.guideReplan(
          this.session.session_id,
          request.executionId,
          request.index,
          request.version,
          this.surface.snapshot(),
          request.reason,
        ),
      );
      this.schedule();
    } catch (failure) {
      const detail = this.failure(failure);
      // A 401/403 ended the session: failure() already reset the panel.
      if (!this.session) return this.setError(detail);
      this.stalled = { ...request, detail };
      this.renderStalled();
      this.send.disabled = false;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => void this.poll(), 1000);
    }
  }
  /** The card shown while the next plan is being made. */
  private renderPlanning(text: string) {
    const card = el("div", "card step guide");
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", "Next step");
    card.append(el("p", "card-kicker", "Next"), el("p", "small", text));
    this.controls.replaceChildren(card);
    this.status.textContent = text;
    this.status.dataset.state = "planning";
  }
  private renderStalled() {
    const stalled = this.stalled;
    if (!stalled) return;
    const card = el("div", "card step guide");
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", "Next step");
    card.append(el("p", "say", "Couldn’t plan the next step — try again"));
    if (stalled.detail) card.append(el("p", "small", stalled.detail));
    const actions = el("div", "pilot-actions");
    actions.append(
      this.button("Retry", "primary", () => void this.replanGuide(stalled.reason, stalled)),
    );
    card.append(actions);
    this.controls.replaceChildren(card);
    this.status.textContent = "Couldn’t plan the next step";
    this.status.dataset.state = "needs_assistance";
  }
  private renderGuideStep() {
    const walk = this.walk;
    const step = walk?.plan.steps[walk.index];
    if (!walk || !step) return;
    const action = actionOf(step);
    const total = walk.plan.steps.length;
    const label = `Step ${walk.index + 1} of ${total}`;
    const card = el("div", "card step guide");
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", "Current step");
    card.append(el("p", "card-kicker", label));
    // A chunk's message introduces it. On a last chunk (continues: false) without its own recap the
    // message is the closing recap instead, shown as the answer when the visitor finishes.
    if (walk.index === 0 && walk.plan.message && (walk.plan.continues !== false || walk.plan.recap))
      card.append(rich("p", "small", walk.plan.message));
    const note = walk.note?.index === walk.index ? walk.note.text : "";
    card.append(rich("p", "say", note || step.say));
    if (step.why) card.append(rich("p", "why", step.why));
    if (step.value && action !== "drag" && action !== "observe") {
      const values = el("dl", "pilot-values");
      values.append(el("dt", "", "Value"), el("dd", "", step.value));
      card.append(values);
    }
    const footer = el("div", "guide-footer");
    footer.append(
      el(
        "p",
        "hint",
        walk.index < walk.furthest
          ? "Looking back at a step you’ve done"
          : action === "observe"
            ? "Take a look, then carry on"
            : action === "drag"
              ? "I’ll move on when it snaps into place"
              : action === "edit"
                ? "I’ll move on when you pause"
                : "I’ll move on when you’ve done it",
      ),
    );
    // Back and Next browse the steps already shown; the newest step moves on when it's done (or with
    // "I've done this"), never by jumping ahead to a step planned but not reached.
    const nav = el("div", "guide-nav");
    if (walk.index > 0) {
      const back = this.button("Back", "secondary", () => this.guideBack());
      back.setAttribute("aria-label", "Previous step");
      nav.append(back);
    }
    if (walk.index < walk.furthest) {
      const next = this.button("Next", "primary", () => this.guideNext());
      next.setAttribute("aria-label", "Next step");
      nav.append(next);
    } else nav.append(this.button("I’ve done this", "text-button", () => this.confirmDone()));
    footer.append(nav);
    card.append(footer);
    this.controls.replaceChildren(card);
    this.status.textContent = label;
    this.status.dataset.state = "guiding";
  }
}
