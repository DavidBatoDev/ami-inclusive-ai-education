// Website deployments: the per-deployment panels (users and limits, app map, install).
import { useState, type FormEvent } from "react";
import { ICON_PROPS, Icon } from "../../brand/icons";
import { Button, Kw, Notice, TextField, Toggle } from "../../components/ui";
import { forgetScreen, installSnippet, listAppMap, updateDeployment, type AppScreen, type Deployment } from "../api";
import { useApp } from "../app";
import { Confirm, fmtDate, useAsync } from "../ui";
import { Code, StateChip, SubHeading, errText, plural, type Tone } from "./knowledge-shared";

type Notify = (message: string) => void;

const NODE_SIGN = `import { createHmac } from "node:crypto";
// On your server, for the signed-in user:
const userHash = createHmac("sha256", process.env.AMI_SITE_SECRET)
  .update(String(user.id)).digest("hex");`;
const PYTHON_SIGN = `import hashlib, hmac, os
user_hash = hmac.new(os.environ["AMI_SITE_SECRET"].encode(),
                     str(user.id).encode(), hashlib.sha256).hexdigest()`;

/** Signed-in users and the daily run limit for one deployment. */
export function IdentityPanel({ deployment, onChange, notify }: { deployment: Deployment; onChange: (d: Deployment) => void; notify: Notify }) {
  const { canEdit } = useApp();
  const [limit, setLimit] = useState(String(deployment.daily_user_run_limit));
  const [limitError, setLimitError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function update(patch: Parameters<typeof updateDeployment>[1], message: string) {
    setBusy(true);
    setError("");
    try {
      const next = await updateDeployment(deployment.id, patch);
      onChange(next);
      setLimit(String(next.daily_user_run_limit));
      notify(message);
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusy(false);
    }
  }

  function saveLimit(e: FormEvent) {
    e.preventDefault();
    const n = Number(limit);
    if (!Number.isInteger(n) || n < 1 || n > 10000) return setLimitError("Enter a whole number from 1 to 10,000.");
    setLimitError("");
    void update({ daily_user_run_limit: n }, "Daily limit saved");
  }

  return (
    <div className="flex flex-col gap-5">
      <dl className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <dt className="text-caption text-text-2">Accepted visitors</dt>
          <dd className="text-row text-text">{deployment.require_signed_users ? "Signed-in users only" : "Anyone on your site"}</dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-caption text-text-2">Runs per user per day</dt>
          <dd className="font-mono text-row nums text-text">{deployment.daily_user_run_limit.toLocaleString()}</dd>
        </div>
      </dl>

      {canEdit && (
        <div className="flex flex-col gap-4">
          <Toggle
            label="Accept signed-in users only"
            description="Available once site secrets ship. Turning it on now would lock every visitor out."
            checked={deployment.require_signed_users}
            // No site secret can exist yet, so this may only be switched off (never on).
            disabled={busy || !deployment.require_signed_users}
            onChange={(e) => {
              const on = e.currentTarget.checked;
              void update({ require_signed_users: on }, on ? "Only signed-in users can start Ami now" : "Anyone on your site can start Ami again");
            }}
          />
          <form className="flex flex-wrap items-end gap-3" onSubmit={saveLimit}>
            <TextField label="Daily runs per user" inputMode="numeric" className="w-48" value={limit} error={limitError || undefined} onChange={(e) => setLimit(e.target.value)} />
            <Button type="submit" variant="secondary" size="sm" disabled={busy || limit === String(deployment.daily_user_run_limit)}>Save limit</Button>
          </form>
        </div>
      )}
      {error && <p role="alert" className="text-label text-danger">{error}</p>}

      <Notice title="Site secrets aren't available in this build yet.">
        Creating and rotating the secret comes later. Until then, user hashes can't be checked.
      </Notice>

      <div className="flex flex-col gap-3">
        <SubHeading>How to sign a user</SubHeading>
        <p className="text-label text-text-2">
          Sign the user id with HMAC-SHA256 and your site secret, on your server. Add <Kw>data-user-id</Kw> and <Kw>data-user-hash</Kw> to the script tag,
          or call <code className="font-mono text-keys">window.Ami.identify({"{ userId, userHash }"})</code> after sign-in.
        </p>
        <Code label="Node.js example">{NODE_SIGN}</Code>
        <Code label="Python example">{PYTHON_SIGN}</Code>
      </div>
    </div>
  );
}

const RISK: Record<string, { label: string; tone: Tone }> = {
  safe: { label: "Routine", tone: "neutral" },
  consequential: { label: "Needs approval", tone: "attention" },
  critical: { label: "You press it", tone: "danger" },
};
export const riskOf = (r: string) => RISK[r] ?? { label: r, tone: "neutral" as Tone };

/** Screens Ami learned while helping visitors, with personal values removed. */
export function AppMapPanel({ deployment, onChange, notify }: { deployment: Deployment; onChange: (d: Deployment) => void; notify: Notify }) {
  const { canEdit } = useApp();
  const map = useAsync(() => listAppMap(deployment.id), [deployment.id]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [forgetting, setForgetting] = useState<AppScreen | null>(null);

  async function toggle(on: boolean) {
    setBusy(true);
    setError("");
    try {
      onChange(await updateDeployment(deployment.id, { learn_app_map: on }));
      notify(on ? "Ami will learn your app's screens" : "App learning paused");
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusy(false);
    }
  }

  const screens = map.data ?? [];
  return (
    <div className="flex flex-col gap-5">
      <p className="text-label text-text-2">Ami learns your screens as it helps, so the next request starts ahead. Ids, emails and amounts become placeholders.</p>
      {canEdit && (
        <Toggle label="Learn screens from visits" checked={deployment.learn_app_map} disabled={busy} onChange={(e) => void toggle(e.currentTarget.checked)} />
      )}
      {error && <p role="alert" className="text-label text-danger">{error}</p>}

      {map.loading && !map.data ? (
        <p role="status" className="flex items-center gap-2 text-label text-text-2">
          <Icon.processing {...ICON_PROPS} className="ami-icon-spin" /> Loading the app map…
        </p>
      ) : map.error && !map.data ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-button bg-danger-wash px-4 py-3">
          <p className="flex-1 text-label text-danger">The app map could not be loaded.</p>
          <Button variant="secondary" size="sm" icon={Icon.retry} onClick={() => void map.reload()}>Try again</Button>
        </div>
      ) : !screens.length ? (
        <div className="rounded-button border border-border bg-surface-2 px-4 py-3">
          <p className="text-row text-text">No screens yet.</p>
          <p className="text-label text-text-2">{deployment.learn_app_map ? "Screens appear after visitors use Ami on your site." : "Learning is paused, so no screens are recorded."}</p>
        </div>
      ) : (
        <ul className="flex flex-col" aria-label="Learned screens">
          {screens.map((s) => {
            const expanded = open === s.id;
            return (
              <li key={s.id} className="border-b border-border py-2 last:border-b-0">
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? null : s.id)}
                  className="flex min-h-11 w-full items-center gap-3 rounded-button px-2 text-left hover:bg-surface-2"
                >
                  {expanded ? <Icon.less {...ICON_PROPS} className="shrink-0 text-text-2" /> : <Icon.more {...ICON_PROPS} className="shrink-0 text-text-2" />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-mono text-label text-text">{s.route_pattern}</span>
                    <span className="block truncate text-caption text-text-3">
                      {[s.title, plural(s.controls.length, "control"), `seen ${s.visit_count.toLocaleString()}×`, `last ${fmtDate(s.last_seen)}`].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </button>
                {expanded && (
                  <div className="flex flex-col gap-3 py-3 pl-11">
                    {s.controls.length ? (
                      <ul className="flex flex-col gap-2">
                        {s.controls.map((c) => {
                          const r = riskOf(c.risk_class);
                          return (
                            <li key={c.id} className="flex items-center justify-between gap-3">
                              <span className="min-w-0 truncate text-label text-text">{c.label} <span className="text-text-3">· {c.role}</span></span>
                              <StateChip tone={r.tone}>{r.label}</StateChip>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="text-label text-text-2">No controls recorded on this screen.</p>
                    )}
                    {canEdit && (
                      <div>
                        <Button variant="ghost" size="sm" onClick={() => setForgetting(s)}>Forget this screen</Button>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Confirm
        open={!!forgetting}
        title="Forget this screen?"
        body={forgetting ? `${forgetting.route_pattern}: Ami relearns it if visitors use it again.` : undefined}
        confirmLabel="Forget this screen"
        onClose={() => setForgetting(null)}
        onConfirm={async () => {
          if (!forgetting) return;
          try {
            await forgetScreen(forgetting.id);
            map.setData(screens.filter((x) => x.id !== forgetting.id));
            notify("Screen forgotten");
          } catch (e) {
            setError(errText(e));
          }
        }}
      />
    </div>
  );
}

function hostOf(origin: string) {
  try { return new URL(origin).host; } catch { return origin; }
}

/** Copy the snippet, paste it, open the site. */
export function InstallPanel({ deployment, notify }: { deployment: Deployment; notify: Notify }) {
  const snippet = installSnippet(deployment.public_id);
  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet);
      notify("Snippet copied");
    } catch {
      notify("Select the snippet and copy it");
    }
  }
  const step = (n: number, label: string) => (
    <p className="flex items-baseline gap-2 text-row text-text">
      <span className="font-mono text-keys nums text-text-3">{n}</span>
      {label}
    </p>
  );
  return (
    <ol className="flex flex-col gap-6">
      <li className="flex flex-col gap-3">
        {step(1, "Copy your installation snippet")}
        <Code label="Installation snippet">{snippet}</Code>
        <div>
          <Button variant="secondary" size="sm" icon={Icon.duplicate} onClick={() => void copy()}>Copy snippet</Button>
        </div>
      </li>
      <li className="flex flex-col gap-2">
        {step(2, "Paste it before </body>")}
        <p className="text-label text-text-2">Or in your website builder's custom code. It holds a public id only; your provider key stays on the server.</p>
      </li>
      <li className="flex flex-col gap-2">
        {step(3, "Open your website and try it")}
        <p className="text-label text-text-2">Ask something from your published knowledge, then try a page action.</p>
        <div className="flex flex-wrap gap-4">
          {deployment.allowed_origins.map((o) => (
            <a key={o} href={o} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-label underline underline-offset-4">
              Open {hostOf(o)} ↗
            </a>
          ))}
        </div>
      </li>
    </ol>
  );
}
