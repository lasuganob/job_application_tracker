create table public.tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30 and name !~ '^[[:space:]]|[[:space:]]$'),
  color text not null check (color in ('blue','green','amber','slate')),
  category text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((user_id is null) = (category is not null))
);
create unique index tags_builtin_name on public.tags(lower(name)) where user_id is null;
create unique index tags_custom_name on public.tags(user_id, lower(name)) where user_id is not null;
create trigger tags_updated before update on public.tags
  for each row execute function public.set_updated_at();

insert into public.tags(id,user_id,name,color,category) values
  ('a1000000-0000-4000-8000-000000000001',null,'Remote','blue','Work arrangement'),
  ('a1000000-0000-4000-8000-000000000002',null,'On-site','blue','Work arrangement'),
  ('a1000000-0000-4000-8000-000000000003',null,'Hybrid','blue','Work arrangement'),
  ('a1000000-0000-4000-8000-000000000004',null,'Morning Shift','amber','Work schedule'),
  ('a1000000-0000-4000-8000-000000000005',null,'Mid Shift','amber','Work schedule'),
  ('a1000000-0000-4000-8000-000000000006',null,'Night Shift','amber','Work schedule'),
  ('a1000000-0000-4000-8000-000000000007',null,'Flexible Hours','amber','Work schedule'),
  ('a1000000-0000-4000-8000-000000000008',null,'Rotating Shift','amber','Work schedule'),
  ('a1000000-0000-4000-8000-000000000009',null,'Full-time','green','Employment type'),
  ('a1000000-0000-4000-8000-000000000010',null,'Part-time','green','Employment type'),
  ('a1000000-0000-4000-8000-000000000011',null,'Contract','green','Employment type'),
  ('a1000000-0000-4000-8000-000000000012',null,'Freelance','green','Employment type'),
  ('a1000000-0000-4000-8000-000000000013',null,'Internship','green','Employment type'),
  ('a1000000-0000-4000-8000-000000000014',null,'Equipment Provided','slate','Benefits'),
  ('a1000000-0000-4000-8000-000000000015',null,'Paid Training','slate','Benefits');

-- Built-ins are migration-only. Preflight future additions against all custom names.
create function public.check_tag_name() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.user_id is not null and exists (
    select from public.tags where user_id is null and lower(name) = lower(new.name)
  ) then
    raise exception 'reserved tag name' using errcode = '23505';
  end if;
  return new;
end;
$$;
create trigger tags_check_name before insert or update of name on public.tags
  for each row execute function public.check_tag_name();

create table public.application_tags (
  application_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (application_id, tag_id),
  foreign key (application_id,user_id) references public.applications(id,user_id) on delete cascade
);
create index application_tags_by_user on public.application_tags(user_id,tag_id,application_id);

alter table public.tags enable row level security;
alter table public.application_tags enable row level security;
revoke all on public.tags, public.application_tags from public, anon, authenticated;
grant select, insert(name,color), update(name,color), delete on public.tags to authenticated;
grant select, insert(application_id,tag_id), delete on public.application_tags to authenticated;

create policy read_tags on public.tags for select to authenticated
  using (user_id is null or user_id = (select auth.uid()));
create policy insert_tags on public.tags for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy edit_tags on public.tags for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy delete_tags on public.tags for delete to authenticated
  using (user_id = (select auth.uid()));
create policy read_assignments on public.application_tags for select to authenticated
  using (user_id = (select auth.uid()));
create policy remove_assignments on public.application_tags for delete to authenticated
  using (user_id = (select auth.uid()));
create policy add_assignments on public.application_tags for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (
    select from public.tags t where t.id = tag_id and (t.user_id is null or t.user_id = (select auth.uid()))
  ));

-- Preserve the existing creation RPC and its activity logic. NULL leaves assignments alone.
create function public.save_tagged_application(
  p_company_name text, p_role_title text, p_id uuid default null, p_status text default null,
  p_source text default null, p_job_url text default null, p_priority text default null,
  p_notes text default null, p_resume_id uuid default null, p_tags uuid[] default null
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  saved_id uuid;
begin
  if p_id is null then
    select id into saved_id from public.create_application(
      p_company_name,p_role_title,p_status,p_source,p_job_url,p_priority,p_notes,p_resume_id);
  else
    update public.applications set company_name = p_company_name, role_title = p_role_title,
      source = p_source, job_url = p_job_url, priority = p_priority, notes = p_notes, resume_id = p_resume_id
    where id = p_id and user_id = auth.uid() returning id into saved_id;
    if not found then raise exception 'application not found' using errcode = 'P0002'; end if;
  end if;
  if p_tags is not null then
    if (select count(*) from public.tags where id = any(p_tags)) <> cardinality(p_tags) then
      raise exception 'unavailable tag' using errcode = 'PT409';
    end if;
    delete from public.application_tags where application_id = saved_id and not (tag_id = any(p_tags));
    insert into public.application_tags(application_id,tag_id)
      select saved_id, requested from unnest(p_tags) requested
      where not exists (select from public.application_tags where application_id = saved_id and tag_id = requested);
  end if;
  return saved_id;
end;
$$;
revoke execute on function public.save_tagged_application(text,text,uuid,text,text,text,text,text,uuid,uuid[]) from public, anon;
grant execute on function public.save_tagged_application(text,text,uuid,text,text,text,text,text,uuid,uuid[]) to authenticated;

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
  insert into public.application_tags(application_id,tag_id)
    select v_application.id,tag_id from public.application_tags where application_id = v_previous.id;
  return v_application;
end;
$$;
