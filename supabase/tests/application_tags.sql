-- Run with a privileged connection against a disposable local database after migrations.
begin;
insert into auth.users(id) values
 ('10000000-0000-4000-8000-000000000001'), ('10000000-0000-4000-8000-000000000002');
set local role anon;
do $$ begin
  perform 1 from public.tags;
  raise exception 'anonymous read';
exception when insufficient_privilege then null;
end $$;

set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000001';
do $$
declare
  custom uuid;
  builtin uuid;
  attempt uuid;
  next_id uuid;
  last_event timestamptz;
begin
  select id into strict builtin from public.tags where name = 'Remote';
  insert into public.tags(name,color) values ('Client','blue') returning id into custom;
  begin
    insert into public.tags(name,color) values ('rEMOTE','blue');
    raise exception 'reserved name accepted';
  exception when unique_violation then null; end;
  begin
    insert into public.tags(name,color) values ('CLIENT','green');
    raise exception 'duplicate accepted';
  exception when unique_violation then null; end;
  update public.tags set color='amber' where id=builtin;
  assert not found;
  delete from public.tags where id=builtin;
  assert not found;
  attempt := public.save_tagged_application('Acme','Developer',p_status=>'wishlist',p_tags=>array[custom,builtin]);
  select last_activity_at into last_event from public.applications where id=attempt;
  perform public.save_tagged_application('Acme','Engineer',p_id=>attempt);
  assert (select count(*) from public.application_tags where application_id=attempt)=2;
  begin
    perform public.save_tagged_application('Bad','Edit',p_id=>attempt,p_tags=>array[gen_random_uuid()]);
    raise exception 'invalid tag accepted';
  exception when sqlstate 'PT409' then null; end;
  assert (select company_name from public.applications where id=attempt)='Acme';
  assert (select last_activity_at from public.applications where id=attempt)=last_event;
  assert not exists(select from public.application_activities where application_id=attempt);
  perform public.change_application_status(attempt,'archived');
  select id into next_id from public.reapply_application(attempt);
  assert (select count(*) from public.application_tags)=4;
  perform public.save_tagged_application('Acme','Engineer',p_id=>next_id,p_tags=>'{}');
  assert (select count(*) from public.application_tags where application_id=attempt)=2;
  assert not exists(select from public.application_tags where application_id=next_id);
  update public.tags set name='Clients',color='green' where id=custom;
  perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
  assert not exists(select from public.tags where id=custom);
  assert not exists(select from public.application_tags);
  insert into public.tags(name,color) values ('Clients','amber');
  begin
    insert into public.tags(name,color,user_id,category) values ('Fake','blue',null,'Work');
    raise exception 'built-in forged';
  exception when insufficient_privilege then null; end;
  begin
    update public.tags set user_id = null where name = 'Clients';
    raise exception 'ownership changed';
  exception when insufficient_privilege then null; end;
  delete from public.tags where id = custom;
  assert not found;
  begin
    perform public.save_tagged_application('Other','Tester',p_status=>'applied',p_tags=>array[custom]);
    raise exception 'foreign tag accepted';
  exception when sqlstate 'PT409' then null; end;
  assert not exists(select from public.applications);
  begin
    insert into public.application_tags(application_id,tag_id)
      select attempt,id from public.tags where name='On-site';
    raise exception 'foreign parent accepted';
  exception when foreign_key_violation or insufficient_privilege then null; end;
  next_id := public.save_tagged_application('Other','Tester',p_status=>'wishlist');
  begin
    insert into public.application_tags(application_id,tag_id) values(next_id,custom);
    raise exception 'direct foreign tag assignment accepted';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
  delete from public.tags where id=custom;
  assert (select count(*) from public.application_tags)=1;
  assert (select count(*) from public.applications)=2;
end $$;
rollback;
