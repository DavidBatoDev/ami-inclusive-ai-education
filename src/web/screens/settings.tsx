// Workspace settings. Owner renames; everyone reads.
import { useState, type FormEvent } from "react";
import { Button, ErrorNotice, Notice, PageHeader, Panel, Surface, TextField, Toast, useToast } from "../../components/ui";
import { renameOrganization } from "../api";
import { useApp } from "../app";

const ROLE: Record<string, string> = { owner: "Owner", admin: "Admin", member: "Member" };

export function SettingsScreen() {
  const { org, reloadOrgs } = useApp();
  const isOwner = org.role === "owner";
  const [name, setName] = useState(org.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();
  const trimmed = name.trim();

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

  return (
    <>
      <PageHeader title="Workspace settings" hint="The name and ownership details for this workspace." />
      <Surface texture="none" className="max-w-copy">
        <Panel as="section" eyebrow="Workspace">
          <form className="flex flex-col gap-6" onSubmit={(e) => void submit(e)}>
            <TextField
              label="Business name"
              required
              maxLength={120}
              disabled={!isOwner || busy}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <dl className="grid grid-cols-2 gap-6">
              <div className="flex flex-col gap-1">
                <dt className="text-label text-text-2">Workspace address</dt>
                <dd className="font-mono text-keys text-text">{org.slug}</dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-label text-text-2">Your role</dt>
                <dd className="text-body text-text">{ROLE[org.role] ?? org.role}</dd>
              </div>
            </dl>
            {error && <ErrorNotice title="Settings weren't saved.">{error}</ErrorNotice>}
            {isOwner ? (
              <div>
                <Button type="submit" disabled={busy || !trimmed || trimmed === org.name}>
                  {busy ? "Saving…" : "Save settings"}
                </Button>
              </div>
            ) : (
              <Notice>Only the workspace owner can change these settings.</Notice>
            )}
          </form>
        </Panel>
      </Surface>
      <Toast {...toast.props} />
    </>
  );
}
