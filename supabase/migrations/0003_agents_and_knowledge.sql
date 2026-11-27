-- First agents and knowledge schema (superseded by 0005).
-- Replaces the legacy HTML-editor schema (archived in archive/legacy-editor/).
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.seed_starter_file();
drop table if exists public.files;
drop function if exists public.touch_updated_at();

create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

create table public.knowledge_bases (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name       text not null check (length(btrim(name)) between 1 and 120),
  created_at timestamptz not null default now()
);
create index knowledge_bases_user_idx on public.knowledge_bases (user_id);

-- File bytes live in Storage bucket "documents" at <user_id>/<kb_id>/<file_name>.
create table public.documents (
  id                bigint generated always as identity primary key,
  user_id           uuid not null default auth.uid() references auth.users(id) on delete cascade,
  knowledge_base_id bigint not null references public.knowledge_bases(id) on delete cascade,
  file_name         text not null,
  kind              text not null check (kind in ('markdown','text','pdf','docx','pptx')),
  storage_path      text not null,
  size_bytes        bigint not null default 0,
  page_count        int,
  passage_count     int not null default 0,
  status            text not null default 'ready' check (status in ('queued','processing','ready','failed')),
  error             text,
  created_at        timestamptz not null default now(),
  unique (knowledge_base_id, file_name)
);
create index documents_user_idx on public.documents (user_id);

create table public.agents (
  id                 bigint generated always as identity primary key,
  user_id            uuid not null default auth.uid() references auth.users(id) on delete cascade,
  template_id        text check (template_id in ('officeHelper','teacher','studyBuddy')),
  name               text not null check (length(btrim(name)) between 1 and 120),
  description        text not null default '',
  instructions       text not null default '',
  base_rules         text not null default 'include' check (base_rules in ('include','replace')),
  knowledge_base_ids bigint[] not null default '{}' check (cardinality(knowledge_base_ids) <= 5),
  answer_length      text not null default 'normal' check (answer_length in ('short','normal')),
  voice_id           text,
  speech_rate        real not null default 1.0 check (speech_rate between 0.5 and 2.0),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index agents_user_idx on public.agents (user_id);
create trigger agents_touch before update on public.agents for each row execute function public.touch_updated_at();

create table public.user_settings (
  user_id         uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  active_agent_id bigint references public.agents(id) on delete set null
);
create index user_settings_active_agent_idx on public.user_settings (active_agent_id);

alter table public.knowledge_bases enable row level security;
alter table public.documents       enable row level security;
alter table public.agents          enable row level security;
alter table public.user_settings   enable row level security;

create policy "own rows" on public.knowledge_bases for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows" on public.documents       for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows" on public.agents          for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows" on public.user_settings   for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "kb is mine" on public.documents as restrictive for insert to authenticated
  with check (exists (select 1 from public.knowledge_bases k where k.id = knowledge_base_id and k.user_id = (select auth.uid())));

insert into storage.buckets (id, name, public, file_size_limit)
values ('documents', 'documents', false, 52428800)
on conflict (id) do nothing;

create policy "documents: own folder read"   on storage.objects for select to authenticated using (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "documents: own folder insert" on storage.objects for insert to authenticated with check (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "documents: own folder delete" on storage.objects for delete to authenticated using (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
