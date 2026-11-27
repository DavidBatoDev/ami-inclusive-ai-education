-- Applied via Supabase MCP as migration "user_settings_onboarded_at".
-- Set when a person finishes (or skips) the web onboarding, so it shows once per account.
alter table public.user_settings add column if not exists onboarded_at timestamptz;
