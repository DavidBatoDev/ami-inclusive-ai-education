-- Ingestion embeds a few passages per Edge Function request (CPU limit) and chains requests.
-- heartbeat_at is stamped by every step, so a chain whose worker was killed can be found and resumed.
alter table public.knowledge_versions add column if not exists heartbeat_at timestamptz;
