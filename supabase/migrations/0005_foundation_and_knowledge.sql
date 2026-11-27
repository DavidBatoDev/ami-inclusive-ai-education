-- Ami data model: workspaces, providers, agents, usage and knowledge.
-- Tenancy: every business row has org_id; row-level security checks membership through auth.uid()
-- Provider keys and site secrets live in Supabase Vault and are only read by Edge Functions.

-- Retire the desktop-derived schema.
drop table if exists public.documents cascade;
drop table if exists public.user_settings cascade;
drop table if exists public.agents cascade;
drop table if exists public.knowledge_bases cascade;
drop policy if exists "documents: own folder read" on storage.objects;
drop policy if exists "documents: own folder insert" on storage.objects;
drop policy if exists "documents: own folder delete" on storage.objects;

create extension if not exists vector with schema extensions;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

-- Prefixed ids (org_…, agt_…).
create or replace function private.new_id(prefix text) returns text
language sql volatile set search_path = '' as $$
  select prefix || '_' || replace(gen_random_uuid()::text, '-', '')
$$;

create or replace function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

-- ---------------------------------------------------------------------------------------------
-- Organizations and membership
-- ---------------------------------------------------------------------------------------------
create table public.organizations (
  id         text primary key default private.new_id('org'),
  name       text not null check (length(btrim(name)) between 1 and 120),
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 2 and 63),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

