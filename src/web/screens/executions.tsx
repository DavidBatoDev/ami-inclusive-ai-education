// Executions: every visitor request, from the question to the verified result.
// Visitors cancel from the widget; the dashboard has no cancel in this build.
import { useState, type ReactNode } from "react";
import { ICON_PROPS, Icon } from "../../brand/icons";
import { AmiMascot } from "../../brand/mascot/AmiMascot";
import { Dialog, EmptyState, ErrorNotice, PageHeader, Select, Skeleton, cn } from "../../components/ui";
import { TERMINAL, getExecution, listExecutions, type ExecutionStatus } from "../api";
import { useApp } from "../app";
import { Loading, fmtDate, useAsync, usePoll } from "../ui";
import { riskOf } from "./deployment-panels";
import { Citations, StateChip, SubHeading, errText, humanize, plural, type Tone } from "./knowledge-shared";

export const EXECUTION_STATUS: Record<ExecutionStatus, string> = {
  queued: "Queued",
  planning: "Working",
  waiting_approval: "Needs approval",
  awaiting_surface: "Waiting for the page",
  verifying: "Checking the result",
  waiting_user: "Visitor's turn",
  guiding: "Guiding the visitor",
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

/** Table classes for this screen: framed, quiet header, hover rows. */
const TBL = {
  frame: "overflow-hidden rounded-panel border border-border bg-surface shadow-card",
  table: "w-full border-collapse text-left",
  th: "border-b border-border bg-surface-2 px-4 py-2.5 text-caption font-medium whitespace-nowrap text-text-3",
  td: "border-b border-border px-4 py-3 align-middle text-label text-text",
};

export function ExecutionsScreen() {
  const { org, go } = useApp();
  const list = useAsync(() => listExecutions(org.id), [org.id]);
  const [pollError, setPollError] = useState("");
  usePoll(() => {
    listExecutions(org.id).then(
      (rows) => {
        list.setData(rows);
        setPollError("");
      },
      (e) => setPollError(errText(e)),
    );
  }, 3000, !!list.data);

  const [filter, setFilter] = useState<ExecutionStatus | "">("");
  // The last opened id stays while the drawer animates closed.
  const [selected, setSelected] = useState<{ id: string; open: boolean } | null>(null);
  const items = list.data ?? [];
  const visible = filter ? items.filter((x) => x.status === filter) : items;
  const open = (id: string) => setSelected({ id, open: true });

  const header = <PageHeader title="Execution history" hint="Each request, from the first question to the verified result." illustration="executions" />;

  let body;
  if (list.loading && !list.data) body = <Loading variant="table" label="Opening the history…" />;
  else if (list.error && !list.data) {
    body = (
      <ErrorNotice title="Executions could not be loaded." onRetry={() => void list.reload()}>
        {list.error}
      </ErrorNotice>
    );
  } else if (!items.length) {
    body = (
      <EmptyState
        title="Your first conversation starts here"
        body="When a visitor uses Ami on your website, their progress appears here."
        action={{ label: "Install on your website", icon: Icon.globe, onClick: () => go("/dashboard/deployments?new") }}
        secondary={{ label: "Check your setup", onClick: () => go("/dashboard") }}
      />
    );
  } else {
    body = (
      <section aria-label="Executions" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Select
              label="Show"
              hideLabel
              className="w-56"
              value={filter}
              onChange={(e) => setFilter(e.target.value as ExecutionStatus | "")}
              options={[{ value: "", label: "All executions" }, ...Object.entries(EXECUTION_STATUS).map(([value, label]) => ({ value, label }))]}
            />
            <p className="text-label nums text-text-2">{plural(visible.length, "execution")}</p>
          </div>
          <p className="flex items-center gap-2 text-caption text-text-3">
            <span aria-hidden="true" className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-40" />
              <span className="relative inline-flex size-2 rounded-full bg-accent" />
            </span>
            Updates on its own
          </p>
        </div>
        {pollError && (
          <p role="status" className="text-caption text-danger">
            Couldn't refresh: {pollError}. Trying again.
          </p>
        )}
        <div className={TBL.frame}>
          <div className="overflow-x-auto">
            <table className={TBL.table}>
              <thead>
                <tr>
                  <th className={TBL.th}>Request</th>
                  <th className={TBL.th}>Status</th>
                  <th className={TBL.th}>Started</th>
                  <th className={TBL.th}>
                    <span className="sr-only">Details</span>
                  </th>
                </tr>
              </thead>
              <tbody className="ami-stagger">
                {visible.map((x) => (
                  <tr
                    key={x.id}
                    onClick={() => open(x.id)}
                    className={cn(
                      "group cursor-pointer transition-colors hover:bg-surface-2 [&:last-child>td]:border-b-0",
                      selected?.open && selected.id === x.id && "bg-surface-2",
                    )}
                  >
                    <td className={TBL.td}>
                      <p className="line-clamp-1 text-label text-text">{(x.message || x.summary || "Website task").slice(0, 160)}</p>
                      <span className="font-mono text-caption text-text-3">{x.id.slice(0, 12)}</span>
                    </td>
                    <td className={TBL.td}>
                      <StateChip tone={executionTone(x.status)}>{statusLabel(x.status)}</StateChip>
                    </td>
                    <td className={`${TBL.td} text-caption whitespace-nowrap text-text-2`}>{fmtDate(x.created_at)}</td>
                    <td className={`${TBL.td} w-px text-right`}>
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        aria-label={`View execution ${x.id.slice(0, 12)}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          open(x.id);
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded-button px-2 text-label font-medium text-text-2 transition-colors group-hover:text-text hover:bg-surface"
                      >
                        View
                        <Icon.chevronRight {...ICON_PROPS} size={15} className="transition-transform group-hover:translate-x-0.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!visible.length && <p className="px-4 py-6 text-center text-label text-text-2">No executions with this status. Try another filter.</p>}
        </div>
      </section>
    );
  }

  return (
    <>
      {header}
      {body}
      <Dialog
        open={!!selected?.open}
        onClose={() => setSelected((cur) => (cur ? { ...cur, open: false } : cur))}
        size="drawer"
        title="Execution details"
        body={selected ? <span className="font-mono text-caption">{selected.id}</span> : undefined}
      >
        {selected && <ExecutionDetail key={selected.id} id={selected.id} />}
      </Dialog>
    </>
  );
}

type Dot = "done" | "live" | "wait" | "fail" | "idle";

/** One node on a vertical timeline: a status dot, a connector, then the content. */
function Node({ dot, last, children }: { dot: Dot; last?: boolean; children: ReactNode }) {
  return (
    <li className="relative flex gap-3 pb-4 last:pb-0">
      {!last && <span aria-hidden="true" className="absolute top-6 bottom-1 left-2.5 w-px bg-border-strong" />}
      <span
        aria-hidden="true"
        className={cn(
          "relative mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border",
          dot === "done" && "border-accent bg-accent text-paper",
          dot === "live" && "border-accent bg-accent-wash",
          dot === "wait" && "border-border-strong bg-surface",
          dot === "fail" && "border-danger bg-danger-wash text-danger",
          dot === "idle" && "border-border bg-surface-2",
        )}
      >
        {dot === "done" && <Icon.check {...ICON_PROPS} size={11} strokeWidth={3} />}
        {dot === "fail" && <Icon.close {...ICON_PROPS} size={10} strokeWidth={3} />}
        {dot === "live" && (
          <>
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-30" />
            <span className="size-2 rounded-full bg-accent" />
          </>
        )}
        {dot === "wait" && <span className="size-1.5 rounded-full bg-text-3" />}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">{children}</div>
    </li>
  );
}

function stepDot(status: string, verified: boolean, live: boolean): Dot {
  if (verified || /succe|done|complete|verified/i.test(status)) return "done";
  if (/fail|error|declin|cancel/i.test(status)) return "fail";
  if (/wait|pending|approval/i.test(status)) return "wait";
  return live ? "live" : "idle";
}

function ExecutionDetail({ id }: { id: string }) {
  const detail = useAsync(() => getExecution(id), [id]);
  const live = !!detail.data && !TERMINAL.includes(detail.data.execution.status);
  usePoll(() => {
    getExecution(id).then(detail.setData, () => {
      /* next tick retries */
    });
  }, 2000, live);

  const d = detail.data;
  if (detail.loading && !d) {
    return (
      <div role="status" aria-busy="true" className="flex flex-col gap-5">
        <span className="sr-only">Opening this execution…</span>
        <div aria-hidden="true" className="flex flex-col gap-4">
          <Skeleton width={110} height={22} round />
          <div className="flex gap-2">
            <Skeleton width={28} height={28} round />
            <Skeleton width="70%" height={44} className="rounded-bubble" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={52} className="rounded-tile" />
            ))}
          </div>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex gap-3">
              <Skeleton width={20} height={20} round />
              <Skeleton width={["70%", "60%", "75%", "50%"][i]} height={12} className="mt-1" />
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (detail.error && !d) {
    return (
      <ErrorNotice title="This execution could not be loaded." onRetry={() => void detail.reload()}>
        {detail.error}
      </ErrorNotice>
    );
  }
  if (!d) return null;

  const tone = executionTone(d.execution.status);
  const stepIds = new Set(d.steps.map((s) => s.id));
  const loose = d.approvals.filter((a) => !stepIds.has(a.step_id));
  const cites = d.execution.citations ?? [];
  const approval = (a: (typeof d.approvals)[number]) => (
    <div key={a.id} className="flex flex-col gap-0.5 rounded-tile border border-border bg-surface-2 px-3 py-2">
      <p className="flex items-center gap-1.5 text-label font-medium text-text">
        <Icon.shield {...ICON_PROPS} size={14} className="text-text-3" />
        {a.decided_by === "policy" ? "Approved by policy (routine step)" : `Visitor approval · ${humanize(a.status)}`}
      </p>
      <p className="text-label text-text-2">{a.description.replace("form_input:", "Fill field:").replace("left_click:", "Click:")}</p>
      <p className="text-caption text-text-3">{a.decided_at ? `Decided ${fmtDate(a.decided_at)}` : `Expires ${fmtDate(a.expires_at)}`}</p>
    </div>
  );

  return (
    <div className="ami-fade-in flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <StateChip tone={tone}>{statusLabel(d.execution.status)}</StateChip>
        {live && (
          <span className="flex items-center gap-1.5 text-caption text-text-3">
            <span aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-accent" />
            Updates on its own
          </span>
        )}
      </div>

      {/* The conversation: what the visitor asked, what Ami did. */}
      <section aria-label="Request and result" className="flex flex-col gap-3">
        <div className="flex items-end justify-end gap-2">
          <p className="max-w-[85%] rounded-bubble rounded-br-md bg-inverse px-3.5 py-2.5 text-body whitespace-pre-wrap text-inverse-text">
            <span className="sr-only">Visitor asked: </span>
            {d.execution.message || "Website task"}
          </p>
          <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-2 text-caption font-semibold text-text-2">
            V
          </span>
        </div>
        {d.execution.summary && (
          <div className="flex items-end gap-2">
            <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-accent-wash">
              <AmiMascot pose="speaking" height={20} label="" />
            </span>
            <p className="max-w-[85%] rounded-bubble rounded-bl-md border border-border bg-surface-2 px-3.5 py-2.5 text-body whitespace-pre-wrap text-text">
              <span className="sr-only">Result: </span>
              {d.execution.summary}
            </p>
          </div>
        )}
      </section>

      <dl className="grid grid-cols-3 overflow-hidden rounded-tile border border-border">
        <div className="flex flex-col gap-0.5 border-r border-border px-3 py-2.5">
          <dt className="text-caption text-text-3">Model calls</dt>
          <dd className="text-row nums text-text">{d.execution.model_calls.toLocaleString()}</dd>
        </div>
        <div className="flex flex-col gap-0.5 border-r border-border px-3 py-2.5">
          <dt className="text-caption text-text-3">Input tokens</dt>
          <dd className="text-row nums text-text">{d.execution.input_tokens.toLocaleString()}</dd>
        </div>
        <div className="flex min-w-0 flex-col gap-0.5 px-3 py-2.5">
          <dt className="text-caption text-text-3">Started</dt>
          <dd className="truncate text-label font-medium text-text">{fmtDate(d.execution.created_at)}</dd>
        </div>
      </dl>

      {/* How Ami handled it: steps with their approvals, then the answer's sources. */}
      {(d.steps.length > 0 || loose.length > 0 || cites.length > 0) && (
        <section className="flex flex-col gap-3">
          <SubHeading>How Ami handled it</SubHeading>
          <ol aria-label="Steps" className="flex flex-col">
            {d.steps.map((s, i) => {
              const r = s.risk_class ? riskOf(s.risk_class) : null;
              const mine = d.approvals.filter((a) => a.step_id === s.id);
              const isLast = i === d.steps.length - 1 && !loose.length && !cites.length;
              return (
                <Node key={s.id} dot={stepDot(s.status, s.verified, live)} last={isLast}>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-label font-medium text-text">{humanize(s.name)}</span>
                    {r && <StateChip tone={r.tone}>{r.label === "You press it" ? "Visitor presses it" : r.label}</StateChip>}
                    {s.verified && <StateChip tone="ok">Verified</StateChip>}
                  </div>
                  <p className="text-caption text-text-3">
                    {s.kind === "handoff" ? "Handed back to the visitor" : humanize(s.status)}
                    {s.guard_label ? ` · ${s.guard_label}` : ""}
                  </p>
                  {mine.map(approval)}
                </Node>
              );
            })}
            {loose.map((a, i) => (
              <Node key={a.id} dot={a.decided_at ? "done" : "wait"} last={i === loose.length - 1 && !cites.length}>
                {approval(a)}
              </Node>
            ))}
            {cites.length > 0 && (
              <Node dot="done" last>
                <p className="text-label font-medium text-text">Answered from {plural(cites.length, "source")}</p>
                <div className="pt-1">
                  <Citations items={cites} />
                </div>
              </Node>
            )}
          </ol>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <SubHeading>Activity</SubHeading>
        {d.events.length ? (
          <ol aria-label="Execution events" className="flex flex-col">
            {d.events.map((ev, i) => (
              <li key={ev.id} className="relative flex gap-3 pb-3 last:pb-0">
                {i < d.events.length - 1 && <span aria-hidden="true" className="absolute top-3 bottom-0 left-1 w-px bg-border" />}
                <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full border border-border-strong bg-surface" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-label text-text">{EVENT[ev.type] ?? humanize(ev.type)}</p>
                    <time dateTime={ev.created_at} className="shrink-0 text-caption nums text-text-3">
                      {timeOnly(ev.created_at)}
                    </time>
                  </div>
                  {ev.message && <p className="text-caption text-text-2">{ev.message}</p>}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-label text-text-2">No events yet.</p>
        )}
      </section>
    </div>
  );
}
