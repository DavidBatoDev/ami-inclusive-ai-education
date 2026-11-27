// Knowledge: which bases each agent may use, and a retrieval test against them (in a dialog).
import { useEffect, useState, type FormEvent } from "react";
import { ICON_PROPS, Icon } from "../../brand/icons";
import { Illustration } from "../../brand/illustrations";
import { Button, Checkbox, Dialog, DialogFooter, EmptyState, ErrorNotice, Notice, Panel, Select, TextField } from "../../components/ui";
import { agentBases, searchKnowledge, setAgentBases, type Agent, type Category, type Citation, type KnowledgeBase } from "../api";
import { useApp } from "../app";
import { useAsync } from "../ui";
import { CATEGORY_OPTIONS, SuggestChip } from "./knowledge-add";
import { Citations, errText, plural } from "./knowledge-shared";
import { SAMPLE_QUESTIONS } from "./templates/knowledge";

export function AgentAccess({ agents, bases, notify, testRequest = 0, onNext }: {
  agents: Agent[]; bases: KnowledgeBase[]; notify: (message: string) => void;
  /** The flow's next stage (install on a website). */
  onNext: () => void;
  /** Bumped by the screen to open the retrieval test (from the add-source flow). */
  testRequest?: number;
}) {
  const { org, canEdit, go } = useApp();
  const [agentId, setAgentId] = useState(agents[0]?.id ?? "");
  const assigned = useAsync(() => (agentId ? agentBases(agentId) : Promise.resolve([] as string[])), [agentId]);
  const [checked, setChecked] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  // Set after a save that gives the agent at least one base: the success state with the next step.
  const [savedFor, setSavedFor] = useState<string | null>(null);

  useEffect(() => { if (assigned.data) setChecked(assigned.data); }, [assigned.data]);

  const [testing, setTesting] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "">("");
  const [application, setApplication] = useState("");
  const [pageUrl, setPageUrl] = useState("");
  const [searching, setSearching] = useState(false);
  const [citations, setCitations] = useState<Citation[] | null>(null);
  const [searchError, setSearchError] = useState("");

  useEffect(() => { if (testRequest > 0) setTesting(true); }, [testRequest]);

  if (!agents.length) {
    return (
      <EmptyState
        size="compact"
        illustration="agents"
        title="Choose who can use it"
        body="Create an agent before assigning knowledge."
        action={{ label: "Go to agents", icon: Icon.next, onClick: () => go("/dashboard/agents") }}
      />
    );
  }

  async function save() {
    setSaving(true);
    setSaveError("");
    try {
      await setAgentBases(org.id, agentId, checked);
      assigned.setData(checked);
      notify("Knowledge access saved");
      setSavedFor(checked.length ? agentId : null);
    } catch (e) {
      setSaveError(errText(e));
    } finally {
      setSaving(false);
    }
  }

  async function search(e: FormEvent) {
    e.preventDefault();
    setSearching(true);
    setSearchError("");
    setCitations(null);
    try {
      const r = await searchKnowledge(org.id, agentId, query.trim(), {
        category: category || null,
        application: application.trim() || undefined,
        page_url: pageUrl.trim() || undefined,
      });
      setCitations(r.citations ?? []);
    } catch (err) {
      setSearchError(errText(err));
    } finally {
      setSearching(false);
    }
  }

  const locked = !canEdit || saving || assigned.loading || !!assigned.error;
  const dirty = !!assigned.data && (checked.length !== assigned.data.length || checked.some((id) => !assigned.data!.includes(id)));
  const agentName = agents.find((a) => a.id === agentId)?.name ?? "this agent";

  return (
    <div className="grid grid-cols-5 gap-4">
      <Panel
        className="col-span-3"
        eyebrow="Agent access"
        title="Choose who can use it"
        actions={
          <Select
            label="Agent"
            hideLabel
            className="w-52"
            value={agentId}
            onChange={(e) => { setAgentId(e.target.value); setCitations(null); setSearchError(""); setSavedFor(null); }}
            options={agents.map((a) => ({ value: a.id, label: a.name }))}
          />
        }
      >
        <fieldset className="flex flex-col">
          <legend className="mb-1 text-caption font-medium text-text-3">Knowledge bases {agentName} can use</legend>
          {assigned.error ? (
            <ErrorNotice title="Knowledge access could not be loaded." onRetry={() => void assigned.reload()}>{assigned.error}</ErrorNotice>
          ) : (
            <div className="flex flex-col divide-y divide-border">
              {bases.map((b) => (
                <Checkbox
                  key={b.id}
                  label={b.name}
                  description={b.description || undefined}
                  checked={checked.includes(b.id)}
                  disabled={locked}
                  onChange={(e) => {
                    const on = e.currentTarget.checked;
                    setChecked((cur) => (on ? [...cur, b.id] : cur.filter((id) => id !== b.id)));
                  }}
                />
              ))}
            </div>
          )}
        </fieldset>
        {canEdit && (
          <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-border pt-3">
            <Button size="sm" disabled={locked || !dirty} onClick={() => void save()}>{saving ? "Saving…" : "Save knowledge access"}</Button>
            {dirty ? (
              <span className="text-caption text-text-3">Unsaved changes</span>
            ) : (
              <span className="nums text-caption text-text-3">{plural(checked.length, "base")} assigned</span>
            )}
          </div>
        )}
        {saveError && <p role="alert" className="mt-2 text-label text-danger">{saveError}</p>}
        {savedFor === agentId && !dirty && (
          <div role="status" className="ami-page-in mt-3 flex items-center gap-3 rounded-panel border border-border bg-accent-wash py-2 pr-3 pl-2">
            <Illustration name="success" size={64} />
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="text-label font-medium text-text">{agentName} can use this knowledge</p>
              <p className="text-caption text-text-2">Next, put the agent on your website.</p>
            </div>
            <Button size="sm" onClick={onNext}>
              Next step
              <Icon.next {...ICON_PROPS} size={14} />
            </Button>
          </div>
        )}
      </Panel>

      <Panel className="col-span-2 text-center">
        <div className="flex h-full flex-col items-center justify-center gap-2 py-2">
          <Illustration name="search" size={136} />
          <h2 className="text-title font-display text-text">Test what the agent can find</h2>
          <p className="max-w-xs text-label text-text-2">Ask a question and see which passages {agentName} would cite.</p>
          <Button variant="secondary" icon={Icon.search} className="mt-1" onClick={() => setTesting(true)}>
            Test retrieval
          </Button>
        </div>
      </Panel>

      <Dialog
        open={testing}
        onClose={() => setTesting(false)}
        size="xl"
        title="Test retrieval"
        body={<>Ask what a visitor would ask. Searching as <strong className="font-medium text-text">{agentName}</strong>, across all active versions.</>}
      >
        <form className="flex flex-col gap-4" onSubmit={(e) => void search(e)}>
          <div className="grid grid-cols-5 gap-5">
            <div className="col-span-2 flex flex-col gap-3">
              <TextField
                multiline
                rows={3}
                label="Question"
                required
                maxLength={2000}
                placeholder="How do I reset a customer's password?"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
                helper="Enter to search · Shift+Enter for a new line"
              />
              <div className="flex flex-col gap-1.5">
                <p className="text-caption font-medium text-text-3">Try a sample</p>
                <div className="flex flex-wrap gap-1.5">
                  {SAMPLE_QUESTIONS.map((q) => (
                    <SuggestChip key={q} icon={Icon.question} active={query === q} onClick={() => setQuery(q)}>{q}</SuggestChip>
                  ))}
                </div>
              </div>
              <details className="group rounded-panel border border-border bg-surface">
                <summary className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-panel px-3.5 text-label font-medium text-text transition-colors hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
                  <Icon.chevronRight {...ICON_PROPS} size={15} className="text-text-3 transition-transform duration-200 group-open:rotate-90" />
                  Filters <span className="font-normal text-text-3">· optional</span>
                </summary>
                <div className="ami-expand flex flex-col gap-3 border-t border-border px-3.5 pt-3 pb-3.5">
                  <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value as Category | "")} options={[{ value: "", label: "All categories" }, ...CATEGORY_OPTIONS.map((o) => ({ value: o.value, label: o.value.charAt(0).toUpperCase() + o.value.slice(1) }))]} />
                  <TextField label="Application" maxLength={200} value={application} onChange={(e) => setApplication(e.target.value)} />
                  <TextField label="Page URL" type="url" maxLength={2000} value={pageUrl} onChange={(e) => setPageUrl(e.target.value)} />
                </div>
              </details>
              {dirty && <Notice>The test uses saved access. Save your changes first.</Notice>}
            </div>

            <div aria-live="polite" className="col-span-3 flex min-h-80 flex-col gap-3 rounded-panel border border-border bg-surface-2 p-3">
              {searching ? (
                <div role="status" className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
                  <Illustration name="search" size={140} className="ami-float" />
                  <p className="flex items-center gap-2 text-label text-text-2">
                    <Icon.processing {...ICON_PROPS} size={15} className="ami-icon-spin" />
                    Searching {agentName}'s knowledge…
                  </p>
                </div>
              ) : searchError ? (
                <ErrorNotice title="The test could not run.">{searchError}</ErrorNotice>
              ) : citations ? (
                citations.length ? (
                  <>
                    <p className="nums px-1 text-caption font-medium text-text-3">{plural(citations.length, "passage")} {agentName} would cite</p>
                    <Citations items={citations} />
                  </>
                ) : (
                  <EmptyState size="compact" framed={false} illustration="search" title="Nothing matched" body="No matching knowledge in this agent's knowledge bases. Try other words or add a source." className="flex-1 justify-center" />
                )
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center gap-1.5 text-center">
                  <Illustration name="search" size={140} />
                  <p className="text-label font-medium text-text">Results appear here</p>
                  <p className="max-w-xs text-caption text-text-3">You'll see each passage, its source and version, exactly as the agent would cite it.</p>
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setTesting(false)}>Close</Button>
            <Button type="submit" icon={Icon.search} disabled={searching || !query.trim()}>{searching ? "Searching…" : "Test retrieval"}</Button>
          </DialogFooter>
        </form>
      </Dialog>
    </div>
  );
}
