-- Resumes (APPLICATION_DETAILS_PLAN.md Phase 2, decisions D4-D7).
-- A resume library per user, with files in a private Storage bucket. Resumes can be added and
-- deleted only (D5). Deleting is a soft delete of the row so applications that used the resume
-- keep showing its file name (D6); the stored file itself is removed by the application.
--
-- Error codes raised:
--   23514  forbidden change to a resume, or selecting a deleted resume

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------

create table public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  file_name text not null check (length(btrim(file_name)) between 1 and 255),
  storage_path text not null unique,
  content_type text not null check (content_type in (
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 5242880),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint resumes_id_user_id_key unique (id, user_id),
  constraint resumes_path_in_owner_folder check (storage_path like user_id::text || '/%')
);

create index resumes_user_active_idx on public.resumes(user_id, created_at desc) where deleted_at is null;

-- The only permitted update is the soft delete: deleted_at from null to a value. No rename,
-- no file replacement, no undelete (D5, D6).
create function public.enforce_resume_immutability()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id
     or new.user_id is distinct from old.user_id
     or new.file_name is distinct from old.file_name
     or new.storage_path is distinct from old.storage_path
     or new.content_type is distinct from old.content_type
     or new.size_bytes is distinct from old.size_bytes
     or new.created_at is distinct from old.created_at
     or old.deleted_at is not null
     or new.deleted_at is null then
    raise exception 'resumes can only be deleted, not changed'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger resumes_enforce_immutability
  before update on public.resumes
  for each row execute function public.enforce_resume_immutability();

alter table public.resumes enable row level security;

create policy resumes_select_own
  on public.resumes for select to authenticated
  using ((select auth.uid()) = user_id);

create policy resumes_insert_own
  on public.resumes for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy resumes_update_own
  on public.resumes for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- No DELETE grant or policy: deleting a resume is the soft delete above.
grant select, insert, update on table public.resumes to authenticated;

-- ---------------------------------------------------------------------------
-- Applications link
-- ---------------------------------------------------------------------------

alter table public.applications
  add column resume_id uuid,
  add constraint applications_resume_same_user_fkey
    foreign key (resume_id, user_id) references public.resumes(id, user_id)
    on delete set null (resume_id);

create index applications_user_resume_idx on public.applications(user_id, resume_id) where resume_id is not null;

-- A deleted resume cannot be newly selected. An unchanged reference to an already-deleted resume
-- stays valid, so other fields of an old application can still be edited.
create function public.check_application_resume()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.resume_id is null then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.resume_id is not distinct from old.resume_id then
    return new;
  end if;
  if exists (
    select 1 from public.resumes
     where id = new.resume_id and user_id = new.user_id and deleted_at is not null
  ) then
    raise exception 'deleted resumes cannot be selected' using errcode = '23514';
  end if;
  -- A resume that does not exist for this user is rejected by applications_resume_same_user_fkey (23503).
  return new;
end;
$$;

create trigger applications_check_resume
  before insert or update of resume_id on public.applications
  for each row execute function public.check_application_resume();

-- create_application gains p_resume_id. The Phase 1 signature is dropped so PostgREST resolves a
-- single function. reapply_application is unchanged: the resume is not copied (D4).
drop function public.create_application(text, text, text, text, text, text, text);

create function public.create_application(
  p_company_name text,
  p_role_title text,
  p_status text,
  p_source text default null,
  p_job_url text default null,
  p_priority text default null,
  p_notes text default null,
  p_resume_id uuid default null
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

  insert into public.applications (user_id, company_name, role_title, status, source, job_url, priority, notes, resume_id)
  values (v_user_id, p_company_name, p_role_title, p_status, p_source, p_job_url, p_priority, p_notes, p_resume_id)
  returning * into v_application;

  if p_status = 'applied' then
    insert into public.application_activities (application_id, user_id, activity_type)
    values (v_application.id, v_user_id, 'application_submitted');
    select * into v_application from public.applications where id = v_application.id;
  end if;

  return v_application;
end;
$$;

revoke execute on function public.create_application(text, text, text, text, text, text, text, uuid) from public, anon;
grant execute on function public.create_application(text, text, text, text, text, text, text, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Storage (D7): private bucket, one folder per user, files never overwritten.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 5242880, array[
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document']);

create policy resumes_objects_select_own
  on storage.objects for select to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy resumes_objects_insert_own
  on storage.objects for insert to authenticated
  with check (bucket_id = 'resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy resumes_objects_delete_own
  on storage.objects for delete to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);
