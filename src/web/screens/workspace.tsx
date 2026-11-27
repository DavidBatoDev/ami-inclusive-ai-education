// Workspace creation: the form (used by the welcome tour's last slide) and the "New workspace"
// dialog opened from the sidebar's workspace switcher.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { prefersReducedMotion } from "../../brand";
import { ICON_PROPS, Icon } from "../../brand/icons";
import { Illustration } from "../../brand/illustrations";
import { Button, Dialog, DialogFooter, ErrorNotice, TextField } from "../../components/ui";
import { createOrganization, type Organization } from "../api";
import { slugify } from "../ui";

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SLUG_HELP = "Lowercase letters, numbers, and hyphens.";
/** How long "Workspace ready" stays before the dashboard opens. */
const READY_MS = 1400;

/** Creates a workspace (business name and address), then hands it to `onCreated`. */
export function OrganizationForm({
  onCreated,
  onReady,
  autoFocus,
  onCancel,
  onDraft,
}: {
  /** Called after "Workspace ready" has shown for a moment (at once under reduced motion). */
  onCreated: (org: Organization) => void | Promise<void>;
  /** Called the moment the workspace exists, before the ready line's pause. */
  onReady?: (org: Organization) => void;
  /** Live name + address while typing (previews). */
  onDraft?: (draft: { name: string; slug: string }) => void;
  autoFocus?: boolean;
  /** Inside a dialog: render Cancel + Create in the dialog footer. */
  onCancel?: () => void;
}) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  // The address follows the name until the visitor edits it (clearing it hands it back).
  const [slugEdited, setSlugEdited] = useState(false);
  const [slugError, setSlugError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(false);
  const slugRef = useRef<HTMLInputElement>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || created) return;
    const cleanName = name.trim();
    const cleanSlug = slug.trim().toLowerCase();
    if (cleanSlug.length < 2 || cleanSlug.length > 63 || !SLUG_PATTERN.test(cleanSlug)) {
      setSlugError(`Use 2 to 63 characters. ${SLUG_HELP}`);
      slugRef.current?.focus();
      return;
    }
    setBusy(true);
    setError("");
    setSlugError("");
    let org: Organization;
    try {
      org = await createOrganization(cleanName, cleanSlug);
    } catch (failure) {
      if (!mounted.current) return;
      const message = failure instanceof Error ? failure.message : String(failure);
      if (/already exists|duplicate|unique|organizations_slug/i.test(message)) {
        setSlugError("That address is taken. Try another one.");
        slugRef.current?.focus();
      } else if (/check constraint|violates check/i.test(message)) {
        setSlugError(`Use 2 to 63 characters. ${SLUG_HELP}`);
        slugRef.current?.focus();
      } else setError(message);
      setBusy(false);
      return;
    }
    if (!mounted.current) return;
    setBusy(false);
    setCreated(true);
    onReady?.(org);
    window.setTimeout(
      () => {
        void Promise.resolve()
          .then(() => onCreated(org))
          .catch((failure) => {
            if (!mounted.current) return;
            setCreated(false);
            setError(failure instanceof Error ? failure.message : "The workspace was created, but the dashboard could not open.");
          });
      },
      prefersReducedMotion() ? 0 : READY_MS,
    );
  }

  if (created) {
    return (
      <div role="status" className="ami-page-in flex flex-col items-center gap-2 py-6 text-center">
        <Illustration name="success" size={120} />
        <p className="text-row text-text">Workspace ready</p>
        <p className="flex items-center gap-2 text-label text-text-2">
          <Icon.processing {...ICON_PROPS} size={14} className="ami-icon-spin" />
          Opening your dashboard…
        </p>
      </div>
    );
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={(event) => void submit(event)}>
      <TextField
        label="Business name"
        name="organization"
        autoComplete="organization"
        autoFocus={autoFocus}
        required
        maxLength={120}
        disabled={busy}
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          const nextSlug = slugEdited ? slug : slugify(event.target.value);
          if (!slugEdited) setSlug(nextSlug);
          onDraft?.({ name: event.target.value, slug: nextSlug });
          setSlugError("");
        }}
      />
      <TextField
        ref={slugRef}
        label="Workspace address"
        name="slug"
        helper={SLUG_HELP}
        error={slugError || undefined}
        required
        pattern="[a-z0-9]+(-[a-z0-9]+)*"
        title={SLUG_HELP}
        minLength={2}
        maxLength={63}
        spellCheck={false}
        autoCapitalize="none"
        disabled={busy}
        inputClassName="font-mono"
        value={slug}
        onChange={(event) => {
          const next = event.target.value.toLowerCase();
          setSlug(next);
          onDraft?.({ name, slug: next });
          setSlugEdited(next !== "");
          setSlugError("");
        }}
      />
      {error ? <ErrorNotice title="The workspace could not be created.">{error}</ErrorNotice> : null}
      {onCancel ? (
        <DialogFooter>
          <Button variant="ghost" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy || !name.trim()}>
            {busy ? "Creating…" : "Create workspace"}
          </Button>
        </DialogFooter>
      ) : (
        <div>
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? "Creating…" : "Create workspace"}
          </Button>
        </div>
      )}
    </form>
  );
}

/** "New workspace" from the sidebar switcher: the form in a modal. */
export function NewWorkspaceDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (org: Organization) => void | Promise<void>;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Create a workspace"
      body="Each workspace has its own agents, knowledge and activity."
      illustration="workspace"
    >
      {open && <OrganizationForm onCreated={onCreated} onCancel={onClose} autoFocus />}
    </Dialog>
  );
}
