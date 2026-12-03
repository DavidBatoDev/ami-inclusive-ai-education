// Ami web app: routes, session, workspace context and the dashboard shell. Screens live in src/web/screens/*.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { useTheme } from "../brand";
import { ICON_PROPS, Icon, type IconComponent } from "../brand/icons";
import { AppShell, ErrorNotice, cn, type NavItem } from "../components/ui";
import { supabase } from "../lib/supabase";
import { listOrganizations, type Organization } from "./api";
import { AuthScreen, type AuthMode } from "./screens/auth";
import { WelcomeTour } from "./screens/welcome";
import { NewWorkspaceDialog } from "./screens/workspace";
import { OverviewScreen } from "./screens/overview";
import { AgentsScreen } from "./screens/agents";
import { ProvidersScreen } from "./screens/providers";
import { KnowledgeScreen } from "./screens/knowledge";
import { DeploymentsScreen } from "./screens/deployments";
import { ExecutionsScreen } from "./screens/executions";
import { UsageScreen } from "./screens/usage";
import { SettingsScreen } from "./screens/settings";
import { Splash } from "./ui";

// ---- router: path-based, pushState ---------------------------------------------------------------
export type Section = "overview" | "agents" | "providers" | "knowledge" | "deployments" | "executions" | "usage" | "settings";
export const SECTIONS: { id: Section; label: string; icon: IconComponent; group?: string }[] = [
  { id: "overview", label: "Overview", icon: Icon.overview },
  { id: "providers", label: "Model providers", icon: Icon.key, group: "Build" },
  { id: "agents", label: "Agents", icon: Icon.agent, group: "Build" },
  { id: "knowledge", label: "Knowledge", icon: Icon.knowledgeBase, group: "Build" },
  { id: "deployments", label: "Website deployments", icon: Icon.globe, group: "Launch" },
  { id: "executions", label: "Executions", icon: Icon.activity, group: "Monitor" },
  { id: "usage", label: "Usage", icon: Icon.chart, group: "Monitor" },
  { id: "settings", label: "Workspace settings", icon: Icon.settings, group: "Workspace" },
];
const SCREENS: Record<Section, ComponentType> = {
  overview: OverviewScreen, agents: AgentsScreen, providers: ProvidersScreen, knowledge: KnowledgeScreen,
  deployments: DeploymentsScreen, executions: ExecutionsScreen, usage: UsageScreen, settings: SettingsScreen,
};

function usePath(): [string, (to: string, replace?: boolean) => void] {
  const [path, setPath] = useState(window.location.pathname + window.location.search);
  useEffect(() => {
    const on = () => setPath(window.location.pathname + window.location.search);
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
  const go = useCallback((to: string, replace = false) => {
    if (replace) window.history.replaceState(null, "", to);
    else window.history.pushState(null, "", to);
    setPath(to);
    window.scrollTo(0, 0);
  }, []);
  return [path, go];
}

// ---- contexts --------------------------------------------------------------------------------------
interface AppCtx {
  go: (to: string, replace?: boolean) => void;
  session: Session;
  displayName: string;
  orgs: Organization[];
  org: Organization;
  setOrgId: (id: string) => void;
  reloadOrgs: () => Promise<Organization[]>;
  /** Members are read-only. */
  canEdit: boolean;
  signOut: () => void;
}
const Ctx = createContext<AppCtx | null>(null);
export const useApp = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp outside the dashboard");
  return c;
};
const NavCtx = createContext<(to: string, replace?: boolean) => void>(() => {});
/** Navigation that also works on auth and welcome screens (no workspace yet). */
export const useGo = () => useContext(NavCtx);

/** Dev only: open /welcome?preview to review the tour with existing workspaces. */
const PREVIEW_TOUR = import.meta.env.DEV && new URLSearchParams(window.location.search).has("preview");

const WORKSPACE_KEY = "ami.workspace";
const readWorkspace = () => { try { return localStorage.getItem(WORKSPACE_KEY); } catch { return null; } };
const writeWorkspace = (id: string) => { try { localStorage.setItem(WORKSPACE_KEY, id); } catch { /* private mode */ } };

// ---- root --------------------------------------------------------------------------------------------
export function WebApp() {
  const [path, go] = usePath();
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    if (!supabase) return setSession(null);
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === "PASSWORD_RECOVERY") go("/reset-password", true);
    });
    return () => data.subscription.unsubscribe();
  }, [go]);

  const route = path.split("?")[0].replace(/\/+$/, "") || "/";
  const authModes: Record<string, AuthMode> = {
    "/sign-in": "sign-in", "/sign-up": "sign-up", "/verify-email": "verify-email", "/forgot-password": "forgot-password", "/reset-password": "reset-password",
  };

  let content: ReactNode;
  if (session === undefined) content = <Splash />;
  else if (!supabase) content = <ErrorNotice title="Supabase isn't set up">Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env, then restart npm run dev.</ErrorNotice>;
  else if (authModes[route] && (route === "/reset-password" || !session)) content = <AuthScreen mode={authModes[route]} />;
  else if (!session) {
    if (route !== "/sign-in") queueMicrotask(() => go("/sign-in", true));
    content = <AuthScreen mode="sign-in" />;
  } else content = <SignedIn key={session.user.id} session={session} route={route} go={go} />;

  return <NavCtx.Provider value={go}>{content}</NavCtx.Provider>;
}

