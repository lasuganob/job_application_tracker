create table public.interviews (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  interview_type text,
  scheduled_at timestamptz,
  interviewer_name text,
  meeting_url text,
  location text,
  outcome text not null default 'scheduled'
    check (outcome in ('scheduled', 'completed', 'cancelled', 'no_show')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint interviews_application_owner_fkey
    foreign key (application_id, user_id)
    references public.applications(id, user_id) on delete cascade
);

create index interviews_application_scheduled_idx on public.interviews(application_id, scheduled_at);
create index interviews_user_application_idx on public.interviews(user_id, application_id);

create trigger interviews_set_updated_at
  before update on public.interviews
  for each row execute function public.set_updated_at();

alter table public.interviews enable row level security;

create policy interviews_select_own
  on public.interviews for select to authenticated
  using ((select auth.uid()) = user_id);

create policy interviews_insert_own
  on public.interviews for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy interviews_update_own
  on public.interviews for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
