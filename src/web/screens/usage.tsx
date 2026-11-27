// Usage: a record of every model call your agents made, on the business's own provider keys or on
// Ami credits, plus the workspace's Ami credit balance (available, reserved for calls in flight, spent).
import { Icon } from "../../brand/icons";
import { Button, EmptyState, ErrorNotice, Notice, PageHeader, StatCard } from "../../components/ui";
import { fundingLabel, getCredits, listUsage, type UsageRecord } from "../api";
import { useApp } from "../app";
import { Loading, fmtDate, fmtNumber, fmtUsd, useAsync } from "../ui";
import { StateChip, humanize, type Tone } from "./knowledge-shared";

const TBL = {
  frame: "overflow-hidden rounded-panel border border-border bg-surface shadow-card",
  table: "w-full border-collapse text-left",
  th: "border-b border-border bg-surface-2 px-4 py-2.5 text-caption font-medium whitespace-nowrap text-text-3",
  td: "border-b border-border px-4 py-3 align-middle text-label text-text",
  num: "text-right nums",
};

function totals(rows: UsageRecord[]) {
  return rows.reduce(
    (t, r) => ({
      input: t.input + r.input_tokens,
      output: t.output + r.output_tokens,
      cacheRead: t.cacheRead + r.cache_read_tokens,
      cacheWrite: t.cacheWrite + r.cache_write_tokens,
      cost: t.cost + r.cost_micro_usd,
    }),
    { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, cost: 0 },
  );
}

const PROVIDER_LABEL: Record<string, string> = { openai: "OpenAI", anthropic: "Anthropic" };

const statusTone = (s: string): Tone => (/fail|error|denied|reject/i.test(s) ? "danger" : /succe|^ok$|complete|done/i.test(s) ? "ok" : "neutral");

