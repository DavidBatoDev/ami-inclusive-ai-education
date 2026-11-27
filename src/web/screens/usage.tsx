// Usage: a record of every model call your agents made, on the business's own provider keys or on
// Ami credits, plus the workspace's Ami credit balance (available, reserved for calls in flight, spent).
import { Icon } from "../../brand/icons";
import { Button, EmptyState, ErrorNotice, Notice, PageHeader, Panel } from "../../components/ui";
import { fundingLabel, getCredits, listUsage, type UsageRecord } from "../api";
import { useApp } from "../app";
import { Loading, fmtDate, fmtNumber, fmtUsd, useAsync } from "../ui";
import { Section, TABLE, humanize } from "./knowledge-shared";

function Metric({ label, value, caption }: { label: string; value: string; caption?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-button border border-border bg-surface px-4 py-3">
      <dt className="text-caption text-text-2">{label}</dt>
      <dd className="font-mono text-h2 nums text-text">{value}</dd>
      {caption && <dd className="text-caption text-text-3">{caption}</dd>}
    </div>
  );
}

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

export function UsageScreen() {
  const { org } = useApp();
  const usage = useAsync(() => listUsage(org.id), [org.id]);
  const credits = useAsync(() => getCredits(org.id), [org.id]);
  const rows = usage.data ?? [];
  const t = totals(rows);
  const priced = rows.some((r) => r.cost_micro_usd > 0);

  const header = (
    <PageHeader
      title="Usage"
      hint="What your agents used, call by call."
      action={
        <Button variant="secondary" icon={Icon.retry} disabled={usage.loading} onClick={() => {
            void usage.reload();
            void credits.reload();
          }}>
          {usage.loading && usage.data ? "Refreshing…" : "Refresh usage"}
        </Button>
      }
    />
  );

  let body;
  if (usage.loading && !usage.data) body = <Loading label="Adding up usage…" />;
  else if (usage.error && !usage.data) {
    body = <ErrorNotice title="Usage could not be loaded." onRetry={() => void usage.reload()}>{usage.error}</ErrorNotice>;
  } else if (!rows.length) {
    body = (
      <Section>
        <EmptyState title="No model activity yet." body="Conversations, connection tests and agent work appear here." />
      </Section>
    );
  } else {
    body = (
      <Section aria-label="Usage">
        <dl className="grid grid-cols-3 gap-4">
          <Metric label="Model calls" value={fmtNumber(rows.length)} caption={rows.length >= 100 ? "Latest 100 calls" : undefined} />
          <Metric
            label="Tokens"
            value={fmtNumber(t.input + t.output)}
            caption={`${fmtNumber(t.input)} in · ${fmtNumber(t.output)} out · ${fmtNumber(t.cacheRead)} cache read · ${fmtNumber(t.cacheWrite)} cache write`}
          />
          {priced
            ? <Metric label="Estimated cost" value={fmtUsd(t.cost)} caption="Estimated from model prices" />
            : <Metric label="Estimated cost" value="Not priced" caption="Costs appear when model prices are configured." />}
        </dl>
        <Notice>Calls on your own key are billed by your provider. Calls on Ami credits are charged to this workspace's credits.</Notice>
        <Panel title="Recent model activity" padding="md">
          <div className={TABLE.wrap}>
            <table className={TABLE.table}>
              <thead>
                <tr>
                  <th className={TABLE.th}>Date</th>
                  <th className={TABLE.th}>Provider / model</th>
                  <th className={TABLE.th}>Operation</th>
                  <th className={TABLE.th}>Funding</th>
                  <th className={`${TABLE.th} text-right`}>Tokens</th>
                  <th className={`${TABLE.th} text-right`}>Cost</th>
                  <th className={TABLE.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className={`${TABLE.td} whitespace-nowrap text-caption text-text-2`}>{fmtDate(r.created_at)}</td>
                    <td className={TABLE.td}>
                      <p className="capitalize">{r.provider}</p>
                      <p className="break-all font-mono text-caption text-text-3">{r.model || humanize(r.operation)}</p>
                    </td>
                    <td className={`${TABLE.td} first-letter:uppercase`}>{humanize(r.operation)}</td>
                    <td className={`${TABLE.td} whitespace-nowrap`}>{fundingLabel(r.funding_source)}</td>
                    <td className={`${TABLE.td} ${TABLE.num}`}>
                      <p>{fmtNumber(r.input_tokens)} in · {fmtNumber(r.output_tokens)} out</p>
                      <p className="text-caption text-text-3">{fmtNumber(r.cache_read_tokens)} read · {fmtNumber(r.cache_write_tokens)} write</p>
                    </td>
                    <td className={`${TABLE.td} ${TABLE.num}`}>
                      {r.cost_micro_usd > 0 ? (
                        <>
                          <p>{fmtUsd(r.cost_micro_usd)}</p>
                          {r.cost_is_estimate && <p className="text-caption text-text-3">Estimated</p>}
                        </>
                      ) : (
                        <p className="text-caption text-text-3">Not priced</p>
                      )}
                    </td>
                    <td className={`${TABLE.td} first-letter:uppercase`}>{humanize(r.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </Section>
    );
  }

  const c = credits.data;
  const creditPanel = c && (
    <Section aria-label="Ami credits">
      <Panel title="Ami credits" padding="md">
        <dl className="grid grid-cols-3 gap-4">
          <Metric label="Available" value={fmtUsd(c.available)} caption={c.granted === 0 ? "No Ami credits granted yet" : undefined} />
          <Metric label="Reserved" value={fmtUsd(c.reserved)} caption="Held for calls in progress" />
          <Metric label="Spent" value={fmtUsd(c.spent)} />
        </dl>
      </Panel>
    </Section>
  );

  return (
    <>
      {header}
      {creditPanel}
      {body}
    </>
  );
}
