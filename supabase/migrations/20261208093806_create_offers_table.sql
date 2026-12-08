create table public.offers (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  salary_amount numeric(12,2) check (salary_amount is null or salary_amount >= 0),
  currency char(3),
  compensation_period text check (compensation_period is null or compensation_period in ('hourly', 'daily', 'weekly', 'monthly', 'annually')),
  bonus_amount numeric(12,2) check (bonus_amount is null or bonus_amount >= 0),
  benefits text,
  offered_at timestamptz,
  expires_at timestamptz,
  decision_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint offers_application_owner_fkey
    foreign key (application_id, user_id)
    references public.applications(id, user_id) on delete cascade
);

create index offers_application_idx on public.offers(application_id);
create index offers_user_application_idx on public.offers(user_id, application_id);

create trigger offers_set_updated_at
  before update on public.offers
  for each row execute function public.set_updated_at();

alter table public.offers enable row level security;

create policy offers_select_own
  on public.offers for select to authenticated
  using ((select auth.uid()) = user_id);

create policy offers_insert_own
  on public.offers for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy offers_update_own
  on public.offers for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
