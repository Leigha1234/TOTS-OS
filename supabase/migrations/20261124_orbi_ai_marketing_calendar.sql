-- ORBI AI Marketing V18
-- Private marketing calendar storage.
-- Independent of existing campaigns and sending systems.

create table if not exists public.orbi_ai_marketing_calendar (
  id uuid primary key default gen_random_uuid(),

  owner_id uuid not null
    references auth.users(id) on delete cascade,

  entry_key text not null
    check (length(entry_key) between 1 and 100),

  activity_date date not null,

  channel text not null
    check (channel in ('Social Media', 'Meta Ads', 'Email Marketing')),

  activity text not null
    check (length(activity) between 1 and 20000),

  status text not null default 'Draft'
    check (status = 'Draft'),

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now(),

  unique (owner_id, entry_key)
);

create index if not exists
  orbi_ai_marketing_calendar_owner_date_idx
on public.orbi_ai_marketing_calendar (
  owner_id,
  activity_date
);

alter table public.orbi_ai_marketing_calendar
enable row level security;

revoke all on public.orbi_ai_marketing_calendar from anon;

grant select, insert, update, delete
on public.orbi_ai_marketing_calendar
to authenticated;

create policy "calendar select own"
on public.orbi_ai_marketing_calendar
for select to authenticated
using (owner_id = (select auth.uid()));

create policy "calendar insert own"
on public.orbi_ai_marketing_calendar
for insert to authenticated
with check (owner_id = (select auth.uid()));

create policy "calendar update own"
on public.orbi_ai_marketing_calendar
for update to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

create policy "calendar delete own"
on public.orbi_ai_marketing_calendar
for delete to authenticated
using (owner_id = (select auth.uid()));

drop trigger if exists
  orbi_ai_marketing_calendar_touch
on public.orbi_ai_marketing_calendar;

create trigger orbi_ai_marketing_calendar_touch
before update on public.orbi_ai_marketing_calendar
for each row
execute function public.orbi_ai_marketing_touch_updated_at();
