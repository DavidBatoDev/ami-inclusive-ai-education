-- Ami website assistant: deployments, visitor sessions, executions and the app map.
-- Business side: members read, admins manage deployments (RLS below).
-- Visitor side: the public widget never talks to these tables directly; the `widget` Edge Function
-- uses the service role and enforces the public-plane rules in code (origin allowlist, session
-- token hash, visitor-scoped executions), since visitors have no Supabase session.

create table public.deployments (
  id                   text primary key default private.new_id('dep'),
  org_id               text not null references public.organizations(id) on delete cascade,
  agent_id             text not null,
  public_id            text not null unique default encode(extensions.gen_random_bytes(18), 'hex'),
  name                 text not null check (length(btrim(name)) between 1 and 100),
  allowed_origins      jsonb not null check (jsonb_typeof(allowed_origins) = 'array'
                                             and jsonb_array_length(allowed_origins) between 1 and 10),
  require_signed_users boolean not null default false,
  daily_user_run_limit int not null default 50 check (daily_user_run_limit between 1 and 10000),
  learn_app_map        boolean not null default true,
  created_by           uuid default auth.uid(),
  created_at           timestamptz not null default now(),
  revoked_at           timestamptz,
  unique (org_id, id),
  foreign key (org_id, agent_id) references public.agents(org_id, id)
);
create index deployments_org_idx on public.deployments (org_id);

-- Site secret for signed visitors (HMAC of user id). Value lives in Vault; managed by Edge Functions only.
create table public.deployment_secrets (
  deployment_id text primary key references public.deployments(id) on delete cascade,
  org_id        text not null,
  secret_id     uuid not null,
  rotated_at    timestamptz not null default now()
);

create table public.visitor_sessions (
  id            text primary key default private.new_id('vs'),
  org_id        text not null,
  deployment_id text not null references public.deployments(id) on delete cascade,
  token_hash    text not null unique,
  origin        text not null,
  mode          text not null check (mode in ('guide','act')),
  consent       boolean not null default false,
  identity      text not null default 'anonymous' check (identity in ('anonymous','signed')),
  visitor_key   text not null,
  ip_hash       text,
  created_at    timestamptz not null default now(),
  expires_at    timestamptz not null,
  revoked_at    timestamptz
);
create index visitor_sessions_visitor_idx on public.visitor_sessions (deployment_id, visitor_key);

create table public.visitor_daily_usage (
  deployment_id text not null references public.deployments(id) on delete cascade,
  visitor_key   text not null,
  day           date not null,
  org_id        text not null,
  runs          int not null default 0 check (runs >= 0),
  primary key (deployment_id, visitor_key, day)
);

create table public.executions (
  id              text primary key default private.new_id('exe'),
  org_id          text not null,
  deployment_id   text not null references public.deployments(id) on delete cascade,
  session_id      text not null references public.visitor_sessions(id) on delete cascade,
  idempotency_key text not null,
  message         text not null check (length(message) <= 8000),
  status          text not null default 'queued' check (status in (
                    'queued','planning','waiting_approval','awaiting_surface','verifying','waiting_user',
                    'succeeded','failed','cancelled','needs_assistance','declined','handed_back')),
  summary         text check (length(summary) <= 16000),
  observation     jsonb,
  citations       jsonb not null default '[]',
  model_calls     int not null default 0,
  input_tokens    int not null default 0,
  policy_digest   text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (session_id, idempotency_key)
);
create index executions_org_idx on public.executions (org_id, created_at desc);
create trigger executions_touch before update on public.executions for each row execute function private.touch_updated_at();

create table public.execution_steps (
  id                 text primary key default private.new_id('stp'),
  org_id             text not null,
  execution_id       text not null references public.executions(id) on delete cascade,
  name               text not null,
  kind               text not null check (kind in ('read','action','point','handoff')),
  input              jsonb not null default '{}',
  guard_label        text,
  verification       jsonb,
  risk_class         text not null default 'safe' check (risk_class in ('safe','consequential','critical')),
  model_intent       text,
  action_digest      text,
  status             text not null default 'pending' check (status in ('pending','claimed','completed','failed','uncertain','cancelled')),
  result_key         text,
  result_digest      text,
  before_observation jsonb,
  verified           boolean not null default false,
  created_at         timestamptz not null default now(),
  claimed_at         timestamptz
);
create index execution_steps_execution_idx on public.execution_steps (execution_id, created_at);