create table public.organization_members (
  org_id     text not null references public.organizations(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  role       text not null check (role in ('owner','admin','member')),
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index organization_members_user_idx on public.organization_members (user_id);

create or replace function private.is_member(org text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organization_members m where m.org_id = org and m.user_id = (select auth.uid()))
$$;
create or replace function private.is_admin(org text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organization_members m
                 where m.org_id = org and m.user_id = (select auth.uid()) and m.role in ('owner','admin'))
$$;
create or replace function private.is_owner(org text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organization_members m
                 where m.org_id = org and m.user_id = (select auth.uid()) and m.role = 'owner')
$$;
grant execute on function private.is_member(text), private.is_admin(text), private.is_owner(text) to authenticated;

alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
create policy "members read" on public.organizations for select to authenticated using (private.is_member(id));
create policy "owner renames" on public.organizations for update to authenticated using (private.is_owner(id)) with check (private.is_owner(id));
create policy "own memberships" on public.organization_members for select to authenticated using (user_id = (select auth.uid()));
-- Only `name` may change.
revoke update on public.organizations from authenticated;
grant update (name) on public.organizations to authenticated;

-- Creating a workspace makes the caller its owner, atomically.
create or replace function public.create_organization(org_name text, org_slug text) returns public.organizations
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); org public.organizations;
begin
  if uid is null then raise exception 'sign in required' using errcode = '42501'; end if;
  insert into public.organizations (name, slug, created_by) values (btrim(org_name), lower(btrim(org_slug)), uid) returning * into org;
  insert into public.organization_members (org_id, user_id, role) values (org.id, uid, 'owner');
  insert into public.usage_budgets (org_id) values (org.id);
  return org;
end $$;
revoke execute on function public.create_organization(text, text) from public, anon;
grant execute on function public.create_organization(text, text) to authenticated;

create table public.audit_records (
  id          text primary key default private.new_id('aud'),
  org_id      text not null references public.organizations(id) on delete cascade,
  actor_id    uuid,
  action      text not null,
  resource_id text,
  created_at  timestamptz not null default now()
);
create index audit_records_org_idx on public.audit_records (org_id, created_at desc);
alter table public.audit_records enable row level security;
create policy "members read" on public.audit_records for select to authenticated using (private.is_member(org_id));

-- ---------------------------------------------------------------------------------------------
-- Model providers (keys in Vault; written only by the providers Edge Function)
-- ---------------------------------------------------------------------------------------------
create table public.provider_connections (
  id                   text primary key default private.new_id('pc'),
  org_id               text not null references public.organizations(id) on delete cascade,
  provider             text not null check (provider in ('openai','anthropic')),
  funding_source       text not null default 'byok' check (funding_source in ('byok','platform')),
  label                text not null check (length(btrim(label)) between 1 and 100),
  credential_secret_id uuid,
  key_hint             text,
  discovered_models    jsonb not null default '[]',
  catalog_checked_at   timestamptz,
  created_at           timestamptz not null default now(),
  revoked_at           timestamptz,
  unique (org_id, id)
);
alter table public.provider_connections enable row level security;
create policy "members read" on public.provider_connections for select to authenticated using (private.is_member(org_id));
-- Browsers never see the Vault secret id (column grants; a column revoke can't override a table grant).
revoke all on public.provider_connections from anon, authenticated;
grant select (id, org_id, provider, funding_source, label, key_hint, discovered_models, catalog_checked_at, created_at, revoked_at)
  on public.provider_connections to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Agents
-- ---------------------------------------------------------------------------------------------
create table public.agents (
  id                  text primary key default private.new_id('agt'),
  org_id              text not null references public.organizations(id) on delete cascade,
  name                text not null check (length(btrim(name)) between 1 and 80),
  description         text not null default '' check (length(description) <= 1000),
  instructions        text not null default '' check (length(instructions) <= 16000),
  communication_style text not null default 'professional' check (length(btrim(communication_style)) between 1 and 100),
  execution_limits    jsonb not null default '{"max_model_calls":40,"max_input_tokens":500000,"max_steps":40}',
  permission_policy   jsonb not null default '{"require_approval_for_actions":true,"allowed_tools":["read_page","point_at"],"approval_mode":"every_action"}',
  model_routes        jsonb not null default '{}',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (org_id, id),
  check ((execution_limits->>'max_model_calls')::int between 1 and 100),
  check ((execution_limits->>'max_input_tokens')::int between 1000 and 2000000),
  check ((execution_limits->>'max_steps')::int between 1 and 60),
  check (permission_policy->>'approval_mode' in ('every_action','consequential_only'))
);
create index agents_org_idx on public.agents (org_id);
create trigger agents_touch before update on public.agents for each row execute function private.touch_updated_at();

-- A route may only use a live connection of the same workspace.
create or replace function private.check_agent_routes() returns trigger
language plpgsql set search_path = '' as $$
declare r record;
begin
  for r in select key, value from jsonb_each(coalesce(new.model_routes, '{}')) loop
    if r.key not in ('planning','response','retrieval','vision','workflow','recovery','verification') then
      raise exception 'unknown model route %', r.key using errcode = '23514';
    end if;
    if not exists (select 1 from public.provider_connections c
                   where c.id = r.value->>'connection_id' and c.org_id = new.org_id and c.revoked_at is null) then
      raise exception 'model route % uses a connection outside this workspace or revoked', r.key using errcode = '23514';
    end if;
  end loop;
  return new;
end $$;
create trigger agents_routes before insert or update on public.agents for each row execute function private.check_agent_routes();

alter table public.agents enable row level security;
create policy "members read" on public.agents for select to authenticated using (private.is_member(org_id));
create policy "admins insert" on public.agents for insert to authenticated with check (private.is_admin(org_id));
create policy "admins update" on public.agents for update to authenticated using (private.is_admin(org_id)) with check (private.is_admin(org_id));
create policy "admins delete" on public.agents for delete to authenticated using (private.is_admin(org_id));

-- ---------------------------------------------------------------------------------------------
-- Usage (recorded by Edge Functions; BYOK calls are recorded, never blocked)
-- ---------------------------------------------------------------------------------------------
create table public.usage_budgets (
  org_id                   text primary key references public.organizations(id) on delete cascade,
  granted_micro_usd        bigint not null default 0 check (granted_micro_usd >= 0),
  spent_micro_usd          bigint not null default 0 check (spent_micro_usd >= 0),
  reserved_micro_usd       bigint not null default 0 check (reserved_micro_usd >= 0),
  check (spent_micro_usd + reserved_micro_usd <= granted_micro_usd)
);
alter table public.usage_budgets enable row level security;
create policy "members read" on public.usage_budgets for select to authenticated using (private.is_member(org_id));

create table public.usage_records (
  id                 text primary key default private.new_id('usage'),
  org_id             text not null references public.organizations(id) on delete cascade,
  request_id         text not null,
  agent_id           text,
  execution_id       text,
  connection_id      text,
  provider           text not null,
  model              text not null,
  operation          text not null,
  funding_source     text not null default 'byok',
  status             text not null check (status in ('reserved','completed','failed')),
  input_tokens       bigint not null default 0,
  output_tokens      bigint not null default 0,
  cache_read_tokens  bigint not null default 0,
  cache_write_tokens bigint not null default 0,
  cost_micro_usd     bigint not null default 0 check (cost_micro_usd >= 0),
  cost_is_estimate   boolean not null default true,
  created_at         timestamptz not null default now(),
  unique (org_id, request_id)
);
create index usage_records_org_idx on public.usage_records (org_id, created_at desc);
alter table public.usage_records enable row level security;
create policy "members read" on public.usage_records for select to authenticated using (private.is_member(org_id));

-- ---------------------------------------------------------------------------------------------
-- Knowledge. Embeddings: gte-small, 384 dims.
-- ---------------------------------------------------------------------------------------------
create table public.knowledge_bases (
  id          text primary key default private.new_id('kb'),
  org_id      text not null references public.organizations(id) on delete cascade,
  name        text not null check (length(btrim(name)) between 1 and 120),
  description text not null default '' check (length(description) <= 1000),
  created_at  timestamptz not null default now(),
  unique (org_id, id)
);
create index knowledge_bases_org_idx on public.knowledge_bases (org_id);

create table public.knowledge_sources (
  id                   text primary key default private.new_id('ks'),
  org_id               text not null,
  base_id              text not null,
  title                text not null check (length(btrim(title)) between 1 and 300),
  kind                 text not null check (kind in ('file','text','url')),
  category             text check (category in ('domain','interface','procedural')),
  application          text check (length(application) <= 200),
  page_url             text check (length(page_url) <= 2000),
  active_version_id    text,
  published_version_id text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (org_id, id),
  foreign key (org_id, base_id) references public.knowledge_bases(org_id, id) on delete cascade,
  check (published_version_id is null or published_version_id = active_version_id)
);
create index knowledge_sources_base_idx on public.knowledge_sources (base_id);
create trigger knowledge_sources_touch before update on public.knowledge_sources for each row execute function private.touch_updated_at();

create table public.knowledge_versions (
  id           text primary key default private.new_id('kv'),
  org_id       text not null,
  source_id    text not null,
  number       int not null check (number > 0),
  status       text not null default 'queued' check (status in ('queued','running','succeeded','failed','cancelled')),
  storage_path text,
  filename     text,
  media_type   text,
  byte_size    bigint not null default 0 check (byte_size >= 0),
  source_url   text,
  max_pages    int check (max_pages between 1 and 30),
  chunk_count  int not null default 0 check (chunk_count >= 0),
  attempts     int not null default 0,
  error        text check (length(error) <= 1000),
  created_by   uuid default auth.uid(),
  created_at   timestamptz not null default now(),
  completed_at timestamptz,
  unique (org_id, id),
  unique (source_id, number),
  foreign key (org_id, source_id) references public.knowledge_sources(org_id, id) on delete cascade
);
create index knowledge_versions_source_idx on public.knowledge_versions (source_id);
alter table public.knowledge_sources
  add foreign key (org_id, active_version_id) references public.knowledge_versions(org_id, id) deferrable initially deferred,
  add foreign key (org_id, published_version_id) references public.knowledge_versions(org_id, id) deferrable initially deferred;

create table public.knowledge_chunks (
  id         text primary key default private.new_id('kch'),
  org_id     text not null,
  version_id text not null,
  ordinal    int not null,
  title      text,
  url        text,
  location   text,
  content    text not null,
  embedding  extensions.vector(384),
  fts        tsvector generated always as (to_tsvector('english', content)) stored,
  unique (version_id, ordinal),
  foreign key (org_id, version_id) references public.knowledge_versions(org_id, id) on delete cascade
);
create index knowledge_chunks_fts_idx on public.knowledge_chunks using gin (fts);
create index knowledge_chunks_embedding_idx on public.knowledge_chunks using hnsw (embedding extensions.vector_cosine_ops);
create index knowledge_chunks_version_idx on public.knowledge_chunks (version_id);

create table public.agent_knowledge_bindings (
  org_id   text not null,
  agent_id text not null,
  base_id  text not null,
  primary key (org_id, agent_id, base_id),
  foreign key (org_id, agent_id) references public.agents(org_id, id) on delete cascade,
  foreign key (org_id, base_id) references public.knowledge_bases(org_id, id) on delete cascade
);
create index agent_knowledge_bindings_base_idx on public.agent_knowledge_bindings (org_id, base_id);

alter table public.knowledge_bases enable row level security;
alter table public.knowledge_sources enable row level security;
alter table public.knowledge_versions enable row level security;
alter table public.knowledge_chunks enable row level security;
alter table public.agent_knowledge_bindings enable row level security;
do $$
declare t text;
begin
  foreach t in array array['knowledge_bases','knowledge_sources','knowledge_versions','agent_knowledge_bindings'] loop
    execute format('create policy "members read" on public.%I for select to authenticated using (private.is_member(org_id))', t);
    execute format('create policy "admins insert" on public.%I for insert to authenticated with check (private.is_admin(org_id))', t);
    execute format('create policy "admins update" on public.%I for update to authenticated using (private.is_admin(org_id)) with check (private.is_admin(org_id))', t);
    execute format('create policy "admins delete" on public.%I for delete to authenticated using (private.is_admin(org_id))', t);
  end loop;
end $$;
-- Chunks are written by the ingestion Edge Function only.
create policy "members read" on public.knowledge_chunks for select to authenticated using (private.is_member(org_id));

-- Publish/unpublish the active version.
create or replace function public.set_source_publication(source text, version text, published boolean)
returns public.knowledge_sources language plpgsql security invoker set search_path = '' as $$
declare s public.knowledge_sources;
begin
  select * into s from public.knowledge_sources where id = source for update;
  if not found then raise exception 'source not found' using errcode = 'P0002'; end if;
  if s.active_version_id is distinct from version then
    raise exception 'only the active version can be published' using errcode = '23514';
  end if;
  update public.knowledge_sources set published_version_id = case when published then version else null end
    where id = source returning * into s;
  return s;
end $$;

-- Hybrid retrieval: vector + full-text candidates, fused with RRF 1/(60+rank).
-- security invoker: the dashboard test runs under RLS; Edge Functions call it with the service role.
create or replace function public.match_knowledge(
  org text, agent text, query_embedding extensions.vector(384), query_text text,
  published_only boolean default false, filter_category text default null,
  filter_application text default null, filter_page_url text default null, match_count int default 6)
returns table (chunk_id text, version_id text, source_id text, title text, url text, location text,
               content text, category text, score double precision)
language sql stable security invoker set search_path = '' as $$
  with scoped as (
    select c.id, c.version_id, s.id as source_id, coalesce(c.title, s.title) as title, coalesce(c.url, s.page_url) as url,
           c.location, c.content, s.category, c.embedding, c.fts
    from public.knowledge_chunks c
    join public.knowledge_versions v on v.id = c.version_id
    join public.knowledge_sources s on s.id = v.source_id and s.active_version_id = v.id
    join public.agent_knowledge_bindings b on b.org_id = s.org_id and b.base_id = s.base_id and b.agent_id = agent
    where c.org_id = org
      and (not published_only or s.published_version_id = v.id)
      and (filter_category is null or s.category = filter_category)
      and (filter_application is null or s.application is null or s.application = filter_application)
      and (filter_page_url is null or s.page_url is null or s.page_url = split_part(filter_page_url, '#', 1))
  ),
  semantic as (
    select id, row_number() over (order by embedding operator(extensions.<=>) query_embedding) as rank
    from scoped where embedding is not null and (embedding operator(extensions.<=>) query_embedding) < 0.75
    order by embedding operator(extensions.<=>) query_embedding limit 64
  ),
  lexical as (
    select id, row_number() over (order by ts_rank_cd(fts, plainto_tsquery('english', query_text)) desc) as rank
    from scoped where fts @@ plainto_tsquery('english', query_text)
    order by ts_rank_cd(fts, plainto_tsquery('english', query_text)) desc limit 64
  ),
  fused as (
    select id, sum(1.0 / (60 + rank)) as score
    from (select * from semantic union all select * from lexical) r group by id
  )
  select s.id, s.version_id, s.source_id, s.title, s.url, s.location, s.content, s.category, f.score
  from fused f join scoped s on s.id = f.id
  order by f.score desc limit least(greatest(match_count, 1), 12)
$$;

-- Original files and crawl snapshots: knowledge/<org_id>/<source_id>/<version_id>/<file>
insert into storage.buckets (id, name, public, file_size_limit)
values ('knowledge', 'knowledge', false, 20971520) on conflict (id) do nothing;
create policy "knowledge: members read" on storage.objects for select to authenticated
  using (bucket_id = 'knowledge' and private.is_member((storage.foldername(name))[1]));
create policy "knowledge: admins upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'knowledge' and private.is_admin((storage.foldername(name))[1]));
create policy "knowledge: admins delete" on storage.objects for delete to authenticated
  using (bucket_id = 'knowledge' and private.is_admin((storage.foldername(name))[1]));
