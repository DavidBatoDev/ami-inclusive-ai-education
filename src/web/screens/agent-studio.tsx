// Agent studio (v1, guided). Full-window modal in two stages:
//   1. Start: describe the business (Ami drafts it with the assistAgent API), pick a template, or start blank.
//   2. Edit: a six-step flow (Brief → On your website → Models → Limits → Knowledge → Review) with a live widget
//      preview and "Ask Ami" assistance on the right. Nothing is saved until Create / Save.
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { MOMENT_POSE, prefersReducedMotion } from "../../brand";
import { ICON_PROPS, Icon } from "../../brand/icons";
import { Illustration, type IllustrationName } from "../../brand/illustrations";
import { AmiMascot } from "../../brand/mascot/AmiMascot";
import { Button, Checkbox, ErrorNotice, Notice, OptionCard, Select, Tag, TextField, Toast, cn, useToast } from "../../components/ui";
import {
  DEFAULT_MODEL,
  DEFAULT_MODEL_LABEL,
  RESPONSIBILITIES,
  assistAgent,
  pickDefaultModel,
  sortDefaultFirst,
  fundingLabel,
  getCredits,
  connectionModels,
  createAgent,
  updateAgent,
  agentBases,
  baseSourceCounts,
  createBase,
  listBases,
  setAgentBases,
  type KnowledgeBase,
  type Agent,
  type AgentDraft,
  type AgentSuggestion,
  type ApprovalMode,
  type ModelInfo,
  type ModelRoute,
  type ProviderConnection,
  type Responsibility,
} from "../api";
import { ACCEPT, UploadQueueList, useUploadQueue } from "../uploads";
import {
  AGENT_TEMPLATES,
  DESCRIPTION_SNIPPETS,
  INSTRUCTION_SNIPPETS,
  LIMIT_PRESETS,
  STYLE_PRESETS,
  greetingFor,
  type ActionTool,
  type AgentTemplate,
} from "./templates/agents";

type Field = "name" | "description" | "instructions" | "style" | "tools" | "approval";
type Routes = Partial<Record<Responsibility, ModelRoute>>;
type Params = NonNullable<ModelRoute["parameters"]>;

const ACTION_TOOLS: { tool: ActionTool; label: string; hint: string }[] = [
  { tool: "form_input", label: "Fill ordinary fields", hint: "Names, dates and search boxes. Never passwords or cards." },
  { tool: "left_click", label: "Click page controls", hint: "Tabs, menus and buttons. Final buttons stay with the visitor." },
  { tool: "navigate", label: "Move between pages of your app", hint: "Opens the right page of your site or app." },
];

export const PROVIDER_NAME: Record<ProviderConnection["provider"], string> = { openai: "OpenAI", anthropic: "Anthropic" };

const TASK_LABEL: Record<Responsibility, string> = {
  planning: "Planning",
  response: "Response",
  retrieval: "Retrieval",
  vision: "Vision",
  workflow: "Workflow",
  recovery: "Recovery",
  verification: "Verification",
};
const REQUIRED: Record<Responsibility, string[]> = {
  planning: ["text", "tool_calling"],
  recovery: ["text", "tool_calling"],
  response: ["text"],
  retrieval: ["text"],
  vision: ["text", "vision"],
  workflow: ["text", "structured_output"],
  verification: ["text", "structured_output"],
};
const capText = (caps: string[]) => caps.join(" · ").replace(/_/g, " ");
const eligible = (task: Responsibility, m: ModelInfo) => REQUIRED[task].every((c) => m.capabilities.includes(c));

/** GPT-6 Luna or its dated snapshot: the workspace-wide default model. */
const isDefaultModel = (id: string) => id === DEFAULT_MODEL || id.startsWith(`${DEFAULT_MODEL}-`);
/** Picker label: the default reads "GPT-6 Luna · Recommended"; the value stays the real id. */
const modelLabel = (id: string) =>
  id === DEFAULT_MODEL ? `${DEFAULT_MODEL_LABEL} · Recommended` : isDefaultModel(id) ? `${DEFAULT_MODEL_LABEL} (${id}) · Recommended` : id;
/** Eligible model ids for a task on one connection, default first. */
const eligibleIds = (task: Responsibility, catalog: ModelInfo[] | undefined) =>
  sortDefaultFirst((catalog ?? []).filter((m) => eligible(task, m))).map((m) => m.id);
/** Active OpenAI connection first (the default provider), then the rest in their order. */
const preferOpenAI = (list: ProviderConnection[]) => [...list.filter((c) => c.provider === "openai"), ...list.filter((c) => c.provider !== "openai")];

/** A route preselected on the preferred connection with the default model (or the first eligible one). */
function defaultRoute(task: Responsibility, active: ProviderConnection[], catalogs: Record<string, ModelInfo[]>): ModelRoute {
  const conn = preferOpenAI(active)[0];
  if (!conn) return { connection_id: "", model: "", parameters: {}, fallbacks: [] };
  return { connection_id: conn.id, model: pickDefaultModel(eligibleIds(task, catalogs[conn.id])), parameters: {}, fallbacks: [] };
}

/** Starting points for a first prompt; each is a complete description the model can work from. */
const EXAMPLES = [
  { label: "Clothing store", text: "An online clothing store. Help shoppers with sizes, shipping times and returns, and open the right product page." },
  { label: "Analytics app", text: "A B2B analytics app. Guide new users through creating their first dashboard and inviting teammates." },
  { label: "Dental clinic", text: "A dental clinic website. Answer questions about services and opening hours. No actions, read-only." },
];
const REFINEMENTS = [
  "Make the tone friendlier",
  "Read-only: answers and guidance, no actions",
  "Let it fill forms and move between pages",
  "Add a rule: never discuss pricing, send people to sales",
];

type StepId = "brief" | "website" | "models" | "limits" | "knowledge" | "review";
const MAX_BASES = 5;
const STEPS: { id: StepId; label: string; title: string; hint: string; illustration: IllustrationName; assist?: string }[] = [
  {
    id: "brief",
    label: "Brief",
    title: "Who is your agent?",
    hint: "Its name, its job and how it talks.",
    illustration: "agents",
    assist: "Improve the name, description and instructions so they are clear and specific. Keep the same business and purpose.",
  },
  {
    id: "website",
    label: "On your website",
    title: "What may it do on your site?",
    hint: "Ami points first. Visitors approve before it acts.",
    illustration: "deployments",
    assist: "Recommend which website actions and approval mode fit this agent, keeping visitors safe. Keep the brief as it is.",
  },
  { id: "models", label: "Models", title: "Which model powers it?", hint: "The planning model answers visitors and decides actions.", illustration: "providers" },
  { id: "limits", label: "Limits", title: "How far can a session go?", hint: "Shared across a visitor's session. Server limits may lower them.", illustration: "usage" },
  { id: "knowledge", label: "Knowledge", title: "What should it know?", hint: "Optional. Without knowledge, Ami answers from its instructions and the website it's installed on.", illustration: "knowledge" },
  { id: "review", label: "Review", title: "Ready to go?", hint: "Check the essentials, then save.", illustration: "success" },
];

interface Turn {
  role: "owner" | "ami";
  text: string;
  suggestion?: AgentSuggestion;
}
interface Drafter {
  key: string;
  connectionId: string;
  model: string;
  label: string;
}

/** Turn database and Edge Function errors into something an owner can act on. */
function readable(message: string): string {
  const route = /model route (\w+) uses a connection outside this workspace or revoked/.exec(message);
  if (route) {
    const task = TASK_LABEL[route[1] as Responsibility] ?? route[1];
    return `The ${task.toLowerCase()} model uses a connection that was revoked or belongs to another workspace. Choose another connection.`;
  }
  if (/unknown model route/.test(message)) return "One model assignment isn't recognized. Turn it off and save again.";
  if (/row-level security|permission denied/i.test(message)) return "Only workspace owners and admins can change agents.";
  if (/check constraint/i.test(message)) return "Some values are out of range. Check the name, style and session limits.";
  return message;
}

