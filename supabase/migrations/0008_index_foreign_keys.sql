-- Applied via Supabase MCP as migration "index_foreign_keys" (performance advisor: unindexed foreign keys).
create index if not exists deployments_org_agent_idx on public.deployments (org_id, agent_id);
create index if not exists executions_deployment_idx on public.executions (deployment_id);
create index if not exists knowledge_chunks_org_version_idx on public.knowledge_chunks (org_id, version_id);
create index if not exists knowledge_sources_org_active_idx on public.knowledge_sources (org_id, active_version_id);
create index if not exists knowledge_sources_org_base_idx on public.knowledge_sources (org_id, base_id);
create index if not exists knowledge_sources_org_published_idx on public.knowledge_sources (org_id, published_version_id);
create index if not exists knowledge_versions_org_source_idx on public.knowledge_versions (org_id, source_id);
create index if not exists organizations_created_by_idx on public.organizations (created_by);
