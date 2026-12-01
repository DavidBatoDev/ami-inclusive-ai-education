-- Guide mode plans: one model call per visitor question returns the answer plus the whole ordered
-- list of pointing steps, which the widget walks locally. Progress is stored without model calls.
alter table public.executions
  add column if not exists guide_plan jsonb,
  add column if not exists guide_index int not null default 0,
  -- Published passages retrieved once per execution (null = not retrieved yet).
  add column if not exists knowledge_hits jsonb;

-- 'guiding': the widget is walking a stored guide plan on the visitor's page.
alter table public.executions drop constraint if exists executions_status_check;
alter table public.executions add constraint executions_status_check check (status in (
  'queued','planning','waiting_approval','awaiting_surface','verifying','waiting_user','guiding',
  'succeeded','failed','cancelled','needs_assistance','declined','handed_back'));