export function UsageScreen() {
  const { org, go } = useApp();
  const usage = useAsync(() => listUsage(org.id), [org.id]);
  const credits = useAsync(() => getCredits(org.id), [org.id]);
  const c = credits.data;
  const rows = usage.data ?? [];
  const t = totals(rows);
  const priced = rows.some((r) => r.cost_micro_usd > 0);

  const header = (
    <PageHeader
      title="Usage"
      hint="What your agents used, call by call."
      illustration="usage"
      action={
        <Button
          variant="secondary"
          icon={Icon.retry}
          disabled={usage.loading}
          onClick={() => {
            void usage.reload();
            void credits.reload();
          }}
        >
          {usage.loading && usage.data ? "Refreshing…" : "Refresh"}
        </Button>
      }
    />
  );

  let body;
  if (usage.loading && !usage.data) body = <Loading variant="stats" label="Adding up usage…" />;
  else if (usage.error && !usage.data) {
    body = (
      <ErrorNotice title="Usage could not be loaded." onRetry={() => void usage.reload()}>
        {usage.error}
      </ErrorNotice>
    );
  } else if (!rows.length) {
    body = (
      <EmptyState
        title="No model activity yet"
        body="Conversations, connection tests and agent work appear here."
        moment="idle"
        action={{ label: "Put Ami on your website", icon: Icon.globe, onClick: () => go("/dashboard/deployments?new") }}
        secondary={{ label: "Test a provider", icon: Icon.key, onClick: () => go("/dashboard/providers") }}
      />
    );
  } else {
    body = (
      <section aria-label="Usage" className="flex flex-col gap-4">
        <div className={priced ? "ami-stagger grid grid-cols-4 gap-3" : "ami-stagger grid grid-cols-3 gap-3"}>
          <StatCard label="Model calls" value={fmtNumber(rows.length)} hint={rows.length >= 100 ? "Latest 100 calls" : "All recorded calls"} />
          <StatCard label="Tokens" value={fmtNumber(t.input + t.output)} hint={`${fmtNumber(t.input)} in · ${fmtNumber(t.output)} out`} />
          <StatCard label="Cache tokens" value={fmtNumber(t.cacheRead + t.cacheWrite)} hint={`${fmtNumber(t.cacheRead)} read · ${fmtNumber(t.cacheWrite)} write`} />
          {priced && <StatCard label="Estimated cost" value={fmtUsd(t.cost)} hint="Estimated from model prices" />}
        </div>
        <Notice>Calls on your own key are billed by your provider. Calls on Ami credits are charged to this workspace's credits.</Notice>

        <div className={TBL.frame}>
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <h2 className="text-title text-text">Recent model activity</h2>
            <span className="text-caption nums text-text-3">{fmtNumber(rows.length)} calls</span>
          </div>
          <div className="overflow-x-auto">
            <table className={TBL.table}>
              <thead>
                <tr>
                  <th className={TBL.th}>Date</th>
                  <th className={TBL.th}>Provider / model</th>
                  <th className={TBL.th}>Operation</th>
                  <th className={TBL.th}>Funding</th>
                  <th className={`${TBL.th} text-right`}>Tokens</th>
                  <th className={`${TBL.th} text-right`}>Cost</th>
                  <th className={TBL.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="transition-colors hover:bg-surface-2 [&:last-child>td]:border-b-0">
                    <td className={`${TBL.td} text-caption whitespace-nowrap text-text-2`}>{fmtDate(r.created_at)}</td>
                    <td className={TBL.td}>
                      <p>{PROVIDER_LABEL[r.provider] ?? humanize(r.provider)}</p>
                      <p className="font-mono text-caption break-all text-text-3">{r.model || humanize(r.operation)}</p>
                    </td>
                    <td className={`${TBL.td} first-letter:uppercase`}>{humanize(r.operation)}</td>
                    <td className={`${TBL.td} whitespace-nowrap text-text-2`}>{fundingLabel(r.funding_source)}</td>
                    <td className={`${TBL.td} ${TBL.num}`}>
                      <p>
                        {fmtNumber(r.input_tokens)} in · {fmtNumber(r.output_tokens)} out
                      </p>
                      <p className="text-caption text-text-3">
                        {fmtNumber(r.cache_read_tokens)} read · {fmtNumber(r.cache_write_tokens)} write
                      </p>
                    </td>
                    <td className={`${TBL.td} ${TBL.num}`}>
                      {r.cost_micro_usd > 0 ? (
                        <>
                          <p>{fmtUsd(r.cost_micro_usd)}</p>
                          {r.cost_is_estimate && <p className="text-caption text-text-3">Estimated</p>}
                        </>
                      ) : (
                        <p className="text-caption text-text-3">Not priced</p>
                      )}
                    </td>
                    <td className={TBL.td}>
                      <StateChip tone={statusTone(r.status)}>
                        <span className="first-letter:uppercase">{humanize(r.status)}</span>
                      </StateChip>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    );
  }

  // Ami credits: shown whenever the balance loads (also before any calls), never invented.
  const creditPanel = c && (
    <section aria-label="Ami credits" className="mb-4 overflow-hidden rounded-panel border border-border bg-surface shadow-card">
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h2 className="text-title text-text">Ami credits</h2>
        {c.granted === 0 && <span className="text-caption text-text-3">No Ami credits granted yet</span>}
      </header>
      <dl className="grid grid-cols-3 divide-x divide-border">
        {[
          ["Available", fmtUsd(c.available), "Ready for new calls"],
          ["Reserved", fmtUsd(c.reserved), "Held for calls in progress"],
          ["Spent", fmtUsd(c.spent), "Charged so far"],
        ].map(([label, value, hint]) => (
          <div key={label} className="flex flex-col gap-0.5 px-4 py-3">
            <dt className="text-caption font-medium text-text-3">{label}</dt>
            <dd className="text-h2 nums text-text">{value}</dd>
            <dd className="text-caption text-text-2">{hint}</dd>
          </div>
        ))}
      </dl>
    </section>
  );

  return (
    <>
      {header}
      {creditPanel}
      {body}
    </>
  );
}
