import type {
  PointMessage,
  Surface,
  SurfaceCall,
  SurfaceContent,
  SurfaceInfo,
  SurfaceResult,
  TargetInfo,
} from "./vendor/agent";
import type { GuideStep, GuideTarget, PageObservation, PilotCommand } from "./vendor/contracts";
import { isInteractive, isPassword, isSensitive, nameOf, roleOf } from "./accessible";
import {
  EXACT_LABEL_SCORE,
  MIN_LABEL_SCORE,
  labelMatch,
  labelWords,
  sameLabel,
} from "./label-match";
import { inClosedPanel } from "./visibility";

/** The browser toolset's documented ceiling for one read. */
const MAX_READ_CHARS = 50_000;
const MAX_FIND_RESULTS = 20;
const MAX_WAIT_SECONDS = 30;
/** Page authors can exclude a subtree from everything the agent sees. */
const IGNORE_ATTRIBUTE = "data-ami-ignore";
const SKIPPED_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "SVG", "HEAD"]);
const MAY_NAVIGATE = new Set(["left_click", "double_click", "triple_click", "key", "navigate"]);
/** Browsers fire beforeunload within a few milliseconds of a click starting a navigation. */
const NAVIGATION_START_MS = 120;
const NAVIGATION_GIVE_UP_MS = 15_000;
const CHARACTER_KEYS: Record<string, string> = {
  return: "Enter",
  enter: "Enter",
  tab: "Tab",
  escape: "Escape",
  esc: "Escape",
  backspace: "Backspace",
  delete: "Delete",
  space: " ",
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
  page_up: "PageUp",
  page_down: "PageDown",
  home: "Home",
  end: "End",
};

class RefusedAction extends Error {}

/** Case-insensitive, whitespace-collapsed, without required-field markers. */
const normalize = (value: string): string =>
  value.replace(/\s+/g, " ").trim().replace(/\s*[*:]+$/, "").trim().toLowerCase();
const ROLE_GROUPS: string[][] = [
  ["textbox", "searchbox"],
  ["combobox", "listbox"],
  ["link", "menuitem", "tab", "button"],
  ["checkbox", "switch"],
];
/** Planned roles are hints: a textbox may be a searchbox, a link may render as a menu item. */
const sameRole = (planned: string, actual: string): boolean =>
  planned === actual || ROLE_GROUPS.some((group) => group.includes(planned) && group.includes(actual));
/** Non-interactive things an observe step or a drop can name: a display, a region, a heading. */
const NAMED_ROLES = new Set([
  "img",
  "image",
  "region",
  "group",
  "figure",
  "status",
  "log",
  "heading",
  "article",
  "tabpanel",
  "dialog",
  "list",
  "listitem",
  "table",
  "progressbar",
  "meter",
]);
const hasOwnName = (element: Element): boolean =>
  element.hasAttribute("aria-label") ||
  element.hasAttribute("aria-labelledby") ||
  element.getAttribute("draggable") === "true" ||
  NAMED_ROLES.has(roleOf(element));
/** Elements that can carry a dragged item's name (blocks, cards, rows). */
const NAMED_SELECTOR =
  "[aria-label],[aria-labelledby],[role],[draggable=true],a[href],button,input,select,textarea";
/** Has a layout box: a target with none is hidden or detached and is never pointed at. */
const hasBox = (element: Element): boolean => {
  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
};
/** An ancestor (a few levels up) carries a name that is the given place ("on button B pressed"). */
const insideNamed = (element: Element, place: string): boolean => {
  const words = labelWords(place.replace(/\b(new|the|inside|in|under|below|block)\b/gi, " "));
  if (!words.length) return false;
  let parent = element.parentElement;
  for (let depth = 0; parent && depth < 12; depth++, parent = parent.parentElement) {
    const name = parent.getAttribute("aria-label");
    if (name && sameLabel(name, words.join(" "))) return true;
  }
  return false;
};
/**
 * What to point at for a target: itself when it has a box; for a visually hidden field (a custom
 * checkbox drawn by its label), its visible label; otherwise nothing.
 */
const pointable = (element: Element): Element | null => {
  if (hasBox(element)) return element;
  const labels = (element as HTMLInputElement).labels;
  return labels ? ([...labels].find(hasBox) ?? null) : null;
};

/**
 * ARIA state the planner reads to know what is already done or open: "expanded, current",
 * "checked", "value 50". Empty when the element states nothing.
 */
function ariaState(element: Element): string {
  const aria = (name: string) => element.getAttribute(name);
  const parts: string[] = [];
  const expanded = aria("aria-expanded");
  if (expanded === "true" || expanded === "false") parts.push(expanded === "true" ? "expanded" : "collapsed");
  if (aria("aria-selected") === "true") parts.push("selected");
  const checked = aria("aria-checked");
  if (checked === "true" || checked === "mixed") parts.push(checked === "true" ? "checked" : "partly checked");
  else if (checked === "false") parts.push("unchecked");
  if (aria("aria-pressed") === "true") parts.push("pressed");
  const current = aria("aria-current");
  if (current && current !== "false") parts.push(current === "true" ? "current" : `current ${current}`);
  const shown = aria("aria-valuetext") ?? aria("aria-valuenow");
  if (shown) parts.push(`value ${shown}`);
  return parts.join(", ").slice(0, 120);
}

