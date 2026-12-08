create table public.application_activities (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  activity_type text not null check (activity_type in (
    'application_submitted', 'employer_response', 'follow_up_sent',
    'interview_scheduled', 'interview_completed', 'status_changed', 'note'
  )),
  description text,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint application_activities_application_owner_fkey
    foreign key (application_id, user_id)
    references public.applications(id, user_id) on delete cascade
);

create index application_activities_application_occurred_idx
  on public.application_activities(application_id, occurred_at desc);
create index application_activities_user_application_idx
  on public.application_activities(user_id, application_id);

create or replace function public.sync_application_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.applications
     set last_activity_at = greatest(last_activity_at, new.occurred_at),
         applied_at = case
           when new.activity_type = 'application_submitted' and applied_at is null
             then new.occurred_at
           else applied_at
         end
   where id = new.application_id and user_id = new.user_id;
  return new;
end;
$$;

create trigger application_activities_sync_application
  after insert on public.application_activities
  for each row execute function public.sync_application_activity();

alter table public.application_activities enable row level security;

create policy application_activities_select_own
  on public.application_activities for select to authenticated
  using ((select auth.uid()) = user_id);

create policy application_activities_insert_own
  on public.application_activities for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy application_activities_update_own
  on public.application_activities for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
