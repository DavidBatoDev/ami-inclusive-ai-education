import { createPilotClient, SaasApiError } from "./vendor/api-client";
import type {
  PilotCommand,
  PilotExecution,
  PilotSession,
  PageObservation,
} from "./vendor/contracts";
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
  private readonly status = el("p", "status");
  private readonly controls = el("div", "pilot-controls");
  private readonly composer = el("form", "composer");
  private readonly input = el("textarea");
  private readonly send = el("button", "primary", "Send");
  private readonly alert = el("p", "line error");
  private readonly cancel = el("button", "ghost", "Cancel task");

  constructor(config: PilotConfig, host: HTMLElement) {
    this.identity = config.identity ?? null;
    this.root = host.attachShadow({ mode: "open" });
    const style = el("style");
    style.textContent = STYLES + PILOT_STYLES;
    this.root.append(style);
    this.pointer = new Pointer(this.root);
    // The visitor did the highlighted step themselves: continue without waiting for the button.
    this.pointer.onDone = () => { if (this.point) void this.completePoint(); };
    this.surface = new PageSurface(
      document,
      (node) => host === node || host.contains(node),
      this.pointer,
    );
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
      (node) => host === node || host.contains(node),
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
    this.build();
    this.visibility();
    this.renderConsent();
    if (this.pending) this.input.value = this.pending.message;
    if (this.session && this.executionId) void this.resume();
    this.watchRoutes();
    this.followModals(host);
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
    if (TERMINAL.has(this.execution.status)) return;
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
  private build() {
    this.launcher.type = "button";
    this.launcher.setAttribute("aria-label", "Open Ami website assistant");
    this.launcher.setAttribute("aria-controls", "ami-pilot-panel");
    this.launcher.append(amiSvg("wave", 40));
    this.launcher.addEventListener("click", () => {
      this.open = true;
      this.visibility();
      this.save();
      this.input.focus();
    });
    this.panel.id = "ami-pilot-panel";
    this.panel.setAttribute("aria-label", "Ami website assistant");
    const header = el("header", "header");
    header.append(
      el("span", "dot"),
      el("h2", "title", "Ami"),
      this.button("New session", "ghost", () => void this.newSession()),
      this.button("Close", "ghost", () => {
        this.open = false;
        this.visibility();
        this.save();
        this.launcher.focus();
      }),
    );
    this.log.setAttribute("role", "log");
    this.log.setAttribute("aria-live", "polite");
    this.log.setAttribute("aria-relevant", "additions text");
    this.status.setAttribute("role", "status");
    this.alert.setAttribute("role", "alert");
    this.alert.classList.add("pilot-alert");
    this.input.rows = 2;
    this.input.maxLength = 8000;
    this.input.required = true;
    this.input.placeholder = "Ask about this website…";
    this.input.setAttribute("aria-label", "Your request");
    this.send.type = "submit";
    this.composer.append(this.input, this.send);
    this.composer.addEventListener("submit", (event) => {
      event.preventDefault();
      void this.submit();
    });
    this.cancel.type = "button";
    this.cancel.hidden = true;
    this.cancel.addEventListener("click", () => void this.cancelTask());
    this.panel.append(
      header,
      this.log,
      this.status,
      this.alert,
      this.controls,
      this.cancel,
      this.composer,
    );
    this.panel.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        this.open = false;
        this.visibility();
        this.save();
        this.launcher.focus();
      }
    });
    this.root.append(this.launcher, this.panel);
  }
  private visibility() {
    // Ami follows the visitor's cursor while the panel is open.
    this.pointer.setCompanion(this.open);
    this.panel.hidden = !this.open;
    this.launcher.hidden = this.open;
    this.launcher.setAttribute("aria-expanded", String(this.open));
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
      this.state.clear();
      this.surface.clearPoint();
      this.point = null;
      this.session = null;
      this.execution = null;
      this.executionId = null;
      this.pending = undefined;
      this.consumed = [];
      this.log.replaceChildren();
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
  }
  private failure(failure: unknown): string {
    if (failure instanceof SaasApiError && [401, 403].includes(failure.status)) {
      clearTimeout(this.timer);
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
      this.status.textContent = `${this.session.mode === "guide" ? "Guide mode" : "Action mode · you approve changes; final steps stay yours"} · session expires ${new Date(this.session.expires_at).toLocaleTimeString()}`;
      return;
    }
    const card = el("div", "card consent");
    card.append(
      el("p", "", "Your guide to this website"),
      el(
        "p",
        "small",
        "Ami uses published business knowledge and a redacted view of the current page. It cannot access private business knowledge, other tabs, or your passwords. AI answers can be mistaken; review sources and action details.",
      ),
    );
    const mode = el("select");
    mode.setAttribute("aria-label", "Assistant mode");
    for (const [value, label] of [
      ["guide", "Guide me — I perform the steps"],
      ["act", "Do it for me — I approve changes"],
    ]) {
      const option = el("option", "", label);
      option.value = value!;
      if (value === "act" && !this.durable) option.disabled = true;
      mode.append(option);
    }
    const label = el("label");
    const consent = el("input");
    consent.type = "checkbox";
    label.append(
      consent,
      el(
        "span",
        "",
        "I agree to share the pages I visit in this app with this business’s configured AI provider. In action mode I review changes before they are saved and press anything irreversible myself.",
      ),
    );
    const start = this.button(
      "Start assistant",
      "primary",
      () => void this.start(mode.value as "guide" | "act", consent.checked),
    );
    start.disabled = true;
    consent.addEventListener("change", () => {
      start.disabled = !consent.checked;
    });
    card.append(mode, label, start);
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
    } catch (failure) {
      this.setError(this.failure(failure));
    } finally {
      this.busy = false;
    }
  }
  private async submit() {
    if (this.busy || !this.session || (this.execution && !TERMINAL.has(this.execution.status)))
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
      this.log.replaceChildren(el("p", "line user", message));
      this.input.value = "";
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
    this.send.disabled = !TERMINAL.has(execution.status);
  }
  private renderExecution() {
    const execution = this.execution;
    if (!execution) return;
    const labels: Record<PilotExecution["status"], string> = {
      queued: "Getting started",
      planning: "Working on your request",
      waiting_approval: "Waiting for your approval",
      awaiting_surface: "Ready on this page",
      verifying: "Checking the result",
      waiting_user: "Your turn: press the highlighted control",
      succeeded: "Completed",
      failed: "Could not complete this request",
      cancelled: "Cancelled",
      needs_assistance: "Please check the page",
      declined: "Not something I can do here",
      handed_back: "Left the final step to you",
    };
    this.status.textContent = labels[execution.status];
    this.status.dataset.state = execution.status;
    this.log.querySelectorAll("[data-execution]").forEach((node) => node.remove());
    const history = el("div");
    history.dataset.execution = "true";
    if (execution.summary) history.append(el("p", "line agent", execution.summary));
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
      const activity = el("details", "pilot-activity");
      activity.append(el("summary", "", "Activity"));
      for (const event of execution.events.slice(-20))
        activity.append(el("p", "line note", notes[event.type] ?? event.message));
      history.append(activity);
    }
    if (execution.citations.length) {
      const sources = el("ol", "pilot-sources");
      sources.setAttribute("aria-label", "Answer sources");
      for (const [index, source] of execution.citations.entries()) {
        const item = el("li");
        const citation = el("details");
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
    this.log.append(history);
    this.log.scrollTop = this.log.scrollHeight;
    this.controls.replaceChildren();
    if (execution.status === "waiting_approval" && execution.approval && execution.command) {
      const approval = execution.approval;
      const card = el("div", "card");
      card.setAttribute("role", "group");
      card.setAttribute("aria-label", "Action approval");
      const command = execution.command;
      const target = command.guard_label ?? "this control";
      const description = command.name === "form_input" ? `Fill "${target}"` : `Click "${target}"`;
      card.append(
        el("p", "", description),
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
      const approve = this.button("Approve action", "primary", () => void this.decide("approve"));
      approve.disabled = Date.parse(approval.expires_at) <= Date.now();
      actions.append(
        approve,
        this.button("Reject action", "secondary", () => void this.decide("reject")),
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
  }
  private renderHandoff(command: PilotCommand) {
    if (this.handoff?.id !== command.id) {
      this.handoff = command;
      this.surface.showHandoff(command);
    }
    const target = command.guard_label ?? "the highlighted control";
    const card = el("div", "card");
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", "Final step");
    card.append(
      el("p", "", `Press “${target}” when you’re ready.`),
      el(
        "p",
        "small",
        "This can’t be undone, so Ami leaves the final press to you. Everything before it is ready.",
      ),
    );
    const actions = el("div", "pilot-actions");
    actions.append(
      this.button("I pressed it", "primary", () => void this.settleHandoff(command)),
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
    const card = el("div", "card");
    const say = typeof this.point?.input?.say === "string" ? this.point.input.say.trim() : "";
    card.append(
      el("p", "", say || "Follow the highlighted step on the page, then continue."),
      ...(say ? [el("p", "hint", "Do this on the page, then continue.")] : []),
      this.button("I’ve completed this step", "primary", () => void this.completePoint()),
    );
    this.controls.replaceChildren(card);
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
    if (this.execution && !TERMINAL.has(this.execution.status))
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
      if (!TERMINAL.has(this.execution!.status))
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
}
