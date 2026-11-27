// Website deployments: the per-deployment panels (users and limits, app map, install).
// They render inside the deployment dialogs (manage drawer, install dialog, new-deployment stepper).
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ICON_PROPS, Icon } from "../../brand/icons";
import { Button, EmptyState, ErrorNotice, Kw, Notice, Skeleton, TextField, Toggle, cn } from "../../components/ui";
import { forgetScreen, installSnippet, listAppMap, updateDeployment, type AppScreen, type Deployment } from "../api";
import { useApp } from "../app";
import { Confirm, fmtDate, useAsync } from "../ui";
import { StateChip, SubHeading, errText, plural, type Tone } from "./knowledge-shared";
import { PLATFORMS, snippetParts, type PlatformId } from "./templates/deployments";

type Notify = (message: string) => void;

const NODE_SIGN = `import { createHmac } from "node:crypto";
// On your server, for the signed-in user:
const userHash = createHmac("sha256", process.env.AMI_SITE_SECRET)
  .update(String(user.id)).digest("hex");`;
const PYTHON_SIGN = `import hashlib, hmac, os
user_hash = hmac.new(os.environ["AMI_SITE_SECRET"].encode(),
                     str(user.id).encode(), hashlib.sha256).hexdigest()`;

/** Code block with a language label and a Copy button that confirms in place. */
export function CodeBlock({ code, label, lang, notify }: { code: string; label: string; lang: string; notify?: Notify }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
      notify?.(`${label} copied`);
    } catch {
      notify?.("Select the code and copy it");
    }
  }
  return (
    <figure className="overflow-hidden rounded-tile border border-border bg-surface-2">
      <figcaption className="flex items-center justify-between gap-3 border-b border-border py-1 pr-1 pl-3">
        <span className="text-caption font-medium text-text-3">{lang}</span>
        <button
          type="button"
          onClick={() => void copy()}
          aria-label={`Copy ${label.toLowerCase()}`}
          className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-caption font-medium text-text-2 transition-colors hover:bg-surface hover:text-text"
        >
          {copied ? <Icon.check {...ICON_PROPS} size={14} className="text-accent-text" /> : <Icon.copy {...ICON_PROPS} size={14} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </figcaption>
      <pre aria-label={label} className="ami-scroll overflow-x-auto p-3 font-mono text-keys leading-5 whitespace-pre text-text">
        {code}
      </pre>
    </figure>
  );
}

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
      <dl className="grid grid-cols-2 overflow-hidden rounded-tile border border-border">
        <div className="flex flex-col gap-0.5 border-r border-border px-4 py-3">
          <dt className="text-caption text-text-3">Accepted visitors</dt>
          <dd className="text-row text-text">{deployment.require_signed_users ? "Signed-in users only" : "Anyone on your site"}</dd>
        </div>
        <div className="flex flex-col gap-0.5 px-4 py-3">
          <dt className="text-caption text-text-3">Runs per user per day</dt>
          <dd className="text-row nums text-text">{deployment.daily_user_run_limit.toLocaleString()}</dd>
        </div>
      </dl>

      {canEdit && (
        <div className="flex flex-col gap-3">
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
          <form className="flex flex-wrap items-end gap-2" onSubmit={saveLimit}>
            <TextField label="Daily runs per user" inputMode="numeric" className="w-44" inputClassName="nums" value={limit} error={limitError || undefined} onChange={(e) => setLimit(e.target.value)} />
            <Button type="submit" variant="secondary" disabled={busy || limit === String(deployment.daily_user_run_limit)}>
              {busy ? "Saving…" : "Save limit"}
            </Button>
          </form>
        </div>
      )}
      {error && <ErrorNotice title="That change wasn't saved.">{error}</ErrorNotice>}

      <Notice title="Site secrets aren't available in this build yet.">
        Creating and rotating the secret comes later. Until then, user hashes can't be checked.
      </Notice>

      <div className="flex flex-col gap-3">
        <SubHeading>How to sign a user</SubHeading>
        <p className="text-label text-text-2">
          Sign the user id with HMAC-SHA256 and your site secret, on your server. Add <Kw>data-user-id</Kw> and <Kw>data-user-hash</Kw> to the script tag,
          or call <code className="rounded-code bg-surface-2 px-1 font-mono text-keys">window.Ami.identify({"{ userId, userHash }"})</code> after sign-in.
        </p>
        <CodeBlock code={NODE_SIGN} label="Node.js example" lang="Node.js" notify={notify} />
        <CodeBlock code={PYTHON_SIGN} label="Python example" lang="Python" notify={notify} />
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
    <div className="flex flex-col gap-4">
      <p className="text-label text-text-2">Ami learns your screens as it helps, so the next request starts ahead. Ids, emails and amounts become placeholders.</p>
      {canEdit && (
        <Toggle label="Learn screens from visits" checked={deployment.learn_app_map} disabled={busy} onChange={(e) => void toggle(e.currentTarget.checked)} />
      )}
      {error && <ErrorNotice title="That change wasn't saved.">{error}</ErrorNotice>}

      {map.loading && !map.data ? (
        <div role="status" aria-busy="true" className="flex flex-col overflow-hidden rounded-tile border border-border">
          <span className="sr-only">Loading the app map…</span>
          {[0, 1, 2].map((i) => (
            <div key={i} aria-hidden="true" className="flex flex-col gap-2 border-b border-border px-3 py-3 last:border-b-0">
              <Skeleton width={["42%", "56%", "36%"][i]} height={11} />
              <Skeleton width="28%" height={9} />
            </div>
          ))}
        </div>
      ) : map.error && !map.data ? (
        <ErrorNotice title="The app map could not be loaded." onRetry={() => void map.reload()}>
          {map.error}
        </ErrorNotice>
      ) : !screens.length ? (
        <EmptyState
          size="compact"
          illustration="website"
          title="No screens yet"
          body={deployment.learn_app_map ? "Screens appear after visitors use Ami on your site." : "Learning is paused, so no screens are recorded."}
        />
      ) : (
        <ul className="ami-stagger flex flex-col overflow-hidden rounded-tile border border-border" aria-label="Learned screens">
          {screens.map((s) => {
            const expanded = open === s.id;
            return (
              <li key={s.id} className="border-b border-border last:border-b-0">
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? null : s.id)}
                  className={cn("flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-surface-2", expanded && "bg-surface-2")}
                >
                  <Icon.chevronRight
                    {...ICON_PROPS}
                    size={16}
                    className={cn("shrink-0 text-text-3 transition-transform duration-200", expanded && "rotate-90")}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-mono text-label text-text">{s.route_pattern}</span>
                    <span className="block truncate text-caption text-text-3">
                      {[s.title, plural(s.controls.length, "control"), `seen ${s.visit_count.toLocaleString()}×`, `last ${fmtDate(s.last_seen)}`].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </button>
                {expanded && (
                  <div className="ami-expand flex flex-col gap-3 border-t border-border bg-surface-2 py-3 pr-3 pl-10">
                    {s.controls.length ? (
                      <ul className="flex flex-col gap-1.5">
                        {s.controls.map((c) => {
                          const r = riskOf(c.risk_class);
                          return (
                            <li key={c.id} className="flex items-center justify-between gap-3">
                              <span className="min-w-0 truncate text-label text-text">
                                {c.label} <span className="text-text-3">· {c.role}</span>
                              </span>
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
                        <Button variant="ghost" size="sm" icon={Icon.delete} className="-ml-2" onClick={() => setForgetting(s)}>
                          Forget this screen
                        </Button>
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

export function hostOf(origin: string) {
  try {
    return new URL(origin).host;
  } catch {
    return origin;
  }
}

/** "Open acme.ph" buttons for a deployment's origins. */
export function OpenSiteLinks({ origins }: { origins: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {origins.map((o) => (
        <a
          key={o}
          href={o}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-8 items-center gap-1.5 rounded-button border border-border-strong bg-surface px-3 text-label font-medium text-text no-underline shadow-card transition-colors hover:bg-surface-2"
        >
          Open {hostOf(o)}
          <Icon.openExternal {...ICON_PROPS} size={14} className="text-text-3" />
        </a>
      ))}
    </div>
  );
}

/** Platform picker: one pill per install template (radio group). */
function PlatformPicker({ value, onChange }: { value: PlatformId; onChange: (id: PlatformId) => void }) {
  return (
    <div role="radiogroup" aria-label="Where is your website built?" className="flex flex-wrap gap-1.5">
      {PLATFORMS.map((p) => {
        const on = p.id === value;
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(p.id)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-pill border px-3 text-label transition-[background-color,border-color,color,box-shadow] duration-150",
              on
                ? "border-accent bg-accent-wash font-medium text-accent-text ring-2 ring-accent-wash"
                : "border-border bg-surface text-text-2 hover:border-border-strong hover:text-text",
            )}
          >
            {on && <Icon.check {...ICON_PROPS} size={13} strokeWidth={2.5} />}
            {p.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Install guide built from platform templates: pick where the site is built, follow its steps,
 * copy the tailored code. The snippet always comes from installSnippet(public_id).
 */
export function InstallPanel({ deployment, notify, showLinks = true }: { deployment: Deployment; notify: Notify; showLinks?: boolean }) {
  const parts = snippetParts(installSnippet(deployment.public_id));
  const [platform, setPlatform] = useState<PlatformId>("html");
  const t = PLATFORMS.find((p) => p.id === platform) ?? PLATFORMS[0];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <p className="text-caption font-medium text-text-3">Where is your website built?</p>
        <PlatformPicker value={platform} onChange={setPlatform} />
      </div>
      <div key={platform} className="ami-fade-in flex flex-col gap-3 rounded-tile border border-border bg-surface p-3.5">
        <p className="flex items-start gap-2 text-label text-text-2">
          <Icon.info {...ICON_PROPS} size={15} className="mt-0.5 shrink-0 text-text-3" />
          <span>
            <span className="font-medium text-text">{t.label}:</span> {t.where}
          </span>
        </p>
        <ol className="flex flex-col gap-2">
          {t.steps.map((s, i) => (
            <li key={s} className="flex items-start gap-2.5 text-label text-text">
              <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded-full bg-surface-2 text-caption font-semibold nums text-text-2">
                {i + 1}
              </span>
              <span className="pt-px">{s}</span>
            </li>
          ))}
        </ol>
        <CodeBlock code={t.code(parts)} label={`${t.label} snippet`} lang={t.lang} notify={notify} />
      </div>
      <p className="flex items-center gap-2 text-caption text-text-3">
        <Icon.lock {...ICON_PROPS} size={13} />
        The snippet holds a public id only; your provider key stays on the server.
      </p>
      {showLinks && deployment.allowed_origins.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-caption font-medium text-text-3">Then open your website and ask something you published</p>
          <OpenSiteLinks origins={deployment.allowed_origins} />
        </div>
      )}
    </div>
  );
}
