// Workspace settings. Owner renames; everyone reads. Appearance is a per-browser preference.
import { useState, type FormEvent, type ReactNode } from "react";
import { useTheme } from "../../brand";
import { ICON_PROPS, Icon } from "../../brand/icons";
import { Button, ErrorNotice, PageHeader, SegmentedControl, Tag, TextField, Toast, useToast } from "../../components/ui";
import { renameOrganization } from "../api";
import { useApp } from "../app";

const ROLE: Record<string, string> = { owner: "Owner", admin: "Admin", member: "Member" };

/** One settings row: what it is on the left, the control on the right. */
function Row({ label, hint, children }: { label: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-5 items-center gap-6 border-t border-border px-5 py-4 first:border-t-0">
      <div className="col-span-2 flex flex-col gap-0.5">
        <span className="text-row text-text">{label}</span>
        {hint && <span className="text-caption text-text-3">{hint}</span>}
      </div>
      <div className="col-span-3 min-w-0">{children}</div>
    </div>
  );
}

export function SettingsScreen() {
  const { org, reloadOrgs } = useApp();
  const { theme, setTheme } = useTheme();
  const isOwner = org.role === "owner";
  const [name, setName] = useState(org.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const toast = useToast();
  const trimmed = name.trim();
  const dirty = trimmed !== org.name;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!trimmed) return;
    setBusy(true);
    setError("");
    try {
      await renameOrganization(org.id, trimmed);
      await reloadOrgs();
      setName(trimmed);
      toast.show("Workspace updated");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function copySlug() {
    try {
      await navigator.clipboard.writeText(org.slug);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: the address stays selectable */
    }
  }

  return (
    <>
      <PageHeader illustration="workspace" title="Workspace settings" hint="The name and ownership details for this workspace." />

      <div className="ami-stagger flex max-w-3xl flex-col gap-5">
        <form onSubmit={(e) => void submit(e)} className="overflow-hidden rounded-panel border border-border bg-surface shadow-card">
          <header className="border-b border-border px-5 py-3.5">
            <h2 className="text-title text-text">General</h2>
          </header>
          <Row label="Business name" hint={isOwner ? "Shown to your team across Ami." : "Only the owner can rename the workspace."}>
            <TextField
              label="Business name"
              className="[&>label]:sr-only"
              required
              maxLength={120}
              disabled={!isOwner || busy}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Row>
          <Row label="Workspace address" hint="Used in links and the API. It doesn't change.">
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-input border border-border bg-surface-2 px-3 py-1.5 font-mono text-label text-text">{org.slug}</code>
              <Button variant="secondary" size="sm" icon={copied ? Icon.check : Icon.copy} onClick={() => void copySlug()}>
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
          </Row>
          <Row label="Your role" hint="Members can view; owners and admins can change things.">
            <Tag className="gap-1.5">
              <Icon.users {...ICON_PROPS} size={13} />
              {ROLE[org.role] ?? org.role}
            </Tag>
          </Row>
          {error && (
            <div className="border-t border-border px-5 py-4">
              <ErrorNotice title="Settings weren't saved.">{error}</ErrorNotice>
            </div>
          )}
          <footer className="flex items-center justify-between gap-4 border-t border-border bg-surface-2 px-5 py-3">
            <p className="text-caption text-text-3">
              {isOwner ? (dirty ? "You have unsaved changes." : "All changes saved.") : "Only the workspace owner can change these settings."}
            </p>
            {isOwner && (
              <div className="flex items-center gap-2">
                {dirty && (
                  <Button variant="ghost" disabled={busy} onClick={() => setName(org.name)}>
                    Discard
                  </Button>
                )}
                <Button type="submit" disabled={busy || !trimmed || !dirty}>
                  {busy ? "Saving…" : "Save changes"}
                </Button>
              </div>
            )}
          </footer>
        </form>

        <section className="overflow-hidden rounded-panel border border-border bg-surface shadow-card" aria-labelledby="appearance-heading">
          <header className="border-b border-border px-5 py-3.5">
            <h2 id="appearance-heading" className="text-title text-text">
              Appearance
            </h2>
          </header>
          <Row label="Theme" hint="Saved in this browser.">
            <SegmentedControl
              label="Theme"
              value={theme}
              onChange={(v) => setTheme(v)}
              options={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
                { value: "system", label: "Match system" },
              ]}
            />
          </Row>
        </section>
      </div>
      <Toast {...toast.props} />
    </>
  );
}
