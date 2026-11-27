// Knowledge: which bases each agent may use, and a retrieval test against them.
import { useEffect, useState, type FormEvent } from "react";
import { Button, Checkbox, ErrorNotice, Notice, Panel, Select, TextField } from "../../components/ui";
import { agentBases, searchKnowledge, setAgentBases, type Agent, type Category, type Citation, type KnowledgeBase } from "../api";
import { useApp } from "../app";
import { useAsync } from "../ui";
import { CATEGORY_OPTIONS } from "./knowledge-add";
import { Citations, SubHeading, errText } from "./knowledge-shared";

export function AgentAccess({ agents, bases, notify }: { agents: Agent[]; bases: KnowledgeBase[]; notify: (message: string) => void }) {
  const { org, canEdit, go } = useApp();
  const [agentId, setAgentId] = useState(agents[0]?.id ?? "");
  const assigned = useAsync(() => (agentId ? agentBases(agentId) : Promise.resolve([] as string[])), [agentId]);
  const [checked, setChecked] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => { if (assigned.data) setChecked(assigned.data); }, [assigned.data]);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "">("");
  const [application, setApplication] = useState("");
  const [pageUrl, setPageUrl] = useState("");
  const [searching, setSearching] = useState(false);
  const [citations, setCitations] = useState<Citation[] | null>(null);
  const [searchError, setSearchError] = useState("");

  if (!agents.length) {
    return (
      <Panel eyebrow="Agent access & testing" title="Choose who can use it">
        <Notice action={<Button variant="ghost" size="sm" onClick={() => go("/dashboard/agents")}>Go to agents</Button>}>
          Create an agent before assigning knowledge.
        </Notice>
      </Panel>
    );
  }

  async function save() {
    setSaving(true);
    setSaveError("");
    try {
      await setAgentBases(org.id, agentId, checked);
      assigned.setData(checked);
      notify("Knowledge access saved");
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

  return (
    <Panel eyebrow="Agent access & testing" title="Choose who can use it">
      <div className="flex flex-col gap-6">
        <Select
          label="Agent"
          className="max-w-sm"
          value={agentId}
          onChange={(e) => { setAgentId(e.target.value); setCitations(null); setSearchError(""); }}
          options={agents.map((a) => ({ value: a.id, label: a.name }))}
        />
        <fieldset className="flex flex-col">
          <legend className="mb-1 text-label font-semibold text-text">Knowledge bases this agent can use</legend>
          {assigned.error ? (
            <ErrorNotice title="Knowledge access could not be loaded." onRetry={() => void assigned.reload()}>{assigned.error}</ErrorNotice>
          ) : (
            bases.map((b) => (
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
            ))
          )}
        </fieldset>
        {canEdit && (
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" disabled={locked || !dirty} onClick={() => void save()}>{saving ? "Saving…" : "Save knowledge access"}</Button>
            {dirty && <span className="text-caption text-text-3">Unsaved changes</span>}
          </div>
        )}
        {saveError && <p role="alert" className="text-label text-danger">{saveError}</p>}

        <form className="flex flex-col gap-4 border-t border-border pt-6" onSubmit={(e) => void search(e)}>
          <SubHeading>Test what the agent can find</SubHeading>
          <Notice tone="info">This test searches all active versions. Website visitors only get published ones.</Notice>
          <TextField label="Question" required maxLength={2000} placeholder="How do I reset a customer's password?" value={query} onChange={(e) => setQuery(e.target.value)} />
          <div className="grid grid-cols-3 gap-3">
            <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value as Category | "")} options={[{ value: "", label: "All categories" }, ...CATEGORY_OPTIONS.map((o) => ({ value: o.value, label: o.value.charAt(0).toUpperCase() + o.value.slice(1) }))]} />
            <TextField label="Application" maxLength={200} value={application} onChange={(e) => setApplication(e.target.value)} />
            <TextField label="Page URL" type="url" maxLength={2000} value={pageUrl} onChange={(e) => setPageUrl(e.target.value)} />
          </div>
          <div>
            <Button type="submit" variant="secondary" disabled={searching || !query.trim()}>{searching ? "Searching…" : "Test retrieval"}</Button>
          </div>
          {dirty && <p className="text-caption text-text-3">The test uses saved access. Save your changes first.</p>}
        </form>
        {searchError && <ErrorNotice title="The test could not run.">{searchError}</ErrorNotice>}
        {citations && (citations.length
          ? <Citations items={citations} />
          : <Notice role="status">No matching knowledge in this agent's knowledge bases.</Notice>)}
      </div>
    </Panel>
  );
}