export interface FindOptions {
  /** Also accept named non-interactive elements (a display, a region), for observe steps and drops. */
  anyNamed?: boolean;
  /** Never chosen, e.g. a block that already sits in the drop target. */
  exclude?: (element: Element) => boolean;
  /** Ranked lower, e.g. the dragged item's twin in the same palette. */
  demote?: (element: Element) => boolean;
  /** Wins a tie, e.g. a control inside the block the visitor just placed ("the new block's"). */
  prefer?: (element: Element) => boolean;
}

type Target = { type: "ref"; ref: string } | { type: "coordinate"; x: number; y: number };

/** Element references stay stable until the page navigates, as the toolset requires. */
class RefRegistry {
  private readonly elements = new Map<string, WeakRef<Element>>();
  private readonly refs = new WeakMap<Element, string>();
  private next = 1;

  refOf(element: Element): string {
    const existing = this.refs.get(element);
    if (existing) return existing;
    const ref = `ref_${this.next++}`;
    this.refs.set(element, ref);
    this.elements.set(ref, new WeakRef(element));
    return ref;
  }

  resolve(ref: string): Element {
    const element = this.elements.get(ref)?.deref();
    if (!element?.isConnected) {
      throw new RefusedAction(
        `Error: ${ref} is stale or not found on the current page. Re-read the page to get fresh references.`,
      );
    }
    return element;
  }
}

export interface PointerView {
  show(element: Element, label: string): void;
  clear(): void;
}

export class PageSurface implements Surface {
  private readonly refs = new RefRegistry();
  private leaving = false;

  constructor(
    private readonly page: Document,
    /** True for this widget's own nodes, which are never read or touched. */
    private readonly isOwn: (node: Node) => boolean,
    private readonly pointer: PointerView,
  ) {
    this.window.addEventListener("beforeunload", () => {
      this.leaving = true;
    });
  }

  info(): SurfaceInfo {
    return {
      kind: "web",
      url: this.window.location.href.slice(0, 2048),
      title: this.page.title.slice(0, 512),
    };
  }

  showPoint(point: PointMessage): void {
    if (point.target.kind !== "ref") return;
    const element = this.tryResolve(point.target.ref);
    if (element) this.pointer.show(element, point.label);
  }

  clearPoint(): void {
    this.pointer.clear();
  }

