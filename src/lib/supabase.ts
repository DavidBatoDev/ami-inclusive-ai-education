// Supabase client for the web build. URL and anon key come from .env (VITE_SUPABASE_*).
// The anon key is public by design: row-level security in supabase/migrations scopes every row to its user.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Null when the env vars are missing; the sign-in screen says so instead of crashing. */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null;

/** Storage bucket holding knowledge-base documents at <user_id>/<kb_id>/<file_name>. */
export const DOCUMENTS_BUCKET = "documents";
