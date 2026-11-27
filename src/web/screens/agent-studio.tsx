// Agent studio. Full-window modal:
// "Design with Ami" drafts the agent from a plain description on the left; the editable
// configuration on the right shows every change before anything is saved.
import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { AmiHeadMark, AmiSprite, MOMENT_POSE } from "../../brand";
import {
  Button,
  ChatBubble,
  Checkbox,
  ErrorNotice,
  Notice,
  Panel,
  SegmentedControl,
  Select,
  Tag,
  TextField,
  Toast,
  cn,
  useToast,
} from "../../components/ui";
import {
  RESPONSIBILITIES,
  assistAgent,
  connectionModels,
  createAgent,
  fundingLabel,
  getCredits,
  updateAgent,
  type Agent,
  type AgentDraft,
  type AgentSuggestion,
  type ApprovalMode,
  type ModelInfo,
  type ModelRoute,
  type ProviderConnection,
  type Responsibility,
  type ToolName,
} from "../api";

type ActionTool = Extract<ToolName, "form_input" | "left_click" | "navigate">;
type Field = "name" | "description" | "instructions" | "style" | "tools" | "approval";
type Routes = Partial<Record<Responsibility, ModelRoute>>;
type Params = NonNullable<ModelRoute["parameters"]>;

const ACTION_TOOLS: { tool: ActionTool; label: string }[] = [
  { tool: "form_input", label: "Fill ordinary fields" },
  { tool: "left_click", label: "Click page controls" },
  { tool: "navigate", label: "Move between pages of your app" },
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

/** Starting points for a first prompt; each is a complete description the model can work from. */
const EXAMPLES = [
  "An online clothing store. Help shoppers with sizes, shipping times and returns, and open the right product page.",
  "A B2B analytics app. Guide new users through creating their first dashboard and inviting teammates.",
  "A dental clinic website. Answer questions about services and opening hours. No actions, read-only.",
];
const REFINEMENTS = [
  "Make the tone friendlier",
  "Read-only: answers and guidance, no actions",
  "Let it fill forms and move between pages",
  "Add a rule: never discuss pricing, send people to sales",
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
    ...models.filter((m) => eligible(task, m)).map((m) => ({ value: m.id, label: m.id })),
  ];
  const setParam = (key: keyof Params, raw: string) => {
    const next: Params = { ...params };
    if (raw === "") delete next[key];
    else next[key] = Number(raw);
    onChange({ ...value, parameters: next });
  };
  const caps = models.find((m) => m.id === value.model)?.capabilities;
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <Select
          label="Connection"
          value={value.connection_id}
          options={connectionOptions}
          onChange={(e) => onChange({ ...value, connection_id: e.target.value, model: "" })}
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
      {current?.funding_source === "platform" && !current.revoked_at && creditsAvailable === 0 && (
        <Notice title="This workspace has no Ami credits yet." />
      )}
      {current?.revoked_at && (
        <p className="text-caption text-danger">This connection was revoked. Choose another one before saving.</p>
      )}
      <details className="group">
        <summary className="flex min-h-11 cursor-pointer items-center text-label text-text-2 hover:text-text">Generation settings</summary>
        <div className="grid grid-cols-2 gap-3 pt-2">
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

/** A form block that briefly washes green when Ami changed it. */
function Block({ on, children, className }: { on: boolean; children: ReactNode; className?: string }) {
  return (
    <div className={cn("-mx-2 rounded-button px-2 py-1 transition-colors duration-300", on && "bg-accent-wash", className)}>{children}</div>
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
}

export function AgentStudio({ orgId, initial, connections, onSaved, onClose, onNavigate }: AgentStudioProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [instructions, setInstructions] = useState(initial?.instructions ?? "");
  const [style, setStyle] = useState(initial?.communication_style ?? "professional");
  const [maxCalls, setMaxCalls] = useState(initial?.execution_limits.max_model_calls ?? 40);
  const [maxInput, setMaxInput] = useState(initial?.execution_limits.max_input_tokens ?? 500000);
  const [routes, setRoutes] = useState<Routes>(initial?.model_routes ?? {});
  const [tools, setTools] = useState<Set<ActionTool>>(
    () => new Set((initial?.permission_policy.allowed_tools ?? []).filter((t): t is ActionTool => t !== "read_page" && t !== "point_at")),
  );
  const [approvalMode, setApprovalMode] = useState<ApprovalMode>(initial?.permission_policy.approval_mode ?? "every_action");
  const [catalogs, setCatalogs] = useState<Record<string, ModelInfo[]>>({});
  const [loadingModels, setLoadingModels] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [updated, setUpdated] = useState<Set<Field>>(new Set());
  const [turns, setTurns] = useState<Turn[]>([]);
  const [message, setMessage] = useState("");
  const [thinking, setThinking] = useState(false);
  const [drafter, setDrafter] = useState("");
  const [creditsAvailable, setCreditsAvailable] = useState<number | undefined>(undefined);
  useEffect(() => {
    let live = true;
    getCredits(orgId).then((c) => live && setCreditsAvailable(c.available), () => undefined);
    return () => {
      live = false;
    };
  }, [orgId]);
  const toast = useToast();
  const active = useMemo(() => connections.filter((c) => !c.revoked_at), [connections]);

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
      active.flatMap((c) =>
        (catalogs[c.id] ?? []).filter((m) => m.capabilities.includes("tool_calling")).map((m) => ({
          key: `${c.id}::${m.id}`,
          connectionId: c.id,
          model: m.id,
          label: `${m.id} · ${c.label} · ${fundingLabel(c.funding_source)}`,
        })),
      ),
    [active, catalogs],
  );
  // Prefer the agent's own planning model, then the first eligible one.
  useEffect(() => {
    if (drafter || !drafters.length) return;
    const p = routes.planning;
    const own = drafters.find((d) => d.connectionId === p?.connection_id && d.model === p?.model);
    setDrafter((own ?? drafters[0]).key);
  }, [drafters, drafter, routes.planning]);

  useEffect(() => {
    transcript.current?.scrollTo({ top: transcript.current.scrollHeight, behavior: "smooth" });
  }, [turns, thinking]);

  const setRoute = (task: Responsibility, route: ModelRoute | undefined) =>
    setRoutes((cur) => {
      const next = { ...cur };
      if (route) next[task] = route;
      else delete next[task];
      return next;
    });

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
    setTools(nextTools);
    setApprovalMode(s.approval_mode);
    // An agent needs a planning model; use the drafting model unless one is already chosen.
    if (!routes.planning) setRoute("planning", { connection_id: d.connectionId, model: d.model, parameters: {}, fallbacks: [] });
    setUpdated(changed);
    window.setTimeout(() => setUpdated(new Set()), 2400);
  }

  async function ask(text: string) {
    const prompt = text.trim();
    if (prompt.length < 3 || thinking) return;
    const d = drafters.find((x) => x.key === drafter);
    if (!d) {
      toast.show("Choose a model for Ami first");
      return;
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
    } catch (e) {
      setTurns((cur) => [...cur, { role: "ami", text: `I couldn't draft that: ${e instanceof Error ? e.message : String(e)}` }]);
    } finally {
      setThinking(false);
    }
  }

  function composerKeys(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void ask(message);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaveError("");
    for (const task of RESPONSIBILITIES) {
      const r = routes[task];
      if (!r) continue;
      if (!r.connection_id || !r.model) {
        setSaveError(`Choose a connection and model for ${TASK_LABEL[task].toLowerCase()}, or turn it off.`);
        return;
      }
      if (!active.some((c) => c.id === r.connection_id)) {
        setSaveError(`The ${TASK_LABEL[task].toLowerCase()} model uses a revoked connection. Choose another connection.`);
        return;
      }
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
  const hasDraft = turns.some((t) => t.suggestion);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      className="z-dialog m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-bg p-0 text-text backdrop:bg-ink/40"
    >
      <form className="flex h-full min-h-0 flex-col" onSubmit={(e) => void submit(e)}>
        <header className="flex items-center justify-between gap-6 border-b border-border bg-surface px-8 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <AmiHeadMark size={40} label="" />
            <div className="min-w-0">
              <p className="eyebrow">{initial ? "Edit agent" : "New agent"}</p>
              <h2 id={titleId} className="truncate font-display text-h2 text-text">
                {name || "Untitled agent"}
              </h2>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <Button variant="secondary" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !name.trim()}>
              {busy ? "Saving…" : initial ? "Save agent" : "Create agent"}
            </Button>
          </div>
        </header>
        {saveError && (
          <div className="border-b border-border px-8 py-3">
            <ErrorNotice title="The agent wasn't saved.">{saveError}</ErrorNotice>
          </div>
        )}

        <div className="grid min-h-0 flex-1 grid-cols-5">
          {/* ---------- Design with Ami ---------- */}
          <section aria-labelledby={`${titleId}-assist`} className="col-span-2 flex min-h-0 flex-col border-r border-border bg-surface-2">
            <div className="px-6 pt-6 pb-4">
              <h3 id={`${titleId}-assist`} className="font-display text-title text-text">
                Design with Ami
              </h3>
              <p className="mt-1 text-label text-text-2">Describe the job. Ami drafts it; you review every field.</p>
            </div>

            <div ref={transcript} aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 pb-4">
              {turns.length === 0 && (
                <div className="flex flex-col gap-4">
                  <div className="flex items-end gap-3">
                    <AmiSprite pose={MOMENT_POSE.onboarding} scale={3} label="Ami waving" />
                    <ChatBubble from="ami">
                      {initial
                        ? "Tell me what to change, or describe the agent again from scratch."
                        : "What does your business do, and how should your assistant help visitors?"}
                    </ChatBubble>
                  </div>
                  {!initial && (
                    <ul className="flex flex-col gap-2" aria-label="Example descriptions">
                      {EXAMPLES.map((ex) => (
                        <li key={ex}>
                          <button
                            type="button"
                            disabled={!drafter || thinking}
                            onClick={() => void ask(ex)}
                            className="w-full rounded-button border border-border bg-surface px-4 py-3 text-left text-label text-text transition-colors hover:bg-bg disabled:cursor-not-allowed disabled:text-disabled-text"
                          >
                            {ex}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              {turns.map((t, i) =>
                t.role === "owner" ? (
                  <ChatBubble key={i} from="user">
                    {t.text}
                  </ChatBubble>
                ) : (
                  <div key={i} className="flex items-start gap-2">
                    <AmiHeadMark size={28} label="" className="mt-1 shrink-0" />
                    <div className="flex min-w-0 flex-col gap-2">
                      <ChatBubble from="ami">{t.text}</ChatBubble>
                      {t.suggestion && (
                        <>
                          <p className="text-caption text-text-3">Applied to the agent on the right.</p>
                          {t.suggestion.starter_questions.length > 0 && (
                            <div className="rounded-button border border-border bg-surface px-4 py-3">
                              <p className="eyebrow">Try asking it</p>
                              <ul className="mt-2 flex flex-col gap-1.5 text-label text-text">
                                {t.suggestion.starter_questions.map((q) => (
                                  <li key={q}>{q}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ),
              )}
              {thinking && (
                <div role="status" className="flex items-center gap-3">
                  <AmiSprite pose={MOMENT_POSE.thinking} scale={2} label="Ami thinking" />
                  <p className="text-label text-text-2">Drafting your agent…</p>
                </div>
              )}
            </div>

            {hasDraft && !thinking && (
              <div className="flex flex-wrap gap-2 px-6 pb-3" role="group" aria-label="Quick changes">
                {REFINEMENTS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => void ask(r)}
                    className="min-h-11 rounded-pill border border-border-strong bg-surface px-3 text-label text-text transition-colors hover:bg-bg"
                  >
                    {r}
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-col gap-3 border-t border-border px-6 py-4">
              {active.length === 0 ? (
                <Notice
                  tone="info"
                  title="Ami drafts with one of your model connections."
                  action={
                    <Button variant="ghost" size="sm" onClick={() => onNavigate("/dashboard/providers")}>
                      Connect a model provider
                    </Button>
                  }
                >
                  Or fill in the agent by hand.
                </Notice>
              ) : (
                <>
                  <Select
                    label="Assistant model"
                    value={drafter}
                    disabled={loadingModels || drafters.length === 0}
                    onChange={(e) => setDrafter(e.target.value)}
                    options={
                      drafters.length
                        ? drafters.map((d) => ({ value: d.key, label: d.label }))
                        : [{ value: "", label: loadingModels ? "Loading models…" : "No model with tool calling" }]
                    }
                  />
                  <TextField
                    label={hasDraft ? "Ask for a change" : "Describe your business"}
                    multiline
                    rows={2}
                    maxLength={4000}
                    placeholder={hasDraft ? "Make it more formal…" : "What you do and what the agent should help with…"}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={composerKeys}
                  />
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-caption text-text-3">Each request is a metered model call.</p>
                    <Button size="sm" disabled={thinking || message.trim().length < 3 || !drafter} onClick={() => void ask(message)}>
                      {thinking ? "Drafting…" : hasDraft ? "Update" : "Draft agent"}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </section>

          {/* ---------- Agent configuration ---------- */}
          <section aria-label="Agent configuration" className="col-span-3 min-h-0 overflow-y-auto">
            <div className="mx-auto flex max-w-2xl flex-col gap-6 p-8">
              <Panel eyebrow="Brief" elevation={0}>
                <div className="flex flex-col gap-4">
                  <Block on={updated.has("name")}>
                    <TextField label="Agent name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
                  </Block>
                  <Block on={updated.has("description")}>
                    <TextField
                      label="Description"
                      multiline
                      rows={2}
                      maxLength={1000}
                      helper="Who it helps and with what."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </Block>
                  <Block on={updated.has("instructions")}>
                    <TextField
                      label="Instructions"
                      multiline
                      rows={10}
                      maxLength={16000}
                      helper="Its job, business rules and what to decline."
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                    />
                  </Block>
                  <Block on={updated.has("style")}>
                    <TextField label="Communication style" required maxLength={100} value={style} onChange={(e) => setStyle(e.target.value)} />
                  </Block>
                </div>
              </Panel>

              <Panel eyebrow="On your website" elevation={0}>
                <div className="flex flex-col gap-6">
                  <Block on={updated.has("tools")}>
                    <fieldset>
                      <legend className="text-row font-semibold text-text">What it may do on your website</legend>
                      <p className="mt-1 text-caption text-text-3">Reading the page and pointing at controls are always on.</p>
                      {ACTION_TOOLS.map(({ tool, label }) => (
                        <Checkbox key={tool} label={label} checked={tools.has(tool)} onChange={(e) => toggleTool(tool, e.target.checked)} />
                      ))}
                    </fieldset>
                  </Block>
                  <Block on={updated.has("approval")}>
                    <fieldset className="flex flex-col gap-2">
                      <legend className="text-row font-semibold text-text">When visitors approve</legend>
                      <SegmentedControl<ApprovalMode>
                        label="When visitors approve"
                        value={approvalMode}
                        onChange={setApprovalMode}
                        options={[
                          { value: "every_action", label: "Every action" },
                          { value: "consequential_only", label: "Only changes" },
                        ]}
                        className="mt-2"
                      />
                      <p className="text-label text-text-2">
                        {approvalMode === "every_action"
                          ? "Visitors approve each click, field and page change."
                          : "Routine steps run on their own; saving and submitting need approval."}
                      </p>
                      <p className="text-caption text-text-3">Ami never presses delete, send, pay, invite or cancel. The visitor does.</p>
                    </fieldset>
                  </Block>
                </div>
              </Panel>

              <Panel
                eyebrow="Models"
                elevation={0}
                actions={
                  <Button size="sm" variant="secondary" disabled={loadingModels || active.length === 0} onClick={() => void loadCatalogs(false)}>
                    {loadingModels ? "Loading catalogs…" : "Reload model catalogs"}
                  </Button>
                }
              >
                <p className="-mt-2 mb-4 text-label text-text-2">The planning model answers visitors and decides actions.</p>
                <div className="flex flex-col gap-4">
                  {RESPONSIBILITIES.map((task) => {
                    if (task !== "planning" && !showMore) return null;
                    const route = routes[task];
                    return (
                      <div key={task} className="flex flex-col gap-2 border-t border-border pt-3 first:border-t-0 first:pt-0">
                        <div className="flex items-center justify-between gap-3">
                          {task === "planning" ? (
                            <p className="flex min-h-11 items-center text-label font-semibold text-text">Planning</p>
                          ) : (
                            <Checkbox
                              label={TASK_LABEL[task]}
                              checked={!!route}
                              onChange={(e) =>
                                setRoute(task, e.target.checked ? { connection_id: "", model: "", parameters: {}, fallbacks: [] } : undefined)
                              }
                            />
                          )}
                          <Tag>{capText(REQUIRED[task])}</Tag>
                        </div>
                        {(route || task === "planning") && (
                          <RouteFields
                            task={task}
                            value={route ?? { connection_id: "", model: "", parameters: {}, fallbacks: [] }}
                            onChange={(r) =>
                              setRoute(task, task === "planning" && !r.connection_id ? undefined : { ...r, fallbacks: route?.fallbacks ?? [] })
                            }
                            connections={connections}
                            creditsAvailable={creditsAvailable}
                            catalogs={catalogs}
                          />
                        )}
                      </div>
                    );
                  })}
                  <Button variant="ghost" size="sm" className="self-start" aria-expanded={showMore} onClick={() => setShowMore((v) => !v)}>
                    {showMore ? "Hide additional model assignments" : "Additional model assignments"}
                  </Button>
                </div>
              </Panel>

              <Panel eyebrow="Session limits" elevation={0}>
                <p className="-mt-2 mb-4 text-label text-text-2">Shared across a visitor's session. Server limits may lower them.</p>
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
              </Panel>

              <Notice title="Assign knowledge on the Knowledge page before deployment.">
                Passwords, payment cards and one-time codes always stay off limits.
              </Notice>
            </div>
          </section>
        </div>
      </form>
      <Toast {...toast.props} />
    </dialog>
  );
}