  /** Current-page, redacted observation. References come from this surface, never model selectors. */
  snapshot(): PageObservation {
    const targets: PageObservation["targets"] = [];
    for (const element of this.page.body.querySelectorAll("*")) {
      if (targets.length >= 200) break;
      if (
        !this.isUsable(element) ||
        !this.isVisible(element) ||
        !isInteractive(element) ||
        isSensitive(element)
      )
        continue;
      const role = roleOf(element);
      const value = ["checkbox", "radio"].includes(role)
        ? String((element as HTMLInputElement).checked)
        : ["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName)
          ? (element as HTMLInputElement).value.slice(0, 5000)
          : element.getAttribute("contenteditable") === "true"
            ? (element.textContent ?? "").slice(0, 5000)
            : undefined;
      const state = ariaState(element);
      targets.push({
        ref: this.refs.refOf(element),
        label: nameOf(element),
        role: roleOf(element).slice(0, 64),
        ...(value !== undefined ? { value } : {}),
        ...(state ? { state } : {}),
        ...this.hints(element),
      });
    }
    return {
      url: this.window.location.href.slice(0, 2000),
      title: this.page.title.slice(0, 500),
      text: this.readPage({}).slice(0, 50_000),
      revision: globalThis.crypto.randomUUID(),
      targets,
    };
  }

  /** Structural facts the server uses to tier risk. They can only make an action stricter. */
  private hints(element: Element): Partial<PageObservation["targets"][number]> {
    const type = element.getAttribute("type")?.toLowerCase();
    const anchor = element.closest("a[href]") as HTMLAnchorElement | null;
    const inForm = !!element.closest("form");
    // GET and search forms only change what is shown (the request carries no side effects).
    const inSearch = !!element.closest('[role=search], form[method="get" i]');
    const inList = !!element.closest("tbody, [role=row], [role=listitem], li, [role=gridcell]");
    const testId =
      element.getAttribute("data-testid") ??
      element.getAttribute("data-test") ??
      element.getAttribute("name") ??
      element.getAttribute("id");
    let hrefPath: string | undefined;
    if (anchor) {
      try {
        const url = new URL(anchor.href, this.window.location.href);
        if (url.origin === this.window.location.origin) hrefPath = url.pathname.slice(0, 500);
      } catch {
        /* unparsable links are simply unhinted */
      }
    }
    return {
      tag: element.tagName.toLowerCase().slice(0, 20),
      ...(type ? { type: type.slice(0, 30) } : {}),
      ...(element.tagName === "BUTTON" && !type && inForm ? { type: "submit" } : {}),
      ...(inForm ? { in_form: true } : {}),
      ...(inList ? { in_list: true } : {}),
      ...(inSearch ? { in_search: true } : {}),
      ...(hrefPath ? { href_path: hrefPath } : {}),
      ...(testId ? { hint: testId.slice(0, 120) } : {}),
    };
  }

  /** Same-origin path navigation only; the backend resolved and checked the path too. */
  private navigatePilot(path: unknown): void {
    if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//"))
      throw new RefusedAction("Navigation must name a path on this website.");
    const url = new URL(path, this.window.location.href);
    if (url.origin !== this.window.location.origin)
      throw new RefusedAction("Navigation must stay on this website’s origin.");
    if (url.href === this.window.location.href) return;
    // History-routed apps expose their router through ordinary link clicks; a full load is safe.
    this.window.location.assign(url.href);
  }

  /**
   * Guide mode: the element a planned step names. A ref from the observation wins while it still
   * resolves to a visible element; otherwise the best visible match for the step's label, filtered
   * by role. While a modal dialog is open only its contents count (the rest of the page is inert).
   */
  findGuideTarget(step: GuideStep, options: FindOptions = {}): Element | null {
    if (step.ref) {
      const element = this.tryResolve(step.ref);
      if (
        element &&
        this.isUsable(element) &&
        this.isVisible(element) &&
        !options.exclude?.(element) &&
        this.labelScore(element, step.target.label) >= MIN_LABEL_SCORE
      ) {
        const shown = pointable(element);
        // With a preferred twin around (the block just placed), rank all copies instead.
        if (shown && (!options.prefer || options.prefer(element))) return shown;
      }
    }
    // What a visitor looks at or drags need not be a control: a display, a card, a list row.
    const anyNamed = step.action === "observe" || step.action === "drag";
    return this.findTarget(step.target, { anyNamed, ...options });
  }

  /** A drag step's destination, preferring one that isn't a twin of the dragged item in its palette. */
  findDropTarget(drop: GuideTarget, source: Element | null): Element | null {
    return this.findTarget(drop, {
      anyNamed: true,
      demote: (candidate) =>
        !!source &&
        (candidate.parentElement === source.parentElement ||
          candidate.contains(source) ||
          source.contains(candidate)),
    });
  }

  /** The best visible element for a planned label; null unless the label itself is a good match. */
  findTarget(target: GuideTarget, options: FindOptions = {}): Element | null {
    if (!labelWords(target.label).length) return null;
    const scope = this.page.querySelector("dialog:modal") ?? this.page.body;
    const near = normalize(target.near ?? "");
    // "the new block's dropdown", "another one": among identical twins the latest added (last in
    // page order, as editors append new items) wins.
    const latest = /\b(new|newer|newest|another|second|last|latest|added)\b/i.test(`${target.near ?? ""} ${target.label}`);
    let best: { element: Element; score: number } | null = null;
    for (const element of scope.querySelectorAll("*")) {
      if (!isInteractive(element) && !(options.anyNamed && hasOwnName(element))) continue;
      if (!this.isUsable(element) || options.exclude?.(element)) continue;
      if (!this.isVisible(element)) continue;
      const shown = pointable(element);
      if (!shown) continue;
      let score = this.labelScore(element, target.label);
      if (score < MIN_LABEL_SCORE) continue;
      const roleMatches = !target.role || sameRole(target.role, roleOf(element));
      // A wrong role only passes on an exact name (models sometimes call a nav button a link).
      if (!roleMatches && score < EXACT_LABEL_SCORE) continue;
      if (roleMatches) score += 2;
      // A named wrapper ties with the control inside it: the control wins.
      if (options.anyNamed && isInteractive(element)) score += 1;
      if (near && normalize(element.closest("form, dialog, section, fieldset, nav, aside, [role=dialog]")?.textContent ?? "").includes(near))
        score += 1;
      // Inside an item named like "near" ("the show icon in on button B pressed"): that place
      // outweighs a stale value in the label.
      if (near && insideNamed(element, target.near ?? "")) score += 2;
      if (element.hasAttribute("disabled") || element.getAttribute("aria-disabled") === "true") score -= 1;
      if (options.demote?.(element)) score -= 3;
      if (options.prefer?.(element)) score += 0.5;
      if (!best || score > best.score || (latest && score === best.score)) best = { element: shown, score };
    }
    return best?.element ?? null;
  }

  /**
   * Elements under root (default: the page) named like this label, ignoring case and a trailing
   * "block"/"button": the copies of a dragged item, wherever they sit.
   */
  namedLike(label: string, root: ParentNode = this.page): Element[] {
    if (!labelWords(label).length) return [];
    // A copy shows its own value ("show icon block, Heart"): compare names without it too.
    return [...root.querySelectorAll(NAMED_SELECTOR)].filter(
      (element) =>
        this.isUsable(element) &&
        (isInteractive(element) ||
          element.hasAttribute("aria-label") ||
          element.hasAttribute("aria-labelledby")) &&
        sameLabel(nameOf(element), label),
    );
  }

  /** Waits (up to timeoutMs) for a planned step's target to appear, e.g. after navigation or a modal opens. */
  waitForGuideTarget(step: GuideStep, timeoutMs = 3000, cancelled: () => boolean = () => false): Promise<Element | null> {
    return this.waitFor(() => this.findGuideTarget(step), timeoutMs, cancelled);
  }

  /** Re-runs find (on page changes and every 250 ms) until it returns an element or time is up. */
  waitFor(
    find: () => Element | null,
    timeoutMs = 3000,
    cancelled: () => boolean = () => false,
  ): Promise<Element | null> {
    const found = find();
    if (found || timeoutMs <= 0) return Promise.resolve(found);
    return new Promise((resolve) => {
      let frame = 0;
      const finish = (element: Element | null) => {
        observer.disconnect();
        clearInterval(poll);
        clearTimeout(timeout);
        cancelAnimationFrame(frame);
        resolve(element);
      };
      const check = () => {
        if (cancelled()) return finish(null);
        const element = find();
        if (element) finish(element);
      };
      const observer = new MutationObserver(() => {
        if (!frame) frame = requestAnimationFrame(() => { frame = 0; check(); });
      });
      observer.observe(this.page.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["open", "hidden", "class", "style", "aria-hidden"] });
      const poll = setInterval(check, 250);
      const timeout = setTimeout(() => finish(cancelled() ? null : find()), timeoutMs);
    });
  }

