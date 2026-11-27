// Provider keys and site secrets live in Supabase Vault. The vault_* RPCs (migration 0007) are
// executable by the service role only, so only Edge Functions can store or read secrets.
import { admin, HttpError } from "./http.ts";

export async function storeSecret(name: string, secret: string): Promise<string> {
  const { data, error } = await admin().rpc("vault_store_secret", { secret_name: name, secret_value: secret });
  if (error) throw new HttpError(500, "Could not store the key securely");
  return data as string;
}

export async function updateSecret(id: string, secret: string): Promise<void> {
  const { error } = await admin().rpc("vault_update_secret", { secret_id: id, secret_value: secret });
  if (error) throw new HttpError(500, "Could not update the key");
}

export async function readSecret(id: string): Promise<string> {
  const { data, error } = await admin().rpc("vault_read_secret", { secret_id: id });
  if (error || !data) throw new HttpError(500, "Could not read the stored key");
  return data as string;
}

export async function deleteSecret(id: string): Promise<void> {
  await admin().rpc("vault_delete_secret", { secret_id: id });
}
