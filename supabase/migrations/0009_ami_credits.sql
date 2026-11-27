-- Ami credits: platform-funded model connections. Calls on a 'platform' connection use Ami's own
-- provider key and are metered against usage_budgets (micro-USD). Credits are granted by an operator
-- (service_role only); the model gateway reserves the worst case before a call and settles after.

create table public.credit_grants (
  id               text primary key default private.new_id('grant'),
  org_id           text not null references public.organizations(id) on delete cascade,
  amount_micro_usd bigint not null check (amount_micro_usd > 0),
  reason           text not null default '' check (length(reason) <= 500),
  created_at       timestamptz not null default now()
);
create index credit_grants_org_idx on public.credit_grants (org_id, created_at desc);
alter table public.credit_grants enable row level security;
create policy "members read" on public.credit_grants for select to authenticated using (private.is_member(org_id));
revoke insert, update, delete on public.credit_grants from anon, authenticated;

create or replace function public.grant_ami_credits(org text, amount_micro_usd bigint, reason text)
returns public.credit_grants
language plpgsql security definer set search_path = '' as $$
declare g public.credit_grants;
begin
  if amount_micro_usd is null or amount_micro_usd <= 0 then raise exception 'amount must be positive'; end if;
  insert into public.credit_grants (org_id, amount_micro_usd, reason)
    values (org, amount_micro_usd, coalesce(reason, '')) returning * into g;
  insert into public.usage_budgets (org_id, granted_micro_usd) values (org, amount_micro_usd)
    on conflict (org_id) do update
      set granted_micro_usd = public.usage_budgets.granted_micro_usd + excluded.granted_micro_usd;
  return g;
end $$;

-- Reserve `amount` if the balance covers it. Returns false when it does not.
create or replace function public.reserve_credits(org text, amount bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if amount is null or amount < 0 then raise exception 'amount must be non-negative'; end if;
  update public.usage_budgets
     set reserved_micro_usd = reserved_micro_usd + amount
   where org_id = org
     and granted_micro_usd - spent_micro_usd - reserved_micro_usd >= amount;
  get diagnostics n = row_count;
  return n > 0;
end $$;

-- Release a reservation and charge the actual cost (capped so spent + reserved <= granted).
-- Release on failure = settle with actual 0.
create or replace function public.settle_credits(org text, reserved bigint, actual bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.usage_budgets b
     set reserved_micro_usd = greatest(b.reserved_micro_usd - reserved, 0),
         spent_micro_usd = b.spent_micro_usd + greatest(least(
           greatest(actual, 0),
           b.granted_micro_usd - b.spent_micro_usd - greatest(b.reserved_micro_usd - reserved, 0)
         ), 0)
   where b.org_id = org;
end $$;

revoke execute on function public.grant_ami_credits(text, bigint, text), public.reserve_credits(text, bigint),
  public.settle_credits(text, bigint, bigint) from public, anon, authenticated;
grant execute on function public.grant_ami_credits(text, bigint, text), public.reserve_credits(text, bigint),
  public.settle_credits(text, bigint, bigint) to service_role;
