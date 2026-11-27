-- Vault access for Edge Functions only (service_role). Browsers can neither call these nor read Vault.
-- Vault encrypts the keys at rest.
create or replace function public.vault_store_secret(secret_name text, secret_value text) returns uuid
language sql security definer set search_path = '' as $$
  select vault.create_secret(secret_value, secret_name)
$$;

create or replace function public.vault_update_secret(secret_id uuid, secret_value text) returns void
language sql security definer set search_path = '' as $$
  select vault.update_secret(secret_id, secret_value)
$$;

create or replace function public.vault_read_secret(secret_id uuid) returns text
language sql security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where id = secret_id
$$;

create or replace function public.vault_delete_secret(secret_id uuid) returns void
language sql security definer set search_path = '' as $$
  delete from vault.secrets where id = secret_id
$$;

revoke execute on function public.vault_store_secret(text, text), public.vault_update_secret(uuid, text),
  public.vault_read_secret(uuid), public.vault_delete_secret(uuid) from public, anon, authenticated;
grant execute on function public.vault_store_secret(text, text), public.vault_update_secret(uuid, text),
  public.vault_read_secret(uuid), public.vault_delete_secret(uuid) to service_role;