  /** Word-based: see labelMatch. Placeholder, title and text count only as exact matches. */
  private labelScore(element: Element, label: string): number {
    const others = [
      element.getAttribute("placeholder"),
      element.getAttribute("title"),
      element.getAttribute("aria-label"),
      element.textContent,
    ].map((value) => value ?? "");
    return labelMatch(nameOf(element), others, label);
  }

  /** Is this field already set to the planned value (so the step can be skipped)? */
  hasValue(element: Element, value: string): boolean {
    const want = normalize(value);
    if (!want) return false;
    if (element instanceof HTMLSelectElement) {
      const option = element.selectedOptions[0];
      return !!option && (normalize(option.text) === want || normalize(option.value) === want);
    }
    if (element instanceof HTMLInputElement && ["checkbox", "radio"].includes(element.type)) return false;
    if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement)
      return normalize(element.value) === want;
    return false;
  }

  /** Point at a critical control without pressing it; the visitor decides. */
  showHandoff(command: PilotCommand): boolean {
    const ref = command.input.ref;
    if (typeof ref !== "string") return false;
    try {
      const element = this.resolveTarget({ type: "ref", ref });
      if (command.guard_label) this.checkGuard(element, command.guard_label);
      this.pointer.show(element, nameOf(element));
      return true;
    } catch {
      return false;
    }
  }

  /** Public pilot has no coordinates, keyboard, scripts, tabs, or cross-origin navigation. */
  async executePilot(command: PilotCommand): Promise<SurfaceResult> {
    const base = { type: "surface.result", call_id: command.id } as const;
    try {
      if (command.name === "read_page")
        return this.execute({
          ...base,
          type: "surface.call",
          name: "read_page",
          input: {},
        });
      if (command.kind === "handoff")
        throw new RefusedAction("Critical controls are pressed by the visitor, never by Ami.");
      if (command.name === "navigate") {
        if (command.kind !== "action") throw new RefusedAction("An action command is required.");
        this.navigatePilot(command.input.path);
        return { ...base, ok: true, content: [] };
      }
      if (!["point_at", "left_click", "form_input"].includes(command.name))
        throw new RefusedAction("This action is outside the website pilot toolset.");
      const ref = command.input.ref;
      if (typeof ref !== "string")
        throw new RefusedAction("A current-page element reference is required.");
      const target = { type: "ref", ref } as const;
      const element = this.resolveTarget(target);
      if (!this.isVisible(element) || isSensitive(element))
        throw new RefusedAction("This control is private or unavailable.");
      if (
        element.hasAttribute("disabled") ||
        element.getAttribute("aria-disabled") === "true" ||
        (command.name === "form_input" && element.hasAttribute("readonly"))
      )
        throw new RefusedAction("This control is disabled or read-only.");
      if (command.guard_label === undefined || command.guard_label === null)
        throw new RefusedAction("The action is missing its target guard.");
      this.checkGuard(element, command.guard_label);
      if (command.name === "point_at") {
        this.pointer.show(element, typeof command.input.say === "string" && command.input.say.trim() ? command.input.say.trim() : nameOf(element));
        return { ...base, ok: true, content: [] };
      }
      if (command.kind !== "action") throw new RefusedAction("An action command is required.");
      const anchor = element.closest("a[href]") as HTMLAnchorElement | null;
      const form = element.closest("form");
      for (const url of [anchor?.href, form?.getAttribute("action") ? form.action : null]) {
        if (url && new URL(url, this.window.location.href).origin !== this.window.location.origin)
          throw new RefusedAction("Actions must remain on this website’s origin.");
      }
      if (anchor?.target || anchor?.hasAttribute("download") || form?.target)
        throw new RefusedAction("Opening another window or downloading is outside this pilot.");
      return this.execute({
        type: "surface.call",
        call_id: command.id,
        name: command.name,
        input: { target, ...(command.name === "form_input" ? { value: command.input.text } : {}) },
        guard_label: command.guard_label,
      });
    } catch (failure) {
      return {
        ...base,
        ok: false,
        content: [],
        error: failure instanceof Error ? failure.message : "The action was refused.",
      };
    }
  }

  async execute(call: SurfaceCall): Promise<SurfaceResult> {
    const base = { type: "surface.result", call_id: call.call_id } as const;
    try {
      if (call.name === "inspect_target") {
        const target = this.inspect(call.input.target as Target | undefined);
        return { ...base, ok: true, content: [], ...(target ? { target } : {}) };
      }
      const text = await this.run(call);
      if (MAY_NAVIGATE.has(call.name)) await this.settle();
      const content: SurfaceContent[] = text ? [{ type: "text", text }] : [];
      return { ...base, ok: true, content };
    } catch (error) {
      if (error instanceof RefusedAction) {
        return { ...base, ok: false, content: [], error: error.message };
      }
      const message = error instanceof Error ? error.message : "The action failed.";
      return { ...base, ok: false, content: [], error: message.slice(0, 500) };
    }
  }

  private get window(): Window & typeof globalThis {
    return this.page.defaultView as Window & typeof globalThis;
  }

  /**
   * Holds an action's result while the page is leaving. Reporting success now would let the agent
   * read the old page in its last moments; left unanswered, the backend resolves the call when the
   * next page reconnects and reports where it landed.
   */
  private async settle(): Promise<void> {
    const pause = (ms: number) => new Promise((resolve) => this.window.setTimeout(resolve, ms));
    await pause(NAVIGATION_START_MS);
    // A download or a canceled load fires beforeunload and then stays here, so this can't wait
    // forever.
    if (this.leaving) await pause(NAVIGATION_GIVE_UP_MS);
    this.leaving = false;
  }

  private tryResolve(ref: string): Element | null {
    try {
      return this.refs.resolve(ref);
    } catch {
      return null;
    }
  }

  private isUsable(element: Element): boolean {
    return !this.isOwn(element) && !element.closest(`[${IGNORE_ATTRIBUTE}]`);
  }

  private isVisible(element: Element): boolean {
    if (element.closest("[hidden]")) return false;
    const shown = element.checkVisibility
      ? element.checkVisibility({ visibilityProperty: true })
      : (() => {
          const style = this.window.getComputedStyle(element);
          return style.display !== "none" && style.visibility !== "hidden";
        })();
    if (!shown) return false;
    // Drawn items (SVG: code blocks in a flyout) can sit in a panel that closed without hiding them.
    if (element instanceof SVGElement) {
      const box = element.getBoundingClientRect();
      if (box.width > 0 && box.height > 0 && inClosedPanel(element, box)) return false;
    }
    return true;
  }

  private resolveTarget(target: Target | undefined): Element {
    let element: Element | null;
    if (target?.type === "ref") element = this.refs.resolve(target.ref);
    else if (target?.type === "coordinate")
      element = this.page.elementFromPoint(target.x, target.y);
    else element = null;
    if (!element) throw new RefusedAction("Error: nothing is at that target.");
    if (!this.isUsable(element)) throw new RefusedAction("Error: that element is off limits.");
    return element;
  }

  private focused(): Element | null {
    const active = this.page.activeElement;
    return active && active !== this.page.body && this.isUsable(active) ? active : null;
  }

  private inspect(target: Target | undefined): TargetInfo | null {
    const element = target ? this.resolveTarget(target) : this.focused();
    if (!element) return null;
    return {
      label: nameOf(element).slice(0, 512),
      role: roleOf(element).slice(0, 64),
      is_password: isPassword(element),
    };
  }

  private checkGuard(element: Element, guard: string | undefined): void {
    if (guard !== undefined && nameOf(element) !== guard) {
      throw new RefusedAction("screen changed");
    }
  }

  private async run(call: SurfaceCall): Promise<string> {
    const input = call.input;
    const guard = call.guard_label;
    switch (call.name) {
      case "read_page":
        return this.readPage(input);
      case "get_page_text":
        return this.pageText();
      case "find":
        return this.find(String(input.query ?? ""));
      case "wait":
        await this.wait(Number(input.duration ?? 1));
        return "OK";
      case "left_click":
      case "right_click":
      case "double_click":
      case "triple_click":
        return this.click(call.name, input.target as Target, guard);
      case "hover":
        return this.hover(input.target as Target);
      case "form_input":
        return this.formInput(input.target as Target, input.value, guard);
      case "type":
        return this.type(String(input.text ?? ""));
      case "key":
        return this.key(String(input.text ?? ""), Number(input.repeat ?? 1));
      case "scroll":
        return this.scroll(String(input.scroll_direction), Number(input.scroll_amount ?? 3));
      case "scroll_to":
        this.resolveTarget(input.target as Target).scrollIntoView({ block: "center" });
        return "OK";
      case "navigate":
        return this.navigate(String(input.url ?? ""));
      default:
        throw new RefusedAction(`${call.name} is not available on this page.`);
    }
  }

  private describe(element: Element, indent: string): string {
    const parts = [
      `${indent}${roleOf(element)} "${nameOf(element)}" [${this.refs.refOf(element)}]`,
    ];
    if (element.hasAttribute("disabled") || element.getAttribute("aria-disabled") === "true")
      parts.push("disabled");
    // Native and ARIA states, as an accessibility tree reports them for any widget library.
    const aria = (name: string) => element.getAttribute(name);
    if ((element as HTMLInputElement).checked || aria("aria-checked") === "true")
      parts.push("checked");
    if (aria("aria-checked") === "false" && roleOf(element) === "switch") parts.push("off");
    if (aria("aria-selected") === "true") parts.push("selected");
    if (aria("aria-pressed") === "true") parts.push("pressed");
    if (aria("aria-expanded") !== null)
      parts.push(aria("aria-expanded") === "true" ? "expanded" : "collapsed");
    const current = aria("aria-current");
    if (current && current !== "false") parts.push("current");
    const isField = ["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName);
    if (isField && (element.hasAttribute("readonly") || aria("aria-readonly") === "true"))
      parts.push("readonly");
    if (isField && (element.hasAttribute("required") || aria("aria-required") === "true"))
      parts.push("required");
    const value = isField ? (element as HTMLInputElement).value : "";
    if (isSensitive(element)) {
      parts.push("(private)");
      return parts.join(" ");
    }
    if (value && !["checkbox", "radio"].includes(roleOf(element))) {
      parts.push(`value="${value.slice(0, 200)}"`);
    }
    // Sliders and spinners built from ARIA report their value here.
    const ariaValue = isField ? null : (aria("aria-valuetext") ?? aria("aria-valuenow"));
    if (ariaValue) parts.push(`value="${ariaValue.slice(0, 200)}"`);
    // Format hints the visitor can read: placeholder (when it is not already the name) and
    // linked help text. Without them the agent guesses formats such as "ENG-2" vs a title.
    const name = nameOf(element);
    const placeholder = (aria("placeholder") ?? "").trim();
    if (isField && placeholder && placeholder !== name)
      parts.push(`hint="${placeholder.slice(0, 120)}"`);
    const described = (aria("aria-describedby") ?? "")
      .split(/\s+/)
      .map((id) => (id ? this.page.getElementById(id)?.textContent?.trim() : ""))
      .filter(Boolean)
      .join(" ");
    if (described) parts.push(`description="${described.replace(/\s+/g, " ").slice(0, 200)}"`);
    if (element.tagName === "SELECT") {
      const options = [...(element as HTMLSelectElement).options]
        .map((option) => option.text.trim())
        .filter(Boolean);
      const shown = options.slice(0, 30).join(" | ").slice(0, 400);
      if (shown) parts.push(`options=[${shown}${options.length > 30 ? " | …" : ""}]`);
    }
    return parts.join(" ");
  }

  private readPage(input: Record<string, unknown>): string {
    const filter = input.filter === "interactive" || input.filter === "all" ? input.filter : null;
    const maxDepth = Math.max(1, Number(input.depth ?? 15));
    const start = typeof input.ref === "string" ? this.refs.resolve(input.ref) : this.page.body;
    const lines: string[] = [];
    let size = 0;
    let truncated = false;

    /** Adds one element's line; false once the output is full. */
    const emit = (element: Element, depth: number): boolean => {
      const line = this.describe(element, " ".repeat(depth));
      if (size + line.length > MAX_READ_CHARS) {
        truncated = true;
        return false;
      }
      size += line.length + 1;
      lines.push(line);
      return true;
    };
    // SVG is drawing, except the parts an app names: editor blocks, simulator buttons, displays.
    // Those are listed with their nesting (a block dropped into another sits inside it).
    const walkSvg = (element: Element, depth: number): void => {
      if (truncated || depth > maxDepth || !this.isUsable(element)) return;
      if (filter !== "all" && !this.isVisible(element)) return;
      const role = roleOf(element);
      const named = element.hasAttribute("aria-label") || element.hasAttribute("aria-labelledby");
      const interactive = isInteractive(element);
      const shown =
        !["presentation", "none"].includes(role) &&
        (filter === "interactive" ? interactive : named || interactive);
      if (shown && !emit(element, depth)) return;
      if (role === "img" || role === "image") return;
      for (const child of element.children) walkSvg(child, depth + (shown ? 1 : 0));
    };
    const walk = (element: Element, depth: number): void => {
      if (truncated || depth > maxDepth) return;
      const tag = element.tagName.toUpperCase();
      if (tag === "SVG") return walkSvg(element, depth);
      if (SKIPPED_TAGS.has(tag) || !this.isUsable(element)) return;
      if (filter !== "all" && !this.isVisible(element)) return;
      const role = roleOf(element);
      const interactive = isInteractive(element);
      const shown = filter === "interactive" ? interactive : role !== "generic";
      if (shown && !emit(element, depth)) return;
      // A control's text is already its name. Text and headings hold their children's text too,
      // but a link inside a paragraph still has to be reachable.
      if (interactive) return;
      const holdsText = role === "text" || role === "heading";
      if (holdsText && ![...element.querySelectorAll("*")].some(isInteractive)) return;
      for (const child of element.children) walk(child, depth + (shown ? 1 : 0));
    };
    walk(start, 0);

    if (truncated) lines.push(`Output stopped at ${MAX_READ_CHARS} characters.`);
    return lines.join("\n") || "Nothing readable was found.";
  }

  private pageText(): string {
    const main = this.page.querySelector("main, article, [role=main]") ?? this.page.body;
    const parts: string[] = [];
    const walk = (node: Node): void => {
      for (const child of node.childNodes) {
        if (child.nodeType === 3) {
          parts.push(child.textContent ?? "");
        } else if (child.nodeType === 1) {
          const element = child as Element;
          const skipped = SKIPPED_TAGS.has(element.tagName.toUpperCase());
          if (!skipped && this.isUsable(element) && this.isVisible(element)) walk(element);
        }
      }
    };
    walk(main);
    return parts.join(" ").replace(/\s+/g, " ").trim().slice(0, MAX_READ_CHARS);
  }

  private find(query: string): string {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const scored: { element: Element; score: number }[] = [];
    for (const element of this.page.body.querySelectorAll("*")) {
      if (!this.isUsable(element) || roleOf(element) === "generic") continue;
      if (!this.isVisible(element)) continue;
      const haystack = `${roleOf(element)} ${nameOf(element)}`.toLowerCase();
      const score = terms.filter((term) => haystack.includes(term)).length;
      if (score > 0) scored.push({ element, score });
    }
    const best = scored.sort((a, b) => b.score - a.score).slice(0, MAX_FIND_RESULTS);
    return best.map(({ element }) => this.describe(element, "")).join("\n") || "No matches.";
  }

  private async wait(seconds: number): Promise<void> {
    const capped = Math.min(Math.max(seconds, 0), MAX_WAIT_SECONDS);
    await new Promise((resolve) => this.window.setTimeout(resolve, capped * 1000));
  }

  private click(name: string, target: Target, guard: string | undefined): string {
    const element = this.resolveTarget(target);
    this.checkGuard(element, guard);
    if (element.hasAttribute("disabled")) throw new RefusedAction("That control is disabled.");
    element.scrollIntoView({ block: "center" });
    const { MouseEvent } = this.window;
    const fire = (type: string, detail: number, button = 0) =>
      element.dispatchEvent(
        new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, detail, button }),
      );
    if (name === "right_click") {
      fire("contextmenu", 1, 2);
      return "OK";
    }
    const clicks = name === "triple_click" ? 3 : name === "double_click" ? 2 : 1;
    (element as HTMLElement).focus?.({ preventScroll: true });
    for (let count = 1; count <= clicks; count += 1) {
      fire("mousedown", count);
      fire("mouseup", count);
      (element as HTMLElement).click();
    }
    if (clicks === 2) fire("dblclick", 2);
    return "OK";
  }

  private hover(target: Target): string {
    const element = this.resolveTarget(target);
    const { MouseEvent } = this.window;
    for (const type of ["mouseover", "mouseenter", "mousemove"]) {
      element.dispatchEvent(new MouseEvent(type, { bubbles: type !== "mouseenter" }));
    }
    return "OK";
  }

  /** Goes through the native setter so frameworks that track the value notice the change. */
  private setValue(
    element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
    value: string,
  ) {
    const view = this.window;
    const prototype =
      element.tagName === "TEXTAREA"
        ? view.HTMLTextAreaElement.prototype
        : element.tagName === "SELECT"
          ? view.HTMLSelectElement.prototype
          : view.HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(element, value);
    element.dispatchEvent(new view.Event("input", { bubbles: true, composed: true }));
    element.dispatchEvent(new view.Event("change", { bubbles: true }));
  }

  private refuseSecrets(element: Element): void {
    // The backend refuses this too. A field never receives a value from here either way.
    if (isSensitive(element)) {
      throw new RefusedAction("Passwords and payment fields stay with the person.");
    }
  }

  private formInput(target: Target, value: unknown, guard: string | undefined): string {
    const element = this.resolveTarget(target);
    this.checkGuard(element, guard);
    this.refuseSecrets(element);
    const role = roleOf(element);
    if (role === "checkbox" || role === "radio") {
      const wanted = value === true || value === "true";
      if ((element as HTMLInputElement).checked !== wanted) (element as HTMLElement).click();
      return "OK";
    }
    if (element.tagName === "SELECT") {
      const select = element as HTMLSelectElement;
      const option = [...select.options].find(
        (candidate) => candidate.value === String(value) || candidate.text === String(value),
      );
      if (!option) throw new RefusedAction(`No option matches "${String(value)}".`);
      this.setValue(select, option.value);
      return "OK";
    }
    if (element.tagName === "INPUT" || element.tagName === "TEXTAREA") {
      this.setValue(element as HTMLInputElement, String(value));
      return "OK";
    }
    if (element.getAttribute("contenteditable") === "true") {
      element.textContent = String(value);
      element.dispatchEvent(new this.window.Event("input", { bubbles: true, composed: true }));
      return "OK";
    }
    throw new RefusedAction("That element doesn't take input.");
  }

  private type(text: string): string {
    const element = this.focused();
    if (!element) throw new RefusedAction("Nothing is focused. Click a field first.");
    this.refuseSecrets(element);
    if (element.tagName === "INPUT" || element.tagName === "TEXTAREA") {
      const field = element as HTMLInputElement;
      this.setValue(field, `${field.value}${text}`);
      return "OK";
    }
    if (element.getAttribute("contenteditable") === "true") {
      element.textContent = `${element.textContent ?? ""}${text}`;
      element.dispatchEvent(new this.window.Event("input", { bubbles: true, composed: true }));
      return "OK";
    }
    throw new RefusedAction("The focused element doesn't take text.");
  }

  private pressKey(chord: string): void {
    const parts = chord.split("+");
    const main = parts.pop() ?? "";
    const modifiers = new Set(parts.map((part) => part.toLowerCase()));
    const key = CHARACTER_KEYS[main.toLowerCase()] ?? main;
    const element = this.focused() ?? this.page.body;
    const options = {
      key,
      bubbles: true,
      cancelable: true,
      composed: true,
      ctrlKey: modifiers.has("ctrl"),
      altKey: modifiers.has("alt"),
      shiftKey: modifiers.has("shift"),
    };
    const { KeyboardEvent } = this.window;
    const unhandled = element.dispatchEvent(new KeyboardEvent("keydown", options));
    element.dispatchEvent(new KeyboardEvent("keyup", options));
    // Script-made key events have no default action, so the useful defaults are done by hand.
    if (!unhandled) return;
    if (key === "Enter" && element.tagName === "INPUT") {
      (element as HTMLInputElement).form?.requestSubmit();
    } else if (key === "Enter" && element.tagName === "BUTTON") {
      (element as HTMLElement).click();
    } else if (key === "Tab") {
      this.moveFocus(element, options.shiftKey ? -1 : 1);
    }
  }

  private moveFocus(from: Element, step: number): void {
    const focusable = [
      ...this.page.querySelectorAll<HTMLElement>(
        "a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]",
      ),
    ].filter((element) => this.isUsable(element) && this.isVisible(element));
    focusable[focusable.indexOf(from as HTMLElement) + step]?.focus();
  }

  private key(text: string, repeat: number): string {
    const times = Math.min(Math.max(repeat, 1), 100);
    for (let count = 0; count < times; count += 1) {
      for (const chord of text.split(/\s+/).filter(Boolean)) this.pressKey(chord);
    }
    return "OK";
  }

  private scroll(direction: string, amount: number): string {
    const step = 100 * Math.min(Math.max(amount, 1), 10);
    const deltas: Record<string, [number, number]> = {
      up: [0, -step],
      down: [0, step],
      left: [-step, 0],
      right: [step, 0],
    };
    const [x, y] = deltas[direction] ?? [0, 0];
    this.window.scrollBy(x, y);
    return "OK";
  }

  private navigate(url: string): string {
    const { history, location } = this.window;
    if (url === "back" || url === "forward") {
      history[url]();
      return "OK";
    }
    if (url === "reload") {
      location.reload();
      return "OK";
    }
    const destination = new URL(url, location.href);
    if (destination.origin !== location.origin) {
      throw new RefusedAction("This agent can only work on this site.");
    }
    location.assign(destination.href);
    return "OK";
  }
}
