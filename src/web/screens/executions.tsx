// Executions: every visitor request, from the question to the verified result.
// Visitors cancel from the widget; the dashboard has no cancel in this build.
import { useEffect, useRef, useState } from "react";
import { Icon } from "../../brand/icons";
import { Button, EmptyState, ErrorNotice, PageHeader, Panel, Select } from "../../components/ui";
import { TERMINAL, getExecution, listExecutions, type ExecutionStatus } from "../api";
import { useApp } from "../app";
import { Loading, fmtDate, useAsync, usePoll } from "../ui";
import { riskOf } from "./deployment-panels";
import { Citations, Section, StateChip, SubHeading, TABLE, errText, humanize, plural, type Tone } from "./knowledge-shared";

export const EXECUTION_STATUS: Record<ExecutionStatus, string> = {
  queued: "Queued",
  planning: "Working",
  waiting_approval: "Needs approval",
  awaiting_surface: "Waiting for the page",
  verifying: "Checking the result",
  waiting_user: "Visitor's turn",
  succeeded: "Completed",
  failed: "Failed",
  cancelled: "Cancelled",
  needs_assistance: "Needs your help",
  declined: "Declined",
  handed_back: "Handed back",
};

const EVENT: Record<string, string> = {
  queued: "Request received",
  planning: "Planning the next step",
  approval_required: "Approval requested",
  approval: "Visitor decision",
  dispatch: "Page action started",
  verified: "Result verified",
  recovery: "Checking an interrupted action",
  succeeded: "Completed",
  cancelled: "Cancelled",
  needs_assistance: "Human help needed",
  guidance: "Guidance prepared",
  observation: "Page observed",
  auto_approved: "Routine step approved by policy",
  handoff: "Final step handed to the visitor",
  declined: "Declined",
  handed_back: "Stopped before the final step",
  page_changed: "Page changed",
};

