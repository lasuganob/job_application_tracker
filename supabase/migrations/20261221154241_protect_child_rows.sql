-- D3: child rows stay attached to the application and owner they were created for.
-- D5: activity history is append-only; activities cannot be edited.

create or replace function public.prevent_child_reparenting()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.user_id is distinct from old.user_id
     or new.application_id is distinct from old.application_id then
    raise exception 'application_id and user_id cannot be changed'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.prevent_activity_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'application activities cannot be edited'
    using errcode = '42501';
end;
$$;

create trigger application_activities_prevent_update
  before update on public.application_activities
  for each row execute function public.prevent_activity_update();

create trigger interviews_prevent_reparenting
  before update on public.interviews
  for each row execute function public.prevent_child_reparenting();

create trigger offers_prevent_reparenting
  before update on public.offers
  for each row execute function public.prevent_child_reparenting();
