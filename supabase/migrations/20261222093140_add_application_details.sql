-- Application details (APPLICATION_DETAILS_PLAN.md Phase 1, decisions D1-D4).
-- Adds source, job posting link, priority, and notes to each application attempt.
-- All columns are nullable with no default; existing rows stay empty (D2).
-- Editing these columns is not an activity (D3): only the activity sync trigger changes
-- last_activity_at, and nothing here inserts an activity.

alter table public.applications
  add column source text
    check (source in ('linkedin', 'indeed', 'mynimo', 'glassdoor', 'jobstreet', 'company_website', 'referral', 'other')),
  add column job_url text
    check (job_url is null or (length(job_url) <= 2048 and job_url ~* '^https?://')),
  add column priority text
    check (priority in ('high', 'medium', 'low')),
  add column notes text
    check (notes is null or length(notes) <= 5000);

-- create_application gains the four optional details. The previous three-argument signature is
-- dropped so PostgREST resolves a single function.
drop function public.create_application(text, text, text);

create function public.create_application(
  p_company_name text,
  p_role_title text,
  p_status text,
  p_source text default null,
  p_job_url text default null,
  p_priority text default null,
  p_notes text default null
)
returns public.applications
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_application public.applications;
begin
  if v_user_id is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  insert into public.applications (user_id, company_name, role_title, status, source, job_url, priority, notes)
  values (v_user_id, p_company_name, p_role_title, p_status, p_source, p_job_url, p_priority, p_notes)
  returning * into v_application;

  if p_status = 'applied' then
    insert into public.application_activities (application_id, user_id, activity_type)
    values (v_application.id, v_user_id, 'application_submitted');
    select * into v_application from public.applications where id = v_application.id;
  end if;

  return v_application;
end;
$$;

revoke execute on function public.create_application(text, text, text, text, text, text, text) from public, anon;
grant execute on function public.create_application(text, text, text, text, text, text, text) to authenticated;

-- Re-applying copies source, job_url, and priority to the new attempt; notes start empty (D4).
create or replace function public.reapply_application(p_previous_application_id uuid)
returns public.applications
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_previous public.applications;
  v_application public.applications;
begin
  select * into v_previous
    from public.applications
   where id = p_previous_application_id and user_id = (select auth.uid())
   for update;
  if not found then
    raise exception 'application not found' using errcode = 'P0002';
  end if;

  if v_previous.status not in ('rejected', 'ghosted', 'archived') then
    raise exception 'cannot re-apply from status %', v_previous.status
      using errcode = '23514';
  end if;

  if exists (
    select 1 from public.applications
     where previous_application_id = v_previous.id and user_id = v_previous.user_id
  ) then
    raise exception 'a later attempt already exists' using errcode = '23514';
  end if;

  insert into public.applications (
    user_id, previous_application_id, company_name, role_title, status, source, job_url, priority
  )
  values (
    v_previous.user_id, v_previous.id, v_previous.company_name, v_previous.role_title, 'applied',
    v_previous.source, v_previous.job_url, v_previous.priority
  )
  returning * into v_application;

  insert into public.application_activities (application_id, user_id, activity_type)
  values (v_application.id, v_application.user_id, 'application_submitted');

  select * into v_application from public.applications where id = v_application.id;
  return v_application;
end;
$$;