function RouteFields({
  task,
  value,
  onChange,
  connections,
  catalogs,
  creditsAvailable,
}: {
  task: Responsibility;
  value: ModelRoute;
  onChange: (route: ModelRoute) => void;
  connections: ProviderConnection[];
  catalogs: Record<string, ModelInfo[]>;
  /** Ami credits left in this workspace (micro-USD); undefined while loading. */
  creditsAvailable?: number;
}) {
  const models = catalogs[value.connection_id] ?? [];
  const current = connections.find((c) => c.id === value.connection_id);
  const params: Params = value.parameters ?? {};
  const connectionOptions = [
    { value: "", label: "Choose a connection" },
    ...connections
      .filter((c) => !c.revoked_at || c.id === value.connection_id)
      .map((c) => ({ value: c.id, label: `${c.label} · ${PROVIDER_NAME[c.provider]} · ${fundingLabel(c.funding_source)}${c.revoked_at ? " · revoked" : ""}`, disabled: !!c.revoked_at })),
  ];
  if (value.connection_id && !current) connectionOptions.push({ value: value.connection_id, label: "Unknown connection", disabled: true });
  const modelOptions = [
    { value: "", label: value.connection_id ? "Choose an eligible model" : "Choose a connection first" },
    ...(value.model && !models.some((m) => m.id === value.model) ? [{ value: value.model, label: `${value.model} · catalog not loaded` }] : []),
    ...sortDefaultFirst(models.filter((m) => eligible(task, m))).map((m) => ({ value: m.id, label: modelLabel(m.id) })),
  ];
  // A connection is chosen but no model yet (its catalog just arrived): preselect the default.
  const pending = value.connection_id && !value.model ? pickDefaultModel(eligibleIds(task, catalogs[value.connection_id])) : "";
  useEffect(() => {
    if (pending) onChange({ ...value, model: pending });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);
  const setParam = (key: keyof Params, raw: string) => {
    const next: Params = { ...params };
    if (raw === "") delete next[key];
    else next[key] = Number(raw);
    onChange({ ...value, parameters: next });
  };
  const caps = models.find((m) => m.id === value.model)?.capabilities;
  return (
    <div className="flex flex-col gap-2.5">
      <div className="grid grid-cols-2 gap-3">
        <Select
          label="Connection"
          value={value.connection_id}
          options={connectionOptions}
          onChange={(e) => onChange({ ...value, connection_id: e.target.value, model: pickDefaultModel(eligibleIds(task, catalogs[e.target.value])) })}
        />
        <Select
          label="Model"
          value={value.model}
          disabled={!value.connection_id}
          options={modelOptions}
          onChange={(e) => onChange({ ...value, model: e.target.value })}
        />
      </div>
      {value.model && (
        <p className="text-caption text-text-3">{caps ? capText(caps) : "Reload the model catalogs to see this model's capabilities."}</p>
      )}
      {current?.revoked_at && (
        <p className="text-caption text-danger">This connection was revoked. Choose another one before saving.</p>
      )}
      {current?.funding_source === "platform" && !current.revoked_at && creditsAvailable === 0 && (
        <Notice title="This workspace has no Ami credits yet." />
      )}
      <details className="group">
        <summary className="flex h-8 w-fit cursor-pointer list-none items-center gap-1 rounded-md pr-2 text-label text-text-2 hover:text-text [&::-webkit-details-marker]:hidden">
          <Icon.chevronRight {...ICON_PROPS} size={14} className="transition-transform duration-200 group-open:rotate-90" />
          Generation settings
        </summary>
        <div className="ami-expand grid grid-cols-2 gap-3 pt-2">
          <TextField
            label="Maximum output tokens"
            type="number"
            min={1}
            max={128000}
            value={params.max_output_tokens == null ? "" : String(params.max_output_tokens)}
            onChange={(e) => setParam("max_output_tokens", e.target.value)}
          />
          <TextField
            label="Temperature"
            type="number"
            min={0}
            max={1}
            step={0.1}
            value={params.temperature == null ? "" : String(params.temperature)}
            onChange={(e) => setParam("temperature", e.target.value)}
          />
        </div>
      </details>
    </div>
  );
}

/** A form block that briefly washes pink when Ami changed it. */
function Block({ on, children, className }: { on: boolean; children: ReactNode; className?: string }) {
  return (
    <div className={cn("-mx-2 rounded-tile px-2 py-1 transition-colors duration-500", on && "bg-accent-wash", className)}>{children}</div>
  );
}

/** Soft section label inside a step (not a boxed card). */
function Group({ label, hint, aside, children }: { label: string; hint?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex items-end justify-between gap-3">
        <div className="flex flex-col">
          <h4 className="text-label font-semibold text-text">{label}</h4>
          {hint && <p className="text-caption text-text-3">{hint}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Small tappable suggestion chip. */
function Chip({
  children,
  onClick,
  selected,
  icon: ChipIcon,
  disabled,
}: {
  children: ReactNode;
  onClick: () => void;
  selected?: boolean;
  icon?: typeof Icon.add;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={cn(
        "inline-flex h-7.5 items-center gap-1.5 rounded-pill border px-3 text-caption font-medium transition-[background-color,border-color,color,transform] duration-150 active:scale-[.97]",
        selected
          ? "border-accent bg-accent-wash text-accent-text"
          : "border-border bg-surface text-text-2 shadow-card hover:border-border-strong hover:text-text",
        "disabled:cursor-not-allowed disabled:opacity-50",
      )}
    >
      {ChipIcon && <ChipIcon {...ICON_PROPS} size={13} />}
      {children}
    </button>
  );
}

const Counter = ({ value, max }: { value: string; max: number }) => (
  <span className={cn("nums", value.length > max * 0.9 ? "text-danger" : "text-text-3")}>
    {value.length.toLocaleString()}/{max.toLocaleString()}
  </span>
);

/** Five-step progress: done steps get a check, the current one is filled. Each step is a button. */
function Stepper({ step, onJump, reached }: { step: number; onJump: (i: number) => void; reached: number }) {
  return (
    <ol className="flex items-center gap-1" aria-label="Steps">
      {STEPS.map((s, i) => {
        const done = i < step;
        const current = i === step;
        const open = i <= reached;
        return (
          <li key={s.id} className="flex items-center gap-1">
            {i > 0 && <span aria-hidden="true" className={cn("h-px w-5 transition-colors duration-300", i <= step ? "bg-accent" : "bg-border-strong")} />}
            <button
              type="button"
              disabled={!open}
              onClick={() => onJump(i)}
              aria-current={current ? "step" : undefined}
              className={cn(
                "flex h-7.5 items-center gap-1.5 rounded-pill pr-2.5 pl-1 text-caption font-medium transition-colors",
                current ? "bg-accent-wash text-accent-text" : open ? "text-text-2 hover:bg-surface-2 hover:text-text" : "text-text-3",
                "disabled:cursor-not-allowed",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-5.5 place-items-center rounded-full border text-caption transition-[background-color,border-color,color] duration-300",
                  done ? "border-accent bg-accent text-paper" : current ? "border-accent bg-surface text-accent-text" : "border-border-strong bg-surface text-text-3",
                )}
              >
                {done ? <Icon.check {...ICON_PROPS} size={11} strokeWidth={3} /> : <span className="nums">{i + 1}</span>}
              </span>
              {s.label}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** Ami's chat bubble: white card, tail toward the avatar. */
function AmiBubble({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("w-fit max-w-[60ch] rounded-bubble rounded-bl-code border border-border bg-surface px-3.5 py-2.5 text-label text-text shadow-card", className)}>
      {children}
    </div>
  );
}

/** Agent avatar: Ami peeking out of a soft tile. */
export function AgentAvatar({ size = 40 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="relative block shrink-0 overflow-hidden rounded-tile border border-border bg-accent-wash"
      style={{ width: size, height: size }}
    >
      <span className="absolute left-1/2 -translate-x-1/2" style={{ top: size * 0.12 }}>
        <AmiMascot pose="idle" height={size * 1.35} label="" style={{ maxWidth: "none" }} />
      </span>
    </span>
  );
}

export interface AgentStudioProps {
  orgId: string;
  /** null = new agent. */
  initial: Agent | null;
  connections: ProviderConnection[];
  onSaved: (agent: Agent, created: boolean) => void;
  onClose: () => void;
  /** Leave the studio for another dashboard page. */
  onNavigate: (path: string) => void;
  /** New agents only: open straight into the editor with this template applied (AGENT_TEMPLATES id). */
  template?: string;
}

export function AgentStudio({ orgId, initial, connections, onSaved, onClose, onNavigate, template }: AgentStudioProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const editorPane = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const tpl = !initial ? AGENT_TEMPLATES.find((t) => t.id === template) : undefined;
  const [stage, setStage] = useState<"start" | "edit">(initial || tpl ? "edit" : "start");
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(initial ? STEPS.length - 1 : 0);
  const [name, setName] = useState(initial?.name ?? tpl?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? tpl?.description ?? "");
  const [instructions, setInstructions] = useState(initial?.instructions ?? tpl?.instructions ?? "");
  const [style, setStyle] = useState(initial?.communication_style ?? tpl?.communication_style ?? "professional");
  const [customStyle, setCustomStyle] = useState(() => !STYLE_PRESETS.some((p) => p.toLowerCase() === (initial?.communication_style ?? tpl?.communication_style ?? "professional").toLowerCase()));
  const [maxCalls, setMaxCalls] = useState(initial?.execution_limits.max_model_calls ?? 40);
  const [maxInput, setMaxInput] = useState(initial?.execution_limits.max_input_tokens ?? 500000);
  const [routes, setRoutes] = useState<Routes>(initial?.model_routes ?? {});
  const [tools, setTools] = useState<Set<ActionTool>>(
    () =>
      new Set(
        initial
          ? initial.permission_policy.allowed_tools.filter((t): t is ActionTool => t !== "read_page" && t !== "point_at")
          : (tpl?.tools ?? []),
      ),
  );
  const [approvalMode, setApprovalMode] = useState<ApprovalMode>(initial?.permission_policy.approval_mode ?? tpl?.approval_mode ?? "every_action");
  const [samples, setSamples] = useState<string[]>(tpl?.sampleQuestions ?? []);
  const [catalogs, setCatalogs] = useState<Record<string, ModelInfo[]>>({});
  const [creditsAvailable, setCreditsAvailable] = useState<number | undefined>(undefined);
  // Knowledge: bases to attach (max 5) and files added right here.
  const [kbases, setKbases] = useState<KnowledgeBase[]>([]);
  const [kcounts, setKcounts] = useState<Record<string, number>>({});
  const [chosenBases, setChosenBases] = useState<string[]>([]);
  const [kError, setKError] = useState("");
  const [kOver, setKOver] = useState(false);
  const kInput = useRef<HTMLInputElement>(null);
  const refreshKnowledge = useCallback(async () => {
    const [b, c] = await Promise.all([listBases(orgId), baseSourceCounts(orgId)]);
    setKbases(b);
    setKcounts(c);
  }, [orgId]);
  useEffect(() => {
    let live = true;
    void refreshKnowledge().catch(() => undefined);
    if (initial) agentBases(initial.id).then((ids) => live && setChosenBases(ids), () => undefined);
    return () => {
      live = false;
    };
  }, [orgId, initial, refreshKnowledge]);
  const uploads = useUploadQueue(orgId, { onChange: () => void refreshKnowledge().catch(() => undefined) });
  const toggleBase = (id: string) =>
    setChosenBases((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= MAX_BASES ? cur : [...cur, id]));
  async function addKnowledgeFiles(files: File[]) {
    setKError("");
    if (!files.length) return;
    const agentName = name.trim();
    if (!agentName) {
      setKError("Name the agent first, so its files have a knowledge base to go into.");
      return;
    }
    const baseName = `${agentName} knowledge`.slice(0, 120);
    try {
      let base = kbases.find((b) => b.name.toLowerCase() === baseName.toLowerCase());
      if (!base && chosenBases.length >= MAX_BASES) {
        setKError("This agent already has 5 knowledge bases. Clear one to choose another.");
        return;
      }
      base ??= await createBase(orgId, baseName, `Files added for ${agentName}.`);
      const id = base.id;
      setChosenBases((cur) => (cur.includes(id) ? cur : [...cur, id].slice(0, MAX_BASES)));
      const rejected = uploads.add(files, id);
      if (rejected.length) setKError(rejected.map((r) => `${r.name}: ${r.reason}`).join(". "));
      await refreshKnowledge();
    } catch (err) {
      setKError(readable(err instanceof Error ? err.message : String(err)));
    }
  }
  useEffect(() => {
    let live = true;
    getCredits(orgId).then((c) => live && setCreditsAvailable(c.available), () => undefined);
    return () => {
      live = false;
    };
  }, [orgId]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [updated, setUpdated] = useState<Set<Field>>(new Set());
  const [turns, setTurns] = useState<Turn[]>([]);
  const [message, setMessage] = useState("");
  const [startPrompt, setStartPrompt] = useState("");
  const [thinking, setThinking] = useState(false);
  const [drafter, setDrafter] = useState("");
  const toast = useToast();
  const active = useMemo(() => connections.filter((c) => !c.revoked_at), [connections]);
  const highlightTimer = useRef<number | undefined>(undefined);

  // Open as a modal so the dashboard behind is inert; return focus to the opener on unmount.
  useEffect(() => {
    const d = dialog.current;
    const opener = document.activeElement as HTMLElement | null;
    if (d && !d.open) {
      try {
        d.showModal();
      } catch {
        d.setAttribute("open", "");
      }
    }
    return () => {
      if (d?.open) d.close();
      if (opener && document.contains(opener)) opener.focus();
      window.clearTimeout(highlightTimer.current);
    };
  }, []);

  const loadCatalogs = useCallback(
    async (quiet: boolean) => {
      setLoadingModels(true);
      const results = await Promise.allSettled(active.map((c) => connectionModels(orgId, c.id)));
      const next: Record<string, ModelInfo[]> = {};
      const failures: string[] = [];
      results.forEach((r, i) => {
        if (r.status === "fulfilled") next[active[i].id] = r.value.models;
        else failures.push(`${active[i].label}: ${r.reason instanceof Error ? r.reason.message : String(r.reason)}`);
      });
      setCatalogs(next);
      setLoadingModels(false);
      if (failures.length && !quiet) toast.show(`Some catalogs didn't load. ${failures.join(" ")}`);
      else if (!quiet) toast.show("Model catalogs reloaded");
    },
    [active, orgId, toast.show],
  );
  // The assistant needs a model list straight away.
  useEffect(() => {
    if (active.length) void loadCatalogs(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active.length]);

  const drafters: Drafter[] = useMemo(
    () =>
      preferOpenAI(active).flatMap((c) =>
        sortDefaultFirst((catalogs[c.id] ?? []).filter((m) => m.capabilities.includes("tool_calling"))).map((m) => ({
          key: `${c.id}::${m.id}`,
          connectionId: c.id,
          model: m.id,
          label: `${modelLabel(m.id)} · ${c.label} · ${fundingLabel(c.funding_source)}`,
        })),
      ),
    [active, catalogs],
  );
  // Prefer the agent's own planning model, then the first eligible one.
  useEffect(() => {
    if (drafter || !drafters.length) return;
    const p = routes.planning;
    const own = drafters.find((d) => d.connectionId === p?.connection_id && d.model === p?.model);
    const preferred = drafters.find((d) => isDefaultModel(d.model)) ?? drafters[0];
    setDrafter((own ?? preferred).key);
  }, [drafters, drafter, routes.planning]);

  // New agents (blank, template or drafted) start on the default model when a connection offers one.
  const planningPrefilled = useRef(false);
  useEffect(() => {
    if (initial || planningPrefilled.current || routes.planning || !active.length) return;
    const r = defaultRoute("planning", active, catalogs);
    if (!r.model) return;
    planningPrefilled.current = true;
    setRoutes((cur) => (cur.planning ? cur : { ...cur, planning: r }));
  }, [initial, active, catalogs, routes.planning]);

  const setRoute = (task: Responsibility, route: ModelRoute | undefined) =>
    setRoutes((cur) => {
      const next = { ...cur };
      if (route) next[task] = route;
      else delete next[task];
      return next;
    });

  const flash = (changed: Set<Field>) => {
    setUpdated(changed);
    window.clearTimeout(highlightTimer.current);
    highlightTimer.current = window.setTimeout(() => setUpdated(new Set()), 2400);
  };

  function apply(s: AgentSuggestion, d: Drafter) {
    const changed = new Set<Field>();
    if (s.name !== name) changed.add("name");
    if (s.description !== description) changed.add("description");
    if (s.instructions !== instructions) changed.add("instructions");
    if (s.communication_style !== style) changed.add("style");
    const nextTools = new Set(s.action_tools.filter((t): t is ActionTool => t === "form_input" || t === "left_click" || t === "navigate"));
    if ([...nextTools].sort().join() !== [...tools].sort().join()) changed.add("tools");
    if (s.approval_mode !== approvalMode) changed.add("approval");
    setName(s.name);
    setDescription(s.description);
    setInstructions(s.instructions);
    setStyle(s.communication_style);
    setCustomStyle(!STYLE_PRESETS.some((p) => p.toLowerCase() === s.communication_style.toLowerCase()));
    setTools(nextTools);
    setApprovalMode(s.approval_mode);
    if (s.starter_questions.length) setSamples(s.starter_questions);
    // An agent needs a planning model; use the drafting model unless one is already chosen.
    if (!routes.planning) setRoute("planning", { connection_id: d.connectionId, model: d.model, parameters: {}, fallbacks: [] });
    flash(changed);
  }

  /** Ask Ami (assistAgent) and apply the suggestion. Resolves true when a draft was applied. */
  async function ask(text: string): Promise<boolean> {
    const prompt = text.trim();
    if (prompt.length < 3 || thinking) return false;
    const d = drafters.find((x) => x.key === drafter);
    if (!d) {
      toast.show("Choose a model for Ami first");
      return false;
    }
    setTurns((cur) => [...cur, { role: "owner", text: prompt }]);
    setMessage("");
    setThinking(true);
    try {
      const current: Partial<AgentDraft> | null =
        name || instructions
          ? {
              name,
              description,
              instructions,
              communication_style: style,
              permission_policy: { require_approval_for_actions: true, allowed_tools: ["read_page", "point_at", ...tools], approval_mode: approvalMode },
            }
          : null;
      const s = await assistAgent(orgId, d.connectionId, d.model, prompt, current);
      apply(s, d);
      setTurns((cur) => [...cur, { role: "ami", text: s.summary, suggestion: s }]);
      return true;
    } catch (e) {
      setTurns((cur) => [...cur, { role: "ami", text: `I couldn't draft that: ${e instanceof Error ? e.message : String(e)}` }]);
      return false;
    } finally {
      setThinking(false);
    }
  }

  function composerKeys(e: KeyboardEvent<HTMLTextAreaElement>, send: () => void) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  }

  const goTo = (i: number) => {
    const next = Math.max(0, Math.min(STEPS.length - 1, i));
    setStep(next);
    setReached((r) => Math.max(r, next));
    editorPane.current?.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  function applyTemplate(t: AgentTemplate) {
    setName(t.name);
    setDescription(t.description);
    setInstructions(t.instructions);
    setStyle(t.communication_style);
    setCustomStyle(!STYLE_PRESETS.some((p) => p.toLowerCase() === t.communication_style.toLowerCase()));
    setTools(new Set(t.tools));
    setApprovalMode(t.approval_mode);
    setSamples(t.sampleQuestions);
    if (!routes.planning) {
      const r = defaultRoute("planning", active, catalogs);
      if (r.model) setRoute("planning", r);
    }
    setStage("edit");
    goTo(0);
    flash(new Set<Field>(["name", "description", "instructions", "style", "tools", "approval"]));
    toast.show(`${t.title} template applied`);
  }

  async function draftFromStart(text: string) {
    if (await ask(text)) {
      setStage("edit");
      goTo(0);
    }
  }

  async function save() {
    setSaveError("");
    if (!name.trim()) {
      setSaveError("Give the agent a name.");
      goTo(0);
      return;
    }
    if (!style.trim()) {
      setSaveError("Choose a communication style.");
      goTo(0);
      return;
    }
    for (const task of RESPONSIBILITIES) {
      const r = routes[task];
      if (!r) continue;
      if (!r.connection_id || !r.model) {
        setSaveError(`Choose a connection and model for ${TASK_LABEL[task].toLowerCase()}, or turn it off.`);
        goTo(2);
        return;
      }
      if (!active.some((c) => c.id === r.connection_id)) {
        setSaveError(`The ${TASK_LABEL[task].toLowerCase()} model uses a revoked connection. Choose another connection.`);
        goTo(2);
        return;
      }
    }
    if (!Number.isFinite(maxCalls) || maxCalls < 1 || maxCalls > 100 || !Number.isFinite(maxInput) || maxInput < 1000 || maxInput > 2000000) {
      setSaveError("Session limits are out of range: 1 to 100 model calls and 1,000 to 2,000,000 input tokens.");
      goTo(3);
      return;
    }
    setBusy(true);
    try {
      const draft: AgentDraft = {
        name: name.trim(),
        description,
        instructions,
        communication_style: style.trim(),
        execution_limits: { max_model_calls: maxCalls, max_input_tokens: maxInput, max_steps: initial?.execution_limits.max_steps ?? 40 },
        permission_policy: { require_approval_for_actions: true, allowed_tools: ["read_page", "point_at", ...tools], approval_mode: approvalMode },
        model_routes: routes,
      };
      const saved = initial ? await updateAgent(initial.id, draft) : await createAgent(orgId, draft);
      try {
        await setAgentBases(orgId, saved.id, chosenBases);
      } catch (err) {
        // The agent is saved; say so rather than lose it.
        toast.show(`Agent saved, but its knowledge could not be attached. ${readable(err instanceof Error ? err.message : String(err))}`);
      }
      onSaved(saved, !initial);
    } catch (err) {
      setSaveError(readable(err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  }

  const toggleTool = (tool: ActionTool, on: boolean) =>
    setTools((cur) => {
      const next = new Set(cur);
      if (on) next.add(tool);
      else next.delete(tool);
      return next;
    });
  const lastAmi = [...turns].reverse().find((t) => t.role === "ami");
  const hasDraft = turns.some((t) => t.suggestion);
  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const canAssist = active.length > 0 && !!drafter;
  const planningModel = routes.planning?.model;
  const recommendedRoute = defaultRoute("planning", active, catalogs);
  const recommended = recommendedRoute.model ? { connectionId: recommendedRoute.connection_id, model: recommendedRoute.model } : undefined;

  const assistantPicker = (
    <div className="relative min-w-0">
      <select
        aria-label="Assistant model"
        title="Assistant model"
        value={drafter}
        disabled={loadingModels || drafters.length === 0}
        onChange={(e) => setDrafter(e.target.value)}
        className="h-7 max-w-56 cursor-pointer appearance-none truncate rounded-md border border-border bg-surface-2 pr-7 pl-2 font-mono text-caption text-text-2 transition-colors hover:text-text disabled:cursor-not-allowed"
      >
        {drafters.length ? (
          drafters.map((d) => (
            <option key={d.key} value={d.key}>
              {d.label}
            </option>
          ))
        ) : (
          <option value="">{loadingModels ? "Loading models…" : "No model with tool calling"}</option>
        )}
      </select>
      <Icon.chevronDown {...ICON_PROPS} size={13} className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-text-3" />
    </div>
  );

  const connectNotice = (
    <Notice
      tone="info"
      title="Ami drafts with one of your model connections."
      action={
        <Button variant="secondary" size="sm" icon={Icon.key} onClick={() => onNavigate("/dashboard/providers")}>
          Connect a provider
        </Button>
      }
    >
      Or start from a template and fill it in by hand.
    </Notice>
  );

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      className="ami-dialog z-dialog m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-surface-2 p-0 text-text"
    >
      <form
        className="flex h-full min-h-0 flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          if (stage !== "edit") return;
          if (isLast) void save();
          else goTo(step + 1);
        }}
      >
        {/* ---------- Header ---------- */}
        <header className="grid h-14 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-4 border-b border-border bg-surface px-5">
          <div className="flex min-w-0 items-center gap-3">
            <AgentAvatar size={32} />
            <div className="flex min-w-0 flex-col">
              <span className="text-caption text-text-3">{initial ? "Edit agent" : "New agent"}</span>
              <h2 id={titleId} className="truncate text-title text-text">
                {name || "Untitled agent"}
              </h2>
            </div>
          </div>
          <div className="justify-self-center">{stage === "edit" && <Stepper step={step} reached={reached} onJump={goTo} />}</div>
          <div className="flex items-center justify-end gap-2">
            {initial && stage === "edit" && !isLast && (
              <Button variant="secondary" icon={Icon.check} disabled={busy || !name.trim()} onClick={() => void save()}>
                {busy ? "Saving…" : "Save agent"}
              </Button>
            )}
            <button
              type="button"
              aria-label="Close the studio"
              title="Close"
              disabled={busy}
              onClick={onClose}
              className="grid size-9 place-items-center rounded-button text-text-3 transition-colors hover:bg-surface-2 hover:text-text"
            >
              <Icon.close {...ICON_PROPS} size={18} />
            </button>
          </div>
        </header>

        {stage === "start" ? (
          /* ---------- Stage 1: how do you want to start? ---------- */
          <div className="ami-scroll min-h-0 flex-1 overflow-y-auto">
            <div className="ami-page-in mx-auto flex max-w-5xl flex-col gap-8 px-8 pt-8 pb-12">
              <div className="flex items-center gap-5">
                <Illustration name="agents" size={128} />
                <div className="flex flex-col gap-1">
                  <h3 className="text-h1 text-text">How do you want to start?</h3>
                  <p className="text-body text-text-2">Describe your business and Ami drafts the agent, or pick a template. You review every field.</p>
                </div>
              </div>

              {/* Describe → AI draft */}
              <section
                aria-labelledby={`${titleId}-describe`}
                className={cn(
                  "relative overflow-hidden rounded-panel border bg-surface p-5 shadow-card transition-[border-color,box-shadow]",
                  thinking ? "border-accent ring-4 ring-accent-wash" : "border-border",
                )}
              >
                <div className="mb-3 flex items-center gap-2">
                  <span className="grid size-7 place-items-center rounded-full bg-accent-wash text-accent-text">
                    <Icon.sparkle {...ICON_PROPS} size={15} />
                  </span>
                  <h4 id={`${titleId}-describe`} className="text-title text-text">
                    Describe your business, Ami drafts it
                  </h4>
                  <span className="rounded-pill bg-accent-wash px-2 py-0.5 text-caption font-medium text-accent-text">Recommended</span>
                </div>
                {active.length === 0 ? (
                  connectNotice
                ) : (
                  <>
                    <label htmlFor={`${titleId}-start`} className="sr-only">
                      Describe your business
                    </label>
                    <div className="rounded-tile border border-border-strong bg-surface transition-[border-color,box-shadow] focus-within:border-focus focus-within:ring-3 focus-within:ring-focus-wash">
                      <textarea
                        id={`${titleId}-start`}
                        autoFocus
                        rows={3}
                        maxLength={4000}
                        disabled={thinking}
                        placeholder="e.g. A barangay office. Help residents find permit requirements and fill the request form."
                        value={startPrompt}
                        onChange={(e) => setStartPrompt(e.target.value)}
                        onKeyDown={(e) => composerKeys(e, () => void draftFromStart(startPrompt))}
                        className="block w-full resize-none bg-transparent px-3.5 pt-3 text-body text-text placeholder:text-text-3 focus-visible:outline-none"
                      />
                      <div className="flex items-center justify-between gap-2 px-2.5 pb-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {EXAMPLES.map((ex) => (
                            <Chip key={ex.label} disabled={thinking} onClick={() => setStartPrompt(ex.text)}>
                              {ex.label}
                            </Chip>
                          ))}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {assistantPicker}
                          <Button
                            icon={thinking ? undefined : Icon.sparkle}
                            disabled={thinking || startPrompt.trim().length < 3 || !drafter}
                            onClick={() => void draftFromStart(startPrompt)}
                          >
                            {thinking ? "Drafting…" : "Draft with Ami"}
                          </Button>
                        </div>
                      </div>
                    </div>
                    {thinking ? (
                      <p role="status" className="ami-fade-in mt-3 flex items-center gap-2 text-label text-text-2">
                        <Icon.processing {...ICON_PROPS} size={14} className="ami-icon-spin text-accent-text" />
                        Ami is drafting the brief, tone and permissions…
                      </p>
                    ) : lastAmi && !lastAmi.suggestion ? (
                      <p role="alert" className="mt-3 text-label text-danger">
                        {lastAmi.text}
                      </p>
                    ) : (
                      <p className="mt-2 text-caption text-text-3">Each request is a metered model call on your connection.</p>
                    )}
                  </>
                )}
              </section>

              {/* Template gallery */}
              <section aria-labelledby={`${titleId}-templates`} className="flex flex-col gap-3">
                <div className="flex items-end justify-between">
                  <div>
                    <h4 id={`${titleId}-templates`} className="text-title text-text">
                      Or start from a template
                    </h4>
                    <p className="text-caption text-text-3">Prefills the brief, tone and website actions. Change anything after.</p>
                  </div>
                  <Button variant="ghost" icon={Icon.edit} onClick={() => { setStage("edit"); goTo(0); }}>
                    Start blank
                  </Button>
                </div>
                <div className="ami-stagger grid grid-cols-3 gap-3">
                  {AGENT_TEMPLATES.map((t) => (
                    <OptionCard key={t.id} illustration={t.illustration} title={t.title} description={t.blurb} disabled={thinking} onClick={() => applyTemplate(t)} />
                  ))}
                </div>
              </section>
            </div>
          </div>
        ) : (
          /* ---------- Stage 2: guided editor + live preview ---------- */
          <>
            <div className="grid min-h-0 flex-1 grid-cols-12">
              <div ref={editorPane} className="ami-scroll col-span-7 min-h-0 overflow-y-auto bg-surface">
                <div key={current.id} className="ami-page-in mx-auto flex max-w-2xl flex-col gap-6 px-8 pt-6 pb-10">
                  {/* Illustrated step header */}
                  <div className="flex items-center gap-4 rounded-panel bg-surface-2 py-2 pr-4 pl-2">
                    <Illustration name={current.illustration} size={104} />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-caption font-medium text-accent-text">
                        Step <span className="nums">{step + 1}</span> of <span className="nums">{STEPS.length}</span>
                      </span>
                      <h3 className="text-h2 text-text">{current.title}</h3>
                      <p className="text-label text-text-2">{current.hint}</p>
                    </div>
                    {current.assist && canAssist && (
                      <Button size="sm" variant="secondary" icon={thinking ? undefined : Icon.sparkle} disabled={thinking} onClick={() => void ask(current.assist!)}>
                        {thinking ? "Improving…" : "Ask Ami to improve"}
                      </Button>
                    )}
                  </div>

                  {saveError && <ErrorNotice title="The agent wasn't saved.">{saveError}</ErrorNotice>}

                  {current.id === "brief" && (
                    <>
                      <Block on={updated.has("name")}>
                        <Group label="Name" hint="What visitors see in the widget header." aside={<span className="text-caption"><Counter value={name} max={80} /></span>}>
                          <TextField label="Agent name" className="[&>label]:sr-only" required maxLength={80} placeholder="e.g. Help desk" value={name} onChange={(e) => setName(e.target.value)} />
                          {!name && (
                            <div className="flex flex-wrap gap-1.5">
                              {AGENT_TEMPLATES.slice(0, 4).map((t) => (
                                <Chip key={t.id} icon={Icon.add} onClick={() => setName(t.name)}>
                                  {t.name}
                                </Chip>
                              ))}
                            </div>
                          )}
                        </Group>
                      </Block>
                      <Block on={updated.has("description")}>
                        <Group label="Description" hint="Who it helps and with what." aside={<span className="text-caption"><Counter value={description} max={1000} /></span>}>
                          <TextField
                            label="Description"
                            className="[&>label]:sr-only"
                            multiline
                            rows={2}
                            maxLength={1000}
                            placeholder="e.g. Answers questions about our services and shows visitors where to book."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                          />
                          {!description && (
                            <div className="flex flex-wrap gap-1.5">
                              {DESCRIPTION_SNIPPETS.map((d) => (
                                <Chip key={d} icon={Icon.add} onClick={() => setDescription(d)}>
                                  {d}
                                </Chip>
                              ))}
                            </div>
                          )}
                        </Group>
                      </Block>
                      <Block on={updated.has("instructions")}>
                        <Group label="Instructions" hint="Its job, business rules and what to decline." aside={<span className="text-caption"><Counter value={instructions} max={16000} /></span>}>
                          <TextField
                            label="Instructions"
                            className="[&>label]:sr-only"
                            multiline
                            rows={8}
                            maxLength={16000}
                            placeholder={"You help visitors with…\nAnswer only from the published knowledge.\nNever…"}
                            value={instructions}
                            onChange={(e) => setInstructions(e.target.value)}
                          />
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-caption text-text-3">Add a rule:</span>
                            {INSTRUCTION_SNIPPETS.map((s) => {
                              const has = instructions.includes(s.text);
                              return (
                                <Chip
                                  key={s.label}
                                  icon={has ? Icon.check : Icon.add}
                                  selected={has}
                                  onClick={() =>
                                    setInstructions((cur) => (has ? cur.replace(s.text, "").replace(/\n{2,}/g, "\n").trim() : `${cur.trim()}${cur.trim() ? "\n" : ""}${s.text}`))
                                  }
                                >
                                  {s.label}
                                </Chip>
                              );
                            })}
                          </div>
                        </Group>
                      </Block>
                      <Block on={updated.has("style")}>
                        <Group label="Communication style" hint="Sets the tone of every answer.">
                          <div role="radiogroup" aria-label="Communication style" className="flex flex-wrap gap-1.5">
                            {STYLE_PRESETS.map((p) => (
                              <Chip
                                key={p}
                                selected={!customStyle && style.toLowerCase() === p.toLowerCase()}
                                onClick={() => {
                                  setCustomStyle(false);
                                  setStyle(p);
                                }}
                              >
                                {p}
                              </Chip>
                            ))}
                            <Chip icon={Icon.edit} selected={customStyle} onClick={() => setCustomStyle(true)}>
                              Custom
                            </Chip>
                          </div>
                          {customStyle && (
                            <TextField
                              label="Custom style"
                              className="ami-expand [&>label]:sr-only"
                              required
                              maxLength={100}
                              autoFocus
                              placeholder="e.g. Calm and reassuring, like a clinic receptionist"
                              value={style}
                              onChange={(e) => setStyle(e.target.value)}
                            />
                          )}
                        </Group>
                      </Block>
                    </>
                  )}

                  {current.id === "website" && (
                    <>
                      <Group label="Always on" hint="Every agent can do these.">
                        <div className="flex flex-wrap gap-1.5">
                          {["Reads the page", "Points at the right control"].map((t) => (
                            <span key={t} className="inline-flex h-7.5 items-center gap-1.5 rounded-pill border border-border bg-surface-2 px-3 text-caption font-medium text-text-2">
                              <Icon.check {...ICON_PROPS} size={13} className="text-accent-text" />
                              {t}
                            </span>
                          ))}
                        </div>
                      </Group>
                      <Block on={updated.has("tools")}>
                        <fieldset className="flex flex-col gap-2.5">
                          <legend className="text-label font-semibold text-text">What it may do</legend>
                          <p className="-mt-1.5 text-caption text-text-3">Turn on only what your visitors need.</p>
                          <div className="grid grid-cols-3 gap-2.5">
                            {ACTION_TOOLS.map(({ tool, label, hint }) => {
                              const on = tools.has(tool);
                              return (
                                <label
                                  key={tool}
                                  className={cn(
                                    "ami-lift relative flex cursor-pointer flex-col gap-1.5 rounded-panel border p-3 shadow-card",
                                    on ? "border-accent bg-accent-wash" : "border-border bg-surface",
                                  )}
                                >
                                  <input type="checkbox" className="peer sr-only" checked={on} onChange={(e) => toggleTool(tool, e.target.checked)} />
                                  <span
                                    aria-hidden="true"
                                    className={cn(
                                      "relative h-4.5 w-8 rounded-pill transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-focus",
                                      on ? "bg-accent" : "bg-border-strong",
                                    )}
                                  >
                                    <span className={cn("absolute top-0.5 left-0.5 size-3.5 rounded-full bg-paper shadow-card transition-transform duration-200", on && "translate-x-3.5")} />
                                  </span>
                                  <span className="text-label font-medium text-text">{label}</span>
                                  <span className="text-caption text-text-2">{hint}</span>
                                </label>
                              );
                            })}
                          </div>
                        </fieldset>
                      </Block>
                      <Block on={updated.has("approval")}>
                        <fieldset className="flex flex-col gap-2.5">
                          <legend className="text-label font-semibold text-text">When visitors approve</legend>
                          <div role="radiogroup" aria-label="When visitors approve" className="grid grid-cols-2 gap-2.5">
                            {(
                              [
                                { value: "every_action", label: "Every action", hint: "Visitors approve each click, field and page change." },
                                { value: "consequential_only", label: "Only changes", hint: "Routine steps run on their own; saving and submitting need approval." },
                              ] as const
                            ).map((o) => {
                              const on = approvalMode === o.value;
                              return (
                                <label
                                  key={o.value}
                                  className={cn(
                                    "ami-lift flex cursor-pointer items-start gap-2.5 rounded-panel border p-3 shadow-card",
                                    on ? "border-accent bg-accent-wash" : "border-border bg-surface",
                                  )}
                                >
                                  <input
                                    type="radio"
                                    name={`${titleId}-approval`}
                                    className="peer sr-only"
                                    checked={on}
                                    onChange={() => setApprovalMode(o.value)}
                                  />
                                  <span
                                    aria-hidden="true"
                                    className={cn(
                                      "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-focus",
                                      on ? "border-accent bg-accent" : "border-border-strong bg-surface",
                                    )}
                                  >
                                    {on && <span className="size-1.5 rounded-full bg-paper" />}
                                  </span>
                                  <span className="flex flex-col gap-0.5">
                                    <span className="text-label font-medium text-text">{o.label}</span>
                                    <span className="text-caption text-text-2">{o.hint}</span>
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                          <p className="flex items-center gap-1.5 text-caption text-text-3">
                            <Icon.shield {...ICON_PROPS} size={13} />
                            Ami never presses delete, send, pay, invite or cancel. The visitor does.
                          </p>
                        </fieldset>
                      </Block>
                    </>
                  )}

                  {current.id === "models" && (
                    <>
                      {active.length === 0 && connectNotice}
                      {active.length > 0 && !planningModel && recommended && (
                        <div className="ami-fade-in flex items-center gap-3 rounded-panel border border-accent-wash bg-accent-wash px-3.5 py-2.5">
                          <Icon.sparkle {...ICON_PROPS} size={16} className="shrink-0 text-accent-text" />
                          <p className="min-w-0 flex-1 text-label text-text">
                            Recommended: {isDefaultModel(recommended.model) ? <span className="font-medium">{DEFAULT_MODEL_LABEL}</span> : <span className="font-mono text-caption">{recommended.model}</span>}
                            <span className="text-text-3"> · supports tool calling</span>
                          </p>
                          <Button
                            size="sm"
                            onClick={() => setRoute("planning", { connection_id: recommended.connectionId, model: recommended.model, parameters: {}, fallbacks: [] })}
                          >
                            Use it
                          </Button>
                        </div>
                      )}
                      <Group
                        label="Planning"
                        hint={`Needs ${capText(REQUIRED.planning)}.`}
                        aside={
                          <Button size="sm" variant="ghost" icon={loadingModels ? undefined : Icon.retry} disabled={loadingModels || active.length === 0} onClick={() => void loadCatalogs(false)}>
                            {loadingModels ? "Loading catalogs…" : "Reload catalogs"}
                          </Button>
                        }
                      >
                        <RouteFields
                          creditsAvailable={creditsAvailable}
                          task="planning"
                          value={routes.planning ?? { connection_id: "", model: "", parameters: {}, fallbacks: [] }}
                          onChange={(r) => setRoute("planning", !r.connection_id ? undefined : { ...r, fallbacks: routes.planning?.fallbacks ?? [] })}
                          connections={connections}
                          catalogs={catalogs}
                        />
                      </Group>
                      <div className="flex flex-col gap-3 border-t border-border pt-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="-ml-2 self-start"
                          icon={showMore ? Icon.less : Icon.more}
                          aria-expanded={showMore}
                          onClick={() => setShowMore((v) => !v)}
                        >
                          {showMore ? "Hide additional model assignments" : "Additional model assignments"}
                        </Button>
                        {showMore &&
                          RESPONSIBILITIES.filter((t) => t !== "planning").map((task) => {
                            const route = routes[task];
                            return (
                              <div key={task} className="ami-expand flex flex-col gap-2 rounded-tile border border-border p-3">
                                <div className="flex items-center justify-between gap-3">
                                  <Checkbox
                                    label={TASK_LABEL[task]}
                                    checked={!!route}
                                    onChange={(e) => setRoute(task, e.target.checked ? defaultRoute(task, active, catalogs) : undefined)}
                                  />
                                  <Tag>{capText(REQUIRED[task])}</Tag>
                                </div>
                                {route && (
                                  <RouteFields
                          creditsAvailable={creditsAvailable}
                                    task={task}
                                    value={route}
                                    onChange={(r) => setRoute(task, { ...r, fallbacks: route.fallbacks ?? [] })}
                                    connections={connections}
                                    catalogs={catalogs}
                                  />
                                )}
                              </div>
                            );
                          })}
                      </div>
                    </>
                  )}

                  {current.id === "limits" && (
                    <>
                      <Group label="Pick a preset" hint="You can fine-tune the numbers below.">
                        <div role="radiogroup" aria-label="Session limit preset" className="grid grid-cols-3 gap-2.5">
                          {LIMIT_PRESETS.map((p) => {
                            const on = maxCalls === p.calls && maxInput === p.tokens;
                            return (
                              <button
                                key={p.id}
                                type="button"
                                role="radio"
                                aria-checked={on}
                                onClick={() => {
                                  setMaxCalls(p.calls);
                                  setMaxInput(p.tokens);
                                }}
                                className={cn(
                                  "ami-lift flex flex-col gap-1 rounded-panel border p-3 text-left shadow-card",
                                  on ? "border-accent bg-accent-wash" : "border-border bg-surface",
                                )}
                              >
                                <span className="text-label font-medium text-text">{p.label}</span>
                                <span className="text-caption text-text-2">{p.hint}</span>
                                <span className="mt-1 text-caption text-text-3">
                                  <span className="nums">{p.calls}</span> calls · <span className="nums">{(p.tokens / 1000).toLocaleString()}k</span> tokens
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </Group>
                      <Group label="Custom">
                        <div className="grid grid-cols-2 gap-3">
                          <TextField
                            label="Max model calls"
                            helper="1 to 100 per session"
                            type="number"
                            required
                            min={1}
                            max={100}
                            value={maxCalls}
                            onChange={(e) => setMaxCalls(Number(e.target.value))}
                          />
                          <TextField
                            label="Max input tokens"
                            helper="1,000 to 2,000,000 per session"
                            type="number"
                            required
                            min={1000}
                            max={2000000}
                            value={maxInput}
                            onChange={(e) => setMaxInput(Number(e.target.value))}
                          />
                        </div>
                      </Group>
                    </>
                  )}

                  {current.id === "knowledge" && (
                    <>
                      <Group
                        label="Knowledge bases"
                        hint={chosenBases.length >= MAX_BASES ? "Clear one to choose another." : `Choose up to ${MAX_BASES}.`}
                        aside={<span className="nums text-caption text-text-3">{chosenBases.length} of {MAX_BASES}</span>}
                      >
                        {kbases.length === 0 ? (
                          <p className="rounded-panel border border-dashed border-border-strong px-4 py-3 text-label text-text-2">
                            No knowledge bases yet. Add files below and Ami makes one for this agent.
                          </p>
                        ) : (
                          <ul className="flex flex-col gap-1.5" aria-label="Knowledge bases">
                            {kbases.map((b) => {
                              const on = chosenBases.includes(b.id);
                              const locked = !on && chosenBases.length >= MAX_BASES;
                              return (
                                <li key={b.id}>
                                  <label
                                    className={cn(
                                      "flex items-center gap-3 rounded-panel border px-3.5 py-2.5 transition-colors",
                                      on ? "border-accent bg-accent-wash" : "border-border bg-surface hover:bg-surface-2",
                                      locked && "cursor-not-allowed opacity-60 hover:bg-surface",
                                    )}
                                  >
                                    <input type="checkbox" aria-label={b.name} className="size-4 shrink-0 accent-[var(--color-accent)]" checked={on} disabled={locked} onChange={() => toggleBase(b.id)} />
                                    <span className="flex min-w-0 flex-1 flex-col">
                                      <span className="truncate text-row text-text">{b.name}</span>
                                      {b.description && <span className="truncate text-caption text-text-3">{b.description}</span>}
                                    </span>
                                    <span className="nums shrink-0 text-caption text-text-3">
                                      {(kcounts[b.id] ?? 0).toLocaleString()} {(kcounts[b.id] ?? 0) === 1 ? "source" : "sources"}
                                    </span>
                                  </label>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </Group>
                      <Group label="Add files" hint={`They go into "${(name.trim() || "Agent")} knowledge" and are attached to this agent.`}>
                        <div
                          onDragOver={(e) => {
                            if (!Array.from(e.dataTransfer.types).includes("Files")) return;
                            e.preventDefault();
                            setKOver(true);
                          }}
                          onDragLeave={() => setKOver(false)}
                          onDrop={(e) => {
                            e.preventDefault();
                            setKOver(false);
                            void addKnowledgeFiles(Array.from(e.dataTransfer.files));
                          }}
                          className={cn(
                            "flex flex-col items-center gap-1.5 rounded-panel border-[1.5px] border-dashed px-6 py-5 text-center transition-colors",
                            kOver ? "border-accent bg-accent-wash" : "border-border-strong bg-surface-2",
                          )}
                        >
                          <Icon.upload {...ICON_PROPS} size={20} className="text-text-3" />
                          <p className="text-row text-text">{kOver ? "Let go to add them" : "Drag documents here"}</p>
                          <p className="text-caption text-text-3">PDF, DOCX, PPTX, Markdown or text · up to 25 MB each</p>
                          <Button variant="secondary" size="sm" icon={Icon.upload} className="mt-1" onClick={() => kInput.current?.click()}>
                            Browse files
                          </Button>
                          <input
                            ref={kInput}
                            type="file"
                            multiple
                            accept={ACCEPT}
                            tabIndex={-1}
                            aria-hidden="true"
                            className="hidden"
                            onChange={(e) => {
                              void addKnowledgeFiles(Array.from(e.currentTarget.files ?? []));
                              e.currentTarget.value = "";
                            }}
                          />
                        </div>
                        {kError && <p role="alert" className="text-caption text-danger">{kError}</p>}
                        <UploadQueueList items={uploads.items} onClear={uploads.clear} />
                      </Group>
                    </>
                  )}

                  {current.id === "review" && (
                    <>
                      <ul className="ami-stagger flex flex-col divide-y divide-border rounded-panel border border-border bg-surface">
                        {[
                          { ok: !!name.trim(), label: "Name", value: name.trim() || "Not named yet", step: 0 },
                          {
                            ok: instructions.trim().length >= 20,
                            label: "Instructions",
                            value: instructions.trim() ? `${instructions.trim().split("\n")[0].slice(0, 80)}${instructions.length > 80 ? "…" : ""}` : "Add a few rules so answers stay on topic",
                            step: 0,
                          },
                          { ok: !!style.trim(), label: "Style", value: style || "Choose a style", step: 0 },
                          {
                            ok: true,
                            label: "On your website",
                            value: tools.size
                              ? `${ACTION_TOOLS.filter((a) => tools.has(a.tool))
                                  .map((a, i) => (i === 0 ? a.label : a.label.toLowerCase()))
                                  .join(", ")} · ${approvalMode === "every_action" ? "approve every action" : "approve changes only"}`
                              : "Answers and guidance only",
                            step: 1,
                          },
                          {
                            ok: !!planningModel,
                            label: "Planning model",
                            value: planningModel ? (isDefaultModel(planningModel) ? `${DEFAULT_MODEL_LABEL} (${planningModel})` : planningModel) : "Choose one so the agent can answer",
                            step: 2,
                            mono: !!planningModel && !isDefaultModel(planningModel),
                          },
                          { ok: true, label: "Limits", value: `${maxCalls} calls · ${maxInput.toLocaleString()} tokens per session`, step: 3 },
                        ].map((row) => (
                          <li key={row.label} className="flex items-center gap-3 px-4 py-3">
                            <span
                              aria-hidden="true"
                              className={cn(
                                "grid size-6 shrink-0 place-items-center rounded-full",
                                row.ok ? "bg-accent-wash text-accent-text" : "bg-surface-2 text-text-3",
                              )}
                            >
                              {row.ok ? <Icon.check {...ICON_PROPS} size={13} strokeWidth={2.5} /> : <Icon.info {...ICON_PROPS} size={14} />}
                            </span>
                            <div className="flex min-w-0 flex-1 flex-col">
                              <span className="text-caption text-text-3">{row.label}</span>
                              <span className={cn("truncate text-label", row.ok ? "text-text" : "text-text-2", row.mono && "font-mono text-caption")}>{row.value}</span>
                            </div>
                            <Button size="sm" variant="ghost" onClick={() => goTo(row.step)}>
                              Edit
                            </Button>
                          </li>
                        ))}
                      </ul>
                      <Notice tone="info" title={chosenBases.length ? `${chosenBases.length} knowledge ${chosenBases.length === 1 ? "base" : "bases"} attached.` : "No knowledge attached. That's fine: Ami answers from its instructions and the website."}>
                        Passwords, payment cards and one-time codes always stay off limits.
                      </Notice>
                    </>
                  )}
                </div>
              </div>

              {/* ---------- Live preview + Ask Ami ---------- */}
              <aside aria-label="Live preview" className="col-span-5 flex min-h-0 flex-col border-l border-border bg-surface-2">
                <div className="ami-scroll flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 pt-6 pb-4">
                  <div className="flex items-center justify-between">
                    <p className="text-caption font-medium text-text-3">Live preview</p>
                    <span className="inline-flex items-center gap-1.5 text-caption text-text-3">
                      <span className="size-1.5 rounded-full bg-accent" /> What visitors see
                    </span>
                  </div>
                  <Preview
                    name={name}
                    description={description}
                    style={style}
                    samples={samples}
                    tools={tools}
                    approvalMode={approvalMode}
                    model={planningModel}
                    thinking={thinking}
                  />
                </div>

                <div className="flex flex-col gap-2 border-t border-border bg-surface px-5 py-4">
                  {active.length === 0 ? (
                    connectNotice
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor={`${titleId}-composer`} className="flex items-center gap-1.5 text-label font-medium text-text">
                          <Icon.sparkle {...ICON_PROPS} size={14} className="text-accent-text" />
                          Ask Ami for a change
                        </label>
                        {assistantPicker}
                      </div>
                      {lastAmi && (
                        <div className="ami-fade-in flex items-start gap-2">
                          <AgentAvatar size={24} />
                          <AmiBubble className={cn("py-2", !lastAmi.suggestion && "border-danger/30 text-danger")}>{lastAmi.text}</AmiBubble>
                        </div>
                      )}
                      {hasDraft && !thinking && (
                        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick changes">
                          {REFINEMENTS.map((r) => (
                            <Chip key={r} onClick={() => void ask(r)}>
                              {r}
                            </Chip>
                          ))}
                        </div>
                      )}
                      <div className="flex items-end gap-2 rounded-tile border border-border-strong bg-surface p-1.5 pl-3 transition-[border-color,box-shadow] focus-within:border-focus focus-within:ring-3 focus-within:ring-focus-wash">
                        <textarea
                          id={`${titleId}-composer`}
                          rows={1}
                          maxLength={4000}
                          placeholder={hasDraft ? "Make it more formal…" : "e.g. Make it read-only and friendlier"}
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          onKeyDown={(e) => composerKeys(e, () => void ask(message))}
                          className="block max-h-28 min-h-7 flex-1 resize-none bg-transparent py-1 text-label text-text placeholder:text-text-3 focus-visible:outline-none [field-sizing:content]"
                        />
                        <Button size="sm" icon={thinking ? undefined : Icon.ask} disabled={thinking || message.trim().length < 3 || !drafter} onClick={() => void ask(message)}>
                          {thinking ? "Working…" : "Send"}
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              </aside>
            </div>

            {/* ---------- Sticky footer ---------- */}
            <footer className="flex h-16 shrink-0 items-center justify-between gap-4 border-t border-border bg-surface px-6">
              <Button variant="ghost" icon={Icon.back} disabled={step === 0 || busy} onClick={() => goTo(step - 1)}>
                Back
              </Button>
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {STEPS.map((s, i) => (
                  <span key={s.id} className={cn("h-1.5 rounded-full transition-all duration-300", i === step ? "w-6 bg-accent" : i < step ? "w-1.5 bg-accent/50" : "w-1.5 bg-border-strong")} />
                ))}
              </div>
              {isLast ? (
                <Button type="submit" icon={busy ? undefined : Icon.check} disabled={busy || !name.trim()}>
                  {busy ? "Saving…" : initial ? "Save agent" : "Create agent"}
                </Button>
              ) : (
                <Button type="submit">
                  Next: {STEPS[step + 1].label}
                  <Icon.next {...ICON_PROPS} size={16} className="-mr-0.5" />
                </Button>
              )}
            </footer>
          </>
        )}
      </form>
      <Toast {...toast.props} />
    </dialog>
  );
}

/** A mini website widget that updates as the owner types. */
function Preview({
  name,
  description,
  style,
  samples,
  tools,
  approvalMode,
  model,
  thinking,
}: {
  name: string;
  description: string;
  style: string;
  samples: string[];
  tools: Set<ActionTool>;
  approvalMode: ApprovalMode;
  model?: string;
  thinking: boolean;
}) {
  const questions = samples.length ? samples.slice(0, 3) : ["What can you help me with?", "Where do I start?"];
  const can = ["Reads the page", "Points at controls", ...ACTION_TOOLS.filter((a) => tools.has(a.tool)).map((a) => a.label)];
  return (
    <div className="flex flex-col gap-3">
      <div className={cn("relative overflow-hidden rounded-panel border border-border bg-surface shadow-overlay transition-opacity", thinking && "opacity-70")}>
        <div className="flex items-center gap-2.5 border-b border-border px-3.5 py-2.5">
          <AgentAvatar size={30} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-label font-semibold text-text">{name.trim() || "Your agent"}</span>
            <span className="flex items-center gap-1 text-caption text-text-3">
              <span className="size-1.5 rounded-full bg-accent" /> Answers come from what you publish.
            </span>
          </div>
          <Icon.close {...ICON_PROPS} size={14} className="text-text-3" />
        </div>
        <div className="flex flex-col gap-2.5 bg-surface-2 px-3.5 py-3.5">
          <AmiBubble key={`${name}|${style}`} className="ami-fade-in">
            {greetingFor(name, style, description)}
          </AmiBubble>
          <div className="flex flex-col items-end gap-1.5">
            {questions.map((q) => (
              <span key={q} className="ami-fade-in rounded-pill border border-border bg-surface px-3 py-1 text-caption text-text-2">
                {q}
              </span>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2 border-t border-border px-3.5 py-2.5">
          <span className="flex-1 text-caption text-text-3">Ask a question…</span>
          <span className="grid size-6 place-items-center rounded-full bg-inverse text-inverse-text">
            <Icon.ask {...ICON_PROPS} size={12} />
          </span>
        </div>
        {thinking && (
          <div role="status" className="ami-fade-in absolute inset-0 grid place-items-center bg-surface/60">
            <div className="flex flex-col items-center gap-2">
              <span className="ami-float">
                <AmiMascot pose={MOMENT_POSE.thinking} height={56} label="" />
              </span>
              <span className="text-caption font-medium text-text-2">Ami is drafting…</span>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2 rounded-panel border border-border bg-surface p-3.5">
        <p className="text-caption font-medium text-text-3">This agent can</p>
        <div className="flex flex-wrap gap-1.5">
          {can.map((c) => (
            <span key={c} className="ami-fade-in inline-flex h-6 items-center gap-1 rounded-pill bg-accent-wash px-2 text-caption font-medium text-accent-text">
              <Icon.check {...ICON_PROPS} size={11} strokeWidth={2.5} />
              {c}
            </span>
          ))}
        </div>
        <p className="flex items-center gap-1.5 text-caption text-text-2">
          <Icon.shield {...ICON_PROPS} size={13} className="text-text-3" />
          {tools.size === 0 ? "Answers and guidance only." : approvalMode === "every_action" ? "Visitors approve every action." : "Visitors approve changes; routine steps run."}
        </p>
        <div className="mt-1 flex items-center justify-between gap-2 border-t border-border pt-2">
          <span className="text-caption text-text-3">Planning model</span>
          {model ? (
            <span title={model} className="truncate rounded-md bg-surface-2 px-1.5 py-0.5 text-caption text-text-2">
              {isDefaultModel(model) ? DEFAULT_MODEL_LABEL : <span className="font-mono">{model}</span>}
            </span>
          ) : (
            <span className="text-caption font-medium text-danger">Not chosen yet</span>
          )}
        </div>
      </div>
    </div>
  );
}
