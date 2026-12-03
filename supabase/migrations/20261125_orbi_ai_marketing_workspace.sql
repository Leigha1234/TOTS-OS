-- V30 optional cloud storage for strategies, content drafts and milestones.
-- Does not modify existing calendar or V22 data.
create table if not exists public.orbi_ai_marketing_workspace (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{"strategies":[],"content":[],"workflow":[]}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint orbi_workspace_payload_object check (jsonb_typeof(payload) = 'object')
);
alter table public.orbi_ai_marketing_workspace enable row level security;
revoke all on public.orbi_ai_marketing_workspace from anon;
grant select, insert, update, delete on public.orbi_ai_marketing_workspace to authenticated;
drop policy if exists orbi_workspace_owner_select on public.orbi_ai_marketing_workspace;
create policy orbi_workspace_owner_select on public.orbi_ai_marketing_workspace for select to authenticated using (auth.uid() = owner_id);
drop policy if exists orbi_workspace_owner_insert on public.orbi_ai_marketing_workspace;
create policy orbi_workspace_owner_insert on public.orbi_ai_marketing_workspace for insert to authenticated with check (auth.uid() = owner_id);
drop policy if exists orbi_workspace_owner_update on public.orbi_ai_marketing_workspace;
create policy orbi_workspace_owner_update on public.orbi_ai_marketing_workspace for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists orbi_workspace_owner_delete on public.orbi_ai_marketing_workspace;
create policy orbi_workspace_owner_delete on public.orbi_ai_marketing_workspace for delete to authenticated using (auth.uid() = owner_id);