export function executionTone(status: string): Tone {
  if (status === "succeeded") return "ok";
  if (status === "failed") return "danger";
  if (["waiting_approval", "waiting_user", "needs_assistance"].includes(status)) return "attention";
  if (["cancelled", "declined", "handed_back"].includes(status)) return "neutral";
  return "busy";
}
const statusLabel = (s: string) => EXECUTION_STATUS[s as ExecutionStatus] ?? humanize(s);
const timeOnly = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export function ExecutionsScreen() {
  const { org, go } = useApp();
  const list = useAsync(() => listExecutions(org.id), [org.id]);
  const [pollError, setPollError] = useState("");
  usePoll(() => {
    listExecutions(org.id).then((rows) => { list.setData(rows); setPollError(""); }, (e) => setPollError(errText(e)));
  }, 3000, !!list.data);

  const [filter, setFilter] = useState<ExecutionStatus | "">("");
  const [selected, setSelected] = useState<string | null>(null);
  const invoker = useRef<HTMLButtonElement | null>(null);
  const items = list.data ?? [];
  const visible = filter ? items.filter((x) => x.status === filter) : items;

  const header = <PageHeader title="Execution history" hint="Each request, from the first question to the verified result." />;

  let body;
  if (list.loading && !list.data) body = <Loading label="Opening the history…" />;
  else if (list.error && !list.data) {
    body = <ErrorNotice title="Executions could not be loaded." onRetry={() => void list.reload()}>{list.error}</ErrorNotice>;
  } else if (!items.length) {
    body = (
      <Section>
        <EmptyState
          title="Your first conversation starts here."
          body="When a visitor uses Ami on your website, their progress appears here."
          action={{ label: "Install on your website", onClick: () => go("/dashboard/deployments") }}
        />
      </Section>
    );
  } else {
    body = (
      <Section aria-label="Executions">
        {selected && (
          <ExecutionDetail
            key={selected}
            id={selected}
            onClose={() => {
              setSelected(null);
              invoker.current?.focus();
            }}
          />
        )}
        <Panel padding="md">
          <div className="mb-4 flex flex-wrap items-end gap-4">
            <Select
              label="Show"
              className="w-64"
              value={filter}
              onChange={(e) => setFilter(e.target.value as ExecutionStatus | "")}
              options={[{ value: "", label: "All executions" }, ...Object.entries(EXECUTION_STATUS).map(([value, label]) => ({ value, label }))]}
            />
            <p className="pb-3 text-label text-text-2">{plural(visible.length, "execution")} · updates on its own</p>
          </div>
          {pollError && <p role="status" className="mb-3 text-caption text-danger">Couldn't refresh: {pollError}. Trying again.</p>}
          <div className={TABLE.wrap}>
            <table className={TABLE.table}>
              <thead>
                <tr>
                  <th className={TABLE.th}>Request</th>
                  <th className={TABLE.th}>Status</th>
                  <th className={TABLE.th}>Started</th>
                  <th className={TABLE.th}><span className="sr-only">Details</span></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((x) => (
                  <tr key={x.id} className={selected === x.id ? "bg-surface-2" : undefined}>
                    <td className={TABLE.td}>
                      <p className="line-clamp-2 text-label text-text">{(x.message || x.summary || "Website task").slice(0, 160)}</p>
                      <span className="font-mono text-caption text-text-3">{x.id.slice(0, 12)}</span>
                    </td>
                    <td className={TABLE.td}><StateChip tone={executionTone(x.status)}>{statusLabel(x.status)}</StateChip></td>
                    <td className={`${TABLE.td} whitespace-nowrap text-caption text-text-2`}>{fmtDate(x.created_at)}</td>
                    <td className={`${TABLE.td} text-right`}>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-expanded={selected === x.id}
                        onClick={(e) => {
                          invoker.current = e.currentTarget;
                          setSelected(x.id);
                        }}
                      >
                        View execution
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!visible.length && <p className="py-4 text-label text-text-2">No executions with this status. Try another filter.</p>}
        </Panel>
      </Section>
    );
  }

  return (
    <>
      {header}
      {body}
    </>
  );
}

function ExecutionDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const detail = useAsync(() => getExecution(id), [id]);
  const heading = useRef<HTMLDivElement>(null);
  const live = !!detail.data && !TERMINAL.includes(detail.data.execution.status);
  usePoll(() => { getExecution(id).then(detail.setData, () => { /* next tick retries */ }); }, 2000, live);

  useEffect(() => {
    heading.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    heading.current?.focus({ preventScroll: true });
  }, [id]);

  const d = detail.data;
  return (
    <Panel
      eyebrow="Execution details"
      title={d ? statusLabel(d.execution.status) : "Execution"}
      actions={<Button variant="ghost" size="sm" icon={Icon.close} onClick={onClose}>Close details</Button>}
    >
      <div ref={heading} tabIndex={-1} className="flex flex-col gap-6 focus-visible:outline-none">
        {detail.loading && !d ? (
          <p role="status" className="text-label text-text-2">Opening this execution…</p>
        ) : detail.error && !d ? (
          <ErrorNotice title="This execution could not be loaded." onRetry={() => void detail.reload()}>{detail.error}</ErrorNotice>
        ) : d ? (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <StateChip tone={executionTone(d.execution.status)}>{statusLabel(d.execution.status)}</StateChip>
              <span className="font-mono text-caption text-text-3">{d.execution.id}</span>
              {live && <span className="text-caption text-text-3">Updates on its own</span>}
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-caption text-text-2">Visitor asked</p>
              <p className="whitespace-pre-wrap text-body text-text">{d.execution.message || "Website task"}</p>
              {d.execution.summary && <p className="whitespace-pre-wrap rounded-button bg-surface-2 px-3 py-2 text-body text-text-2">{d.execution.summary}</p>}
              <p className="nums text-caption text-text-3">
                {plural(d.execution.model_calls, "model call")} · {plural(d.execution.input_tokens, "input token")} · started {fmtDate(d.execution.created_at)}
              </p>
            </div>

            {d.approvals.length > 0 && (
              <div className="flex flex-col gap-3">
                <SubHeading>Approval requests</SubHeading>
                <ul className="flex flex-col gap-3">
                  {d.approvals.map((a) => (
                    <li key={a.id} className="flex flex-col gap-1 rounded-button border border-border px-4 py-3">
                      <p className="text-label font-semibold text-text">
                        {a.decided_by === "policy" ? "Approved by policy (routine step)" : `Visitor approval · ${humanize(a.status)}`}
                      </p>
                      <p className="text-label text-text-2">{a.description.replace("form_input:", "Fill field:").replace("left_click:", "Click:")}</p>
                      <p className="text-caption text-text-3">
                        {a.decided_at ? `Decided ${fmtDate(a.decided_at)}` : `Expires ${fmtDate(a.expires_at)}`}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {d.steps.length > 0 && (
              <div className="flex flex-col gap-3">
                <SubHeading>Steps</SubHeading>
                <ol className="flex flex-col">
                  {d.steps.map((s, i) => {
                    const r = s.risk_class ? riskOf(s.risk_class) : null;
                    return (
                      <li key={s.id} className="flex flex-wrap items-center gap-2 border-b border-border py-2 last:border-b-0">
                        <span className="font-mono text-keys nums text-text-3">{i + 1}</span>
                        <span className="min-w-0 flex-1 text-label text-text">
                          {humanize(s.name)}
                          {s.guard_label ? <span className="text-text-3"> · {s.guard_label}</span> : null}
                        </span>
                        {r && <StateChip tone={r.tone}>{r.label === "You press it" ? "Visitor presses it" : r.label}</StateChip>}
                        <span className="text-caption text-text-2">{s.kind === "handoff" ? "handed back" : humanize(s.status)}</span>
                        {s.verified && <StateChip tone="ok">Verified</StateChip>}
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}

            <div className="flex flex-col gap-3">
              <SubHeading>Execution events</SubHeading>
              {d.events.length ? (
                <ol className="flex flex-col">
                  {d.events.map((ev) => (
                    <li key={ev.id} className="grid grid-cols-4 gap-3 border-b border-border py-2 last:border-b-0">
                      <time dateTime={ev.created_at} className="font-mono text-caption nums text-text-3">{timeOnly(ev.created_at)}</time>
                      <div className="col-span-3 flex flex-col gap-0.5">
                        <p className="text-label font-semibold text-text">{EVENT[ev.type] ?? humanize(ev.type)}</p>
                        {ev.message && <p className="text-label text-text-2">{ev.message}</p>}
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-label text-text-2">No events yet.</p>
              )}
            </div>

            {d.execution.citations?.length > 0 && (
              <div className="flex flex-col gap-3">
                <SubHeading>Retrieved sources</SubHeading>
                <Citations items={d.execution.citations} />
              </div>
            )}
          </>
        ) : null}
      </div>
    </Panel>
  );
}