create table public.execution_approvals (
  id            text primary key default private.new_id('apr'),
  org_id        text not null,
  execution_id  text not null references public.executions(id) on delete cascade,
  step_id       text not null unique references public.execution_steps(id) on delete cascade,
  action_digest text not null,
  description   text not null check (length(description) <= 1000),
  status        text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
  decided_by    text check (decided_by in ('visitor','policy')),
  expires_at    timestamptz not null default now() + interval '5 minutes',
  decided_at    timestamptz,
  created_at    timestamptz not null default now()
);
create index execution_approvals_execution_idx on public.execution_approvals (execution_id);

create table public.execution_events (
  id           text primary key default private.new_id('evt'),
  org_id       text not null,
  execution_id text not null references public.executions(id) on delete cascade,
  type         text not null,
  message      text not null check (length(message) <= 2000),
  created_at   timestamptz not null default now()
);
create index execution_events_execution_idx on public.execution_events (execution_id, created_at);

create table public.app_screens (
  id            text primary key default private.new_id('scr'),
  org_id        text not null,
  deployment_id text not null references public.deployments(id) on delete cascade,
  route_pattern text not null check (length(route_pattern) <= 300),
  title         text,
  visit_count   int not null default 1,
  first_seen    timestamptz not null default now(),
  last_seen     timestamptz not null default now(),
  unique (deployment_id, route_pattern)
);

create table public.app_controls (
  id                 text primary key default private.new_id('ctl'),
  org_id             text not null,
  screen_id          text not null references public.app_screens(id) on delete cascade,
  role               text not null,
  label              text not null check (length(label) <= 80),
  selector_hint      text,
  risk_class         text not null default 'safe' check (risk_class in ('safe','consequential','critical')),
  leads_to_screen_id text references public.app_screens(id) on delete set null,
  seen_count         int not null default 1,
  last_seen          timestamptz not null default now(),
  unique (screen_id, role, label)
);
create index app_controls_leads_to_idx on public.app_controls (leads_to_screen_id);

-- Business-side access. Visitor traffic only goes through the widget Edge Function (service role).
alter table public.deployments enable row level security;
alter table public.deployment_secrets enable row level security;
alter table public.visitor_sessions enable row level security;
alter table public.visitor_daily_usage enable row level security;
alter table public.executions enable row level security;
alter table public.execution_steps enable row level security;
alter table public.execution_approvals enable row level security;
alter table public.execution_events enable row level security;
alter table public.app_screens enable row level security;
alter table public.app_controls enable row level security;

create policy "members read" on public.deployments for select to authenticated using (private.is_member(org_id));
create policy "admins insert" on public.deployments for insert to authenticated with check (private.is_admin(org_id));
create policy "admins update" on public.deployments for update to authenticated using (private.is_admin(org_id)) with check (private.is_admin(org_id));
-- Only these settings are editable from the dashboard (revoke via revoked_at; origins fixed at creation).
revoke update on public.deployments from authenticated;
grant update (require_signed_users, daily_user_run_limit, learn_app_map, revoked_at) on public.deployments to authenticated;

do $$
declare t text;
begin
  foreach t in array array['executions','execution_steps','execution_approvals','execution_events','app_screens','app_controls'] loop
    execute format('create policy "members read" on public.%I for select to authenticated using (private.is_member(org_id))', t);
  end loop;
end $$;
create policy "admins forget screens" on public.app_screens for delete to authenticated using (private.is_admin(org_id));
-- deployment_secrets, visitor_sessions, visitor_daily_usage: no client policies (Edge Functions only).

-- Revoking a deployment ends its sessions and cancels live executions.
create or replace function private.on_deployment_revoked() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.revoked_at is not null and old.revoked_at is null then
    update public.visitor_sessions set revoked_at = now() where deployment_id = new.id and revoked_at is null;
    update public.executions set status = 'cancelled'
      where deployment_id = new.id and status not in ('succeeded','failed','cancelled','needs_assistance','declined','handed_back');
  end if;
  return new;
end $$;
create trigger deployments_revoked after update of revoked_at on public.deployments
  for each row execute function private.on_deployment_revoked();
