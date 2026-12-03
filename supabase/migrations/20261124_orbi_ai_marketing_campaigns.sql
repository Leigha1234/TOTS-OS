-- Isolated V4 planning table. Does not connect to the existing campaign sender.
create table if not exists public.orbi_ai_marketing_campaigns (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  business text not null check (length(business) between 1 and 100),
  channel text not null check (channel in ('Email', 'Social', 'Meta Ads')),
  goal text not null check (length(goal) between 1 and 1200),
  content text not null check (length(content) between 1 and 20000),
  status text not null default 'draft' check (status in ('draft', 'in_review', 'approved')),
  scheduled_for timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orbi_ai_marketing_campaigns_owner_updated_idx on public.orbi_ai_marketing_campaigns (owner_id, updated_at desc);
create index if not exists orbi_ai_marketing_campaigns_owner_schedule_idx on public.orbi_ai_marketing_campaigns (owner_id, scheduled_for);
alter table public.orbi_ai_marketing_campaigns enable row level security;
revoke all on public.orbi_ai_marketing_campaigns from anon;
grant select, insert, update, delete on public.orbi_ai_marketing_campaigns to authenticated;
create policy "marketing campaigns select own" on public.orbi_ai_marketing_campaigns for select to authenticated using (owner_id = (select auth.uid()));
create policy "marketing campaigns insert own" on public.orbi_ai_marketing_campaigns for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "marketing campaigns update own" on public.orbi_ai_marketing_campaigns for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "marketing campaigns delete own" on public.orbi_ai_marketing_campaigns for delete to authenticated using (owner_id = (select auth.uid()));
create or replace function public.orbi_ai_marketing_touch_updated_at() returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end; $$;
drop trigger if exists orbi_ai_marketing_touch on public.orbi_ai_marketing_campaigns;
create trigger orbi_ai_marketing_touch before update on public.orbi_ai_marketing_campaigns for each row execute function public.orbi_ai_marketing_touch_updated_at();
