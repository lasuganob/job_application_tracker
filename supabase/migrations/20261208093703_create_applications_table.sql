create table public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  previous_application_id uuid,
  company_name text not null check (length(btrim(company_name)) > 0),
  role_title text not null check (length(btrim(role_title)) > 0),
  status text not null default 'wishlist'
    check (status in ('wishlist', 'applied', 'interview', 'offer', 'accepted', 'declined', 'rejected', 'ghosted', 'archived')),
  applied_at timestamptz,
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint applications_id_user_id_key unique (id, user_id),
  constraint applications_previous_same_user_fkey
    foreign key (previous_application_id, user_id)
    references public.applications(id, user_id) on delete set null (previous_application_id),
  constraint applications_not_own_predecessor
    check (previous_application_id is null or previous_application_id <> id)
);

create index applications_user_id_idx on public.applications(user_id);
create index applications_user_status_idx on public.applications(user_id, status);
create index applications_user_created_at_idx on public.applications(user_id, created_at);
create index applications_user_last_activity_at_idx on public.applications(user_id, last_activity_at);

create trigger applications_set_updated_at
  before update on public.applications
  for each row execute function public.set_updated_at();

alter table public.applications enable row level security;

create policy applications_select_own
  on public.applications for select to authenticated
  using ((select auth.uid()) = user_id);

create policy applications_insert_own
  on public.applications for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy applications_update_own
  on public.applications for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