function SignedIn({ session, route, go }: { session: Session; route: string; go: (to: string, replace?: boolean) => void }) {
  const [orgs, setOrgs] = useState<Organization[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [orgId, setOrgIdState] = useState<string | null>(readWorkspace());

  const reloadOrgs = useCallback(async () => {
    try {
      const list = await listOrganizations();
      setOrgs(list);
      setError(null);
      return list;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Workspaces could not be loaded.");
      return [];
    }
  }, []);
  useEffect(() => { void reloadOrgs(); }, [reloadOrgs]);

  const setOrgId = useCallback((id: string) => { writeWorkspace(id); setOrgIdState(id); }, []);
  const displayName = (session.user.user_metadata?.name as string | undefined) || session.user.email?.split("@")[0] || "there";

  if (error) return <div className="p-8"><ErrorNotice title="Workspaces could not be loaded." onRetry={() => void reloadOrgs()}>{error}</ErrorNotice></div>;
  if (!orgs) return <Splash label="Opening your workspace…" />;

  // First run: welcome tour → name the workspace.
  if (route === "/welcome" || (orgs.length === 0 && !route.startsWith("/dashboard/new"))) {
    if (orgs.length && route === "/welcome" && !PREVIEW_TOUR) queueMicrotask(() => go("/dashboard", true));
    return <WelcomeTour name={displayName} onCreated={async (org) => { await reloadOrgs(); setOrgId(org.id); go("/dashboard", true); }} />;
  }
  if (route === "/" || !route.startsWith("/dashboard")) queueMicrotask(() => go("/dashboard", true));

  const org = orgs.find((o) => o.id === orgId) ?? orgs[0];
  const creating = route === "/dashboard/new";
  const section = creating ? "overview" : ((route.split("/")[2] ?? "overview") as Section);
  const Screen = SCREENS[section] ?? OverviewScreen;
  return (
    <Dashboard ctx={{ go, session, displayName, orgs, org, setOrgId, reloadOrgs, canEdit: org.role !== "member", signOut: () => void supabase?.auth.signOut() }} section={SCREENS[section] ? section : "overview"}>
      <Screen key={`${org.id}:${section}`} />
      <NewWorkspaceDialog
        open={creating}
        onClose={() => go("/dashboard")}
        onCreated={async (o) => { await reloadOrgs(); setOrgId(o.id); go("/dashboard"); }}
      />
    </Dashboard>
  );
}

function Dashboard({ ctx, section, children }: { ctx: AppCtx; section: Section; children: ReactNode }) {
  const nav: NavItem[] = useMemo(() => SECTIONS.map((s) => ({ id: s.id, label: s.label, icon: s.icon, group: s.group })), []);
  return (
    <Ctx.Provider value={ctx}>
      <AppShell
        nav={nav}
        active={section}
        contentKey={`${ctx.org.id}:${section}`}
        onNavigate={(id) => ctx.go(id === "overview" ? "/dashboard" : `/dashboard/${id}`)}
        header={<WorkspaceSwitcher />}
        footer={<UserMenu />}
      >
        {children}
      </AppShell>
    </Ctx.Provider>
  );
}

/** Close a popover on outside click or Escape. */
function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return { open, setOpen, ref };
}

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("") || "A";
const ROLE_LABEL: Record<string, string> = { owner: "Owner", admin: "Admin", member: "Member" };

