-- D2: status changes are validated and recorded atomically.
-- Multi-write domain operations run as single security-invoker functions so RLS still applies
-- and each operation commits or fails as a whole.
--
-- Error codes raised:
--   P0002  application/interview not found for the current user
--   23514  business rule violation (invalid transition, invalid starting status, etc.)
--   42501  not authenticated

-- Transition graph from docs/domain/business_logic.md section 1.
-- Re-application (rejected/ghosted/archived -> applied) is not an in-place transition;
-- it creates a new attempt through reapply_application.
create or replace function public.is_allowed_status_transition(from_status text, to_status text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select (from_status, to_status) in (
    ('wishlist', 'applied'), ('wishlist', 'archived'),
    ('applied', 'interview'), ('applied', 'rejected'), ('applied', 'ghosted'), ('applied', 'archived'),
    ('interview', 'offer'), ('interview', 'rejected'), ('interview', 'ghosted'),
    ('offer', 'accepted'), ('offer', 'declined')
  );
$$;

-- Database-level guard so direct API writes cannot bypass the lifecycle rules.
create or replace function public.enforce_application_lifecycle()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.status not in ('wishlist', 'applied') then
      raise exception 'new applications must start as wishlist or applied'
        using errcode = '23514';
    end if;
    return new;
  end if;

  if new.status is distinct from old.status then
    if not public.is_allowed_status_transition(old.status, new.status) then
      raise exception 'invalid status transition from % to %', old.status, new.status
        using errcode = '23514';
    end if;
    if old.status = 'applied' and new.status <> 'archived' and new.applied_at is null then
      raise exception 'applied_at is required before an application leaves applied'
        using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

create trigger applications_enforce_lifecycle
  before insert or update on public.applications
  for each row execute function public.enforce_application_lifecycle();

-- Create an application. Starting as applied also records application_submitted,
-- which sets applied_at through sync_application_activity.
create or replace function public.create_application(
  p_company_name text,
  p_role_title text,
  p_status text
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

  insert into public.applications (user_id, company_name, role_title, status)
  values (v_user_id, p_company_name, p_role_title, p_status)
  returning * into v_application;

  if p_status = 'applied' then
    insert into public.application_activities (application_id, user_id, activity_type)
    values (v_application.id, v_user_id, 'application_submitted');
    select * into v_application from public.applications where id = v_application.id;
  end if;

  return v_application;
end;
$$;

-- Change status, record status_changed, and apply side effects in one transaction.
create or replace function public.change_application_status(
  p_application_id uuid,
  p_to_status text
)
returns public.applications
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_application public.applications;
  v_from_status text;
begin
  select * into v_application
    from public.applications
   where id = p_application_id and user_id = (select auth.uid())
   for update;
  if not found then
    raise exception 'application not found' using errcode = 'P0002';
  end if;

  v_from_status := v_application.status;
  if not public.is_allowed_status_transition(v_from_status, p_to_status) then
    raise exception 'invalid status transition from % to %', v_from_status, p_to_status
      using errcode = '23514';
  end if;

  update public.applications
     set status = p_to_status
   where id = v_application.id;

  insert into public.application_activities (application_id, user_id, activity_type, description)
  values (
    v_application.id,
    v_application.user_id,
    'status_changed',
    format('Status changed from %s to %s', initcap(v_from_status), initcap(p_to_status))
  );

  if p_to_status = 'applied' then
    insert into public.application_activities (application_id, user_id, activity_type)
    values (v_application.id, v_application.user_id, 'application_submitted');
  end if;

  if p_to_status in ('accepted', 'declined') then
    update public.offers
       set decision_at = now()
     where decision_at is null
       and id = (
         select id from public.offers
          where application_id = v_application.id and user_id = v_application.user_id
          order by created_at desc
          limit 1
       );
  end if;

  select * into v_application from public.applications where id = v_application.id;
  return v_application;
end;
$$;

-- Re-apply from a closed attempt. Creates a new linked attempt; the previous attempt is unchanged.
-- Only the latest attempt in a chain can be re-applied to, so attempt history stays linear.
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

  insert into public.applications (user_id, previous_application_id, company_name, role_title, status)
  values (v_previous.user_id, v_previous.id, v_previous.company_name, v_previous.role_title, 'applied')
  returning * into v_application;

  insert into public.application_activities (application_id, user_id, activity_type)
  values (v_application.id, v_application.user_id, 'application_submitted');

  select * into v_application from public.applications where id = v_application.id;
  return v_application;
end;
$$;

-- Schedule an interview and record interview_scheduled. Does not change application status.
create or replace function public.schedule_interview(
  p_application_id uuid,
  p_interview_type text,
  p_scheduled_at timestamptz,
  p_interviewer_name text,
  p_meeting_url text,
  p_location text,
  p_notes text
)
returns public.interviews
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_interview public.interviews;
begin
  if not exists (
    select 1 from public.applications where id = p_application_id and user_id = v_user_id
  ) then
    raise exception 'application not found' using errcode = 'P0002';
  end if;

  insert into public.interviews (
    application_id, user_id, interview_type, scheduled_at, interviewer_name, meeting_url, location, notes
  )
  values (
    p_application_id, v_user_id, p_interview_type, p_scheduled_at, p_interviewer_name, p_meeting_url, p_location, p_notes
  )
  returning * into v_interview;

  insert into public.application_activities (application_id, user_id, activity_type, description)
  values (
    p_application_id,
    v_user_id,
    'interview_scheduled',
    coalesce(nullif(btrim(p_interview_type), ''), 'Interview') || ' scheduled'
  );

  return v_interview;
end;
$$;

-- Update an interview. Moving to completed records interview_completed once.
create or replace function public.update_interview(
  p_interview_id uuid,
  p_interview_type text,
  p_scheduled_at timestamptz,
  p_interviewer_name text,
  p_meeting_url text,
  p_location text,
  p_notes text,
  p_outcome text
)
returns public.interviews
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_previous_outcome text;
  v_interview public.interviews;
begin
  select outcome into v_previous_outcome
    from public.interviews
   where id = p_interview_id and user_id = (select auth.uid())
   for update;
  if not found then
    raise exception 'interview not found' using errcode = 'P0002';
  end if;

  update public.interviews
     set interview_type = p_interview_type,
         scheduled_at = p_scheduled_at,
         interviewer_name = p_interviewer_name,
         meeting_url = p_meeting_url,
         location = p_location,
         notes = p_notes,
         outcome = p_outcome
   where id = p_interview_id
  returning * into v_interview;

  if v_previous_outcome <> 'completed' and p_outcome = 'completed' then
    insert into public.application_activities (application_id, user_id, activity_type, description)
    values (
      v_interview.application_id,
      v_interview.user_id,
      'interview_completed',
      coalesce(nullif(btrim(v_interview.interview_type), ''), 'Interview') || ' completed'
    );
  end if;

  return v_interview;
end;
$$;

revoke execute on function public.create_application(text, text, text) from public, anon;
revoke execute on function public.change_application_status(uuid, text) from public, anon;
revoke execute on function public.reapply_application(uuid) from public, anon;
revoke execute on function public.schedule_interview(uuid, text, timestamptz, text, text, text, text) from public, anon;
revoke execute on function public.update_interview(uuid, text, timestamptz, text, text, text, text, text) from public, anon;

grant execute on function public.create_application(text, text, text) to authenticated;
grant execute on function public.change_application_status(uuid, text) to authenticated;
grant execute on function public.reapply_application(uuid) to authenticated;
grant execute on function public.schedule_interview(uuid, text, timestamptz, text, text, text, text) to authenticated;
grant execute on function public.update_interview(uuid, text, timestamptz, text, text, text, text, text) to authenticated;
