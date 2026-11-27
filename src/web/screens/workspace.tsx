// Workspace creation: the form (used by the welcome tour's last slide and the dashboard's "New
// workspace" screen) and the inline setup screen (
// the dashboard's "First, a place to work" view).
import { useEffect, useRef, useState, type FormEvent } from "react";
import { prefersReducedMotion } from "../../brand";
import { ICON_PROPS, Icon } from "../../brand/icons";
import { Button, ErrorNotice, Panel, Surface, TextField } from "../../components/ui";
import { createOrganization, type Organization } from "../api";
import { slugify } from "../ui";
import { WelcomeMascot } from "./welcome/mascot";

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SLUG_HELP = "Lowercase letters, numbers, and hyphens.";
/** How long "Workspace ready" stays before the dashboard opens. */
const READY_MS = 1400;

/** Creates a workspace (business name and address), then hands it to `onCreated`. */
export function OrganizationForm({
  onCreated,
  onReady,
  autoFocus,
}: {
  /** Called after "Workspace ready" has shown for a moment (at once under reduced motion). */
  onCreated: (org: Organization) => void | Promise<void>;
  /** Called the moment the workspace exists, before the ready line's pause. */
  onReady?: (org: Organization) => void;
  autoFocus?: boolean;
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
      <p role="status" className="ami-rise-in flex items-center gap-2 text-row text-accent-text">
        <Icon.ready {...ICON_PROPS} />
        Workspace ready. Opening your dashboard…
      </p>
    );
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={(event) => void submit(event)}>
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
          if (!slugEdited) setSlug(slugify(event.target.value));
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
          setSlugEdited(next !== "");
          setSlugError("");
        }}
      />
      {error ? <ErrorNotice title="The workspace could not be created.">{error}</ErrorNotice> : null}
      <div>
        <Button type="submit" disabled={busy}>
          {busy ? "Creating…" : "Create workspace"}
        </Button>
      </div>
    </form>
  );
}

const STEPS = ["Connect a model", "Add what your business knows", "Meet your visitors where they are"];

/** The dashboard's "New workspace" screen: why, three steps, and the form. */
export function WorkspaceSetup({
  onCreated,
  onBack,
}: {
  onCreated: (org: Organization) => void | Promise<void>;
  onBack: () => void;
}) {
  return (
    <Surface texture="footprints" intensity="subtle" className="grid grid-cols-12 gap-8 rounded-panel p-8">
      <div className="col-span-6 flex min-w-0 flex-col gap-4">
        <p className="eyebrow">First, a place to work</p>
        <h1 className="text-h1 font-display text-text">
          Your business,
          <br />
          your workspace.
        </h1>
        <p className="max-w-copy text-body text-text-2">Bring your agents, knowledge, and website deployments together in one place.</p>
        <ol className="mt-2 flex flex-col gap-2" aria-label="What comes next">
          {STEPS.map((label, index) => (
            <li key={label} className="flex items-center gap-3 rounded-tile border border-border bg-surface px-3 py-2.5 text-label text-text">
              <span aria-hidden="true" className="font-mono text-keys nums text-text-3">
                {String(index + 1).padStart(2, "0")}
              </span>
              {label}
            </li>
          ))}
        </ol>
        <div className="mt-2 flex items-end gap-3">
          <WelcomeMascot motion="idle" scale={3} label="Ami" />
          <p className="pb-2 text-label text-text-2">Each workspace has its own knowledge, permissions, and activity.</p>
        </div>
      </div>
      <Panel as="section" className="col-span-6 self-start" padding="lg" aria-labelledby="workspace-form-title">
        <h2 id="workspace-form-title" className="text-h2 font-display text-text">
          Name your workspace
        </h2>
        <p className="mt-1 mb-6 text-label text-text-2">Use your business name. You can change it later.</p>
        <OrganizationForm onCreated={onCreated} autoFocus />
        <Button className="mt-4" variant="ghost" onClick={onBack}>
          Back to workspace
        </Button>
      </Panel>
    </Surface>
  );
}