function WorkspaceSwitcher() {
  const { orgs, org, setOrgId, go } = useApp();
  const { open, setOpen, ref } = usePopover();
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-tile border border-border bg-surface p-1.5 pr-2 text-left shadow-card transition-colors hover:border-border-strong",
          open && "border-border-strong",
        )}
      >
        <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-md bg-accent-wash text-caption font-semibold text-accent-text">
          {initials(org.name)}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-label font-medium text-text">{org.name}</span>
          <span className="truncate text-caption text-text-3">{ROLE_LABEL[org.role] ?? org.role}</span>
        </span>
        <Icon.switchAgent {...ICON_PROPS} size={15} className="text-text-3" />
      </button>
      {open && (
        <div role="menu" className="ami-expand absolute top-full right-0 left-0 z-raised mt-1.5 overflow-hidden rounded-panel border border-border bg-surface p-1 shadow-overlay">
          <p className="px-2 pt-1.5 pb-1 text-caption text-text-3">Workspaces</p>
          {orgs.map((o) => (
            <button
              key={o.id}
              role="menuitemradio"
              aria-checked={o.id === org.id}
              type="button"
              onClick={() => {
                setOrgId(o.id);
                setOpen(false);
              }}
              className="flex w-full items-center gap-2.5 rounded-tile px-2 py-1.5 text-left text-label text-text hover:bg-surface-2"
            >
              <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-md bg-surface-2 text-caption font-semibold text-text-2">
                {initials(o.name)}
              </span>
              <span className="min-w-0 flex-1 truncate">{o.name}</span>
              {o.id === org.id && <Icon.check {...ICON_PROPS} size={15} className="text-accent-text" />}
            </button>
          ))}
          <div className="my-1 border-t border-border" />
          <button
            role="menuitem"
            type="button"
            onClick={() => {
              setOpen(false);
              go("/dashboard/new");
            }}
            className="flex w-full items-center gap-2.5 rounded-tile px-2 py-1.5 text-left text-label text-text-2 hover:bg-surface-2 hover:text-text"
          >
            <span aria-hidden="true" className="grid size-6 place-items-center rounded-md border border-dashed border-border-strong">
              <Icon.add {...ICON_PROPS} size={13} />
            </span>
            New workspace
          </button>
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const { session, displayName, signOut } = useApp();
  const { theme, setTheme } = useTheme();
  const { open, setOpen, ref } = usePopover();
  const themes = [
    { id: "light" as const, label: "Light", icon: Icon.sun },
    { id: "dark" as const, label: "Dark", icon: Icon.theme },
    { id: "system" as const, label: "Auto", icon: Icon.permissionScreen },
  ];
  return (
    <div ref={ref} className="relative">
      {open && (
        <div role="menu" className="ami-expand absolute right-0 bottom-full left-0 z-raised mb-1.5 overflow-hidden rounded-panel border border-border bg-surface p-1 shadow-overlay">
          <div className="px-2 pt-1.5 pb-2">
            <p className="truncate text-label font-medium text-text">{displayName}</p>
            <p className="truncate text-caption text-text-3">{session.user.email}</p>
          </div>
          <p className="px-2 pt-1 pb-1.5 text-caption text-text-3">Theme</p>
          <div className="mx-1 mb-1 grid grid-cols-3 gap-1 rounded-tile bg-surface-2 p-1">
            {themes.map((t) => (
              <button
                key={t.id}
                type="button"
                role="menuitemradio"
                aria-checked={theme === t.id}
                onClick={() => setTheme(t.id)}
                className={cn(
                  "flex h-7 items-center justify-center gap-1 rounded-md text-caption transition-colors",
                  theme === t.id ? "bg-surface font-medium text-text shadow-card" : "text-text-2 hover:text-text",
                )}
              >
                <t.icon {...ICON_PROPS} size={13} />
                {t.label}
              </button>
            ))}
          </div>
          <div className="my-1 border-t border-border" />
          <button
            type="button"
            role="menuitem"
            onClick={signOut}
            className="flex w-full items-center gap-2.5 rounded-tile px-2 py-1.5 text-left text-label text-text-2 hover:bg-surface-2 hover:text-text"
          >
            <Icon.logout {...ICON_PROPS} size={16} />
            Sign out
          </button>
        </div>
      )}
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-2.5 rounded-tile p-1.5 text-left transition-colors hover:bg-surface"
      >
        <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-inverse text-caption font-semibold text-inverse-text">
          {initials(displayName)}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-label font-medium text-text">{displayName}</span>
          <span className="truncate text-caption text-text-3">{session.user.email}</span>
        </span>
        <Icon.dots {...ICON_PROPS} size={16} className="text-text-3" />
      </button>
    </div>
  );
}
