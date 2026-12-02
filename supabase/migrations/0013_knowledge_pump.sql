-- One embedding pump per workspace. Embedding runs as a chain of short Edge Function requests;
-- concurrent chains share workers and a worker over its CPU limit takes every chain on it down.
-- So each workspace has at most one chain (the pump), which holds a short lease it renews every step.
-- A pump whose worker was stopped loses its lease after 30 s and the next ingest call starts a new one.
create table if not exists private.knowledge_pumps (
  org_id text primary key references public.organizations(id) on delete cascade,
  token text not null,
  lease_until timestamptz not null
);

/** Take or renew the lease: the holder renews with its token; anyone takes an expired lease. */
create or replace function public.knowledge_pump_lease(org text, token text)
returns boolean language sql security definer set search_path = '' as $$
  insert into private.knowledge_pumps as p (org_id, token, lease_until)
  values (org, token, now() + interval '30 seconds')
  on conflict (org_id) do update set token = excluded.token, lease_until = excluded.lease_until
    where p.token = excluded.token or p.lease_until < now()
  returning true
$$;

/** Give the lease up early when the pump has nothing left to embed. */
create or replace function public.knowledge_pump_release(org text, token text)
returns void language sql security definer set search_path = '' as $$
  update private.knowledge_pumps set lease_until = now() where org_id = org and token = knowledge_pump_release.token
$$;

revoke all on function public.knowledge_pump_lease(text, text) from public, anon, authenticated;
revoke all on function public.knowledge_pump_release(text, text) from public, anon, authenticated;
grant execute on function public.knowledge_pump_lease(text, text) to service_role;
grant execute on function public.knowledge_pump_release(text, text) to service_role;
