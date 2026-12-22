-- Companies (APPLICATION_DETAILS_PLAN.md Phase 3, decisions D9-D13).
-- Companies become real records. Every application is linked to the user's company whose name
-- matches after trimming and lowercasing (the duplicate rule's normalization); a missing company is
-- created with just that name (D10). Existing applications are backfilled below.
--
-- DATA CHANGE: the backfill inserts companies and updates every existing application's company_id.
-- That update fires applications_set_updated_at, so existing applications' updated_at changes.
-- It does not change status, last_activity_at, applied_at, or activities.
--
-- Error codes raised:
--   23503  deleting a company that still has applications (D11)
--   23505  a company name that normalizes to another of the user's companies
--   23514  an application could not be linked to a company

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 200),
  website_url text check (website_url is null or (length(website_url) <= 2048 and website_url ~* '^https?://')),
  linkedin_url text check (linkedin_url is null or (length(linkedin_url) <= 2048 and linkedin_url ~* '^https?://')),
  industry text check (industry is null or length(industry) <= 100),
  location text check (location is null or length(location) <= 200),
  summary text check (summary is null or length(summary) <= 5000),
  logo_path text unique check (logo_path is null or logo_path like user_id::text || '/%'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint companies_id_user_id_key unique (id, user_id)
);

-- One company per normalized name per user (same normalization as the duplicate rule).
create unique index companies_user_normalized_name_key on public.companies(user_id, lower(btrim(name)));

create trigger companies_set_updated_at
  before update on public.companies
  for each row execute function public.set_updated_at();

alter table public.companies enable row level security;

create policy companies_select_own
  on public.companies for select to authenticated
  using ((select auth.uid()) = user_id);

create policy companies_insert_own
  on public.companies for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy companies_update_own
  on public.companies for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy companies_delete_own
  on public.companies for delete to authenticated
  using ((select auth.uid()) = user_id);

-- First table with a client DELETE grant. The foreign key below still refuses to delete a company
-- that has applications (D11).
grant select, insert, update, delete on table public.companies to authenticated;

-- ---------------------------------------------------------------------------
-- Applications link
-- ---------------------------------------------------------------------------

-- NO ACTION (not RESTRICT) enforces D11 the same way for a direct delete, but checks at the end of
-- the statement, so deleting an Auth user (which cascades to both companies and applications)
-- cannot fail on the order in which the cascades run.
alter table public.applications
  add column company_id uuid,
  add constraint applications_company_same_user_fkey
    foreign key (company_id, user_id) references public.companies(id, user_id)
    on delete no action;

create index applications_user_company_idx on public.applications(user_id, company_id);

-- ---------------------------------------------------------------------------
-- Backfill (D10): one company per user and normalized name, spelled as in that group's most
-- recently created application.
-- ---------------------------------------------------------------------------

insert into public.companies (user_id, name)
select distinct on (user_id, lower(btrim(company_name)))
       user_id, btrim(company_name)
  from public.applications
 order by user_id, lower(btrim(company_name)), created_at desc;

update public.applications a
   set company_id = c.id
  from public.companies c
 where c.user_id = a.user_id
   and lower(btrim(c.name)) = lower(btrim(a.company_name));

alter table public.applications alter column company_id set not null;

-- ---------------------------------------------------------------------------
-- Linking trigger (D10). The link is always derived from company_name, so a direct API write can
-- neither leave an application unlinked nor point it at a company with a different name.
-- ---------------------------------------------------------------------------

create function public.link_application_company()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  insert into public.companies (user_id, name)
  values (new.user_id, btrim(new.company_name))
  on conflict (user_id, (lower(btrim(name)))) do nothing;

  select id into new.company_id
    from public.companies
   where user_id = new.user_id
     and lower(btrim(name)) = lower(btrim(new.company_name));

  if new.company_id is null then
    raise exception 'application could not be linked to a company' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger applications_link_company
  before insert or update of company_name, company_id on public.applications
  for each row execute function public.link_application_company();

-- ---------------------------------------------------------------------------
-- Rename propagation (D12): renaming a company updates company_name on its applications in the
-- same transaction. The linking trigger then resolves each one back to the same company.
-- ---------------------------------------------------------------------------

create function public.propagate_company_name()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.applications
     set company_name = new.name
   where company_id = new.id and user_id = new.user_id;
  return null;
end;
$$;

create trigger companies_propagate_name
  after update of name on public.companies
  for each row
  when (old.name is distinct from new.name)
  execute function public.propagate_company_name();

-- ---------------------------------------------------------------------------
-- Storage (D13): private bucket for logos, one folder per user, files never overwritten.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('company-logos', 'company-logos', false, 1048576, array['image/png', 'image/jpeg', 'image/webp']);

create policy company_logos_objects_select_own
  on storage.objects for select to authenticated
  using (bucket_id = 'company-logos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy company_logos_objects_insert_own
  on storage.objects for insert to authenticated
  with check (bucket_id = 'company-logos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy company_logos_objects_delete_own
  on storage.objects for delete to authenticated
  using (bucket_id = 'company-logos' and (storage.foldername(name))[1] = (select auth.uid())::text);
