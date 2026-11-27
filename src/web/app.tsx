// Ami web app: routes, session, workspace context and the dashboard shell. Screens live in src/web/screens/*.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { AppShell, ErrorNotice, type NavItem } from "../components/ui";
import { supabase } from "../lib/supabase";
import { listOrganizations, type Organization } from "./api";
import { AuthScreen, type AuthMode } from "./screens/auth";
import { WelcomeTour } from "./screens/welcome";
import { WorkspaceSetup } from "./screens/workspace";
import { OverviewScreen } from "./screens/overview";
import { AgentsScreen } from "./screens/agents";
import { ProvidersScreen } from "./screens/providers";
import { KnowledgeScreen } from "./screens/knowledge";
import { DeploymentsScreen } from "./screens/deployments";
import { ExecutionsScreen } from "./screens/executions";
import { UsageScreen } from "./screens/usage";
import { SettingsScreen } from "./screens/settings";
import { Loading } from "./ui";

// ---- router: path-based, pushState ---------------------------------------------------------------
export type Section = "overview" | "agents" | "providers" | "knowledge" | "deployments" | "executions" | "usage" | "settings";
export const SECTIONS: { id: Section; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "agents", label: "Agents" },
  { id: "providers", label: "Model providers" },
  { id: "knowledge", label: "Knowledge" },
  { id: "deployments", label: "Website deployments" },
  { id: "executions", label: "Executions" },
  { id: "usage", label: "Usage" },
  { id: "settings", label: "Workspace settings" },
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
  if (session === undefined) content = <Loading />;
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
  if (!orgs) return <Loading />;

  // First run: welcome tour → name the workspace.
  if (route === "/welcome" || (orgs.length === 0 && !route.startsWith("/dashboard/new"))) {
    if (orgs.length && route === "/welcome") queueMicrotask(() => go("/dashboard", true));
    return <WelcomeTour name={displayName} onCreated={async (org) => { await reloadOrgs(); setOrgId(org.id); go("/dashboard", true); }} />;
  }
  if (route === "/" || !route.startsWith("/dashboard")) queueMicrotask(() => go("/dashboard", true));

  const org = orgs.find((o) => o.id === orgId) ?? orgs[0];
  if (route === "/dashboard/new") {
    return (
      <Dashboard ctx={{ go, session, displayName, orgs, org, setOrgId, reloadOrgs, canEdit: org.role !== "member", signOut: () => void supabase?.auth.signOut() }} section="overview">
        <WorkspaceSetup onCreated={async (o) => { await reloadOrgs(); setOrgId(o.id); go("/dashboard"); }} onBack={() => go("/dashboard")} />
      </Dashboard>
    );
  }
  const section = (route.split("/")[2] ?? "overview") as Section;
  const Screen = SCREENS[section] ?? OverviewScreen;
  return (
    <Dashboard ctx={{ go, session, displayName, orgs, org, setOrgId, reloadOrgs, canEdit: org.role !== "member", signOut: () => void supabase?.auth.signOut() }} section={SCREENS[section] ? section : "overview"}>
      <Screen key={`${org.id}:${section}`} />
    </Dashboard>
  );
}

function Dashboard({ ctx, section, children }: { ctx: AppCtx; section: Section; children: ReactNode }) {
  const nav: NavItem[] = useMemo(() => SECTIONS.map((s) => ({ id: s.id, label: s.label })), []);
  return (
    <Ctx.Provider value={ctx}>
      <AppShell nav={nav} active={section} onNavigate={(id) => ctx.go(id === "overview" ? "/dashboard" : `/dashboard/${id}`)} footer={<SidebarFooter />}>
        {children}
      </AppShell>
    </Ctx.Provider>
  );
}

function SidebarFooter() {
  const { orgs, org, setOrgId, go, session, displayName, signOut } = useApp();
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-label text-text-2">
        Workspace
        <select
          className="h-11 rounded-input border-[1.5px] border-border-strong bg-surface px-2 text-body text-text"
          value={org.id}
          onChange={(e) => setOrgId(e.target.value)}
        >
          {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
      </label>
      <button type="button" className="self-start text-label underline underline-offset-4" onClick={() => go("/dashboard/new")}>New workspace</button>
      <div className="flex flex-col gap-0.5 border-t border-border pt-3">
        <span className="truncate text-label font-semibold" title={session.user.email}>{displayName}</span>
        <span className="text-caption text-text-2">{org.role} access</span>
        <button type="button" className="mt-1 self-start text-label underline underline-offset-4" onClick={signOut}>Sign out</button>
      </div>
    </div>
  );
}
