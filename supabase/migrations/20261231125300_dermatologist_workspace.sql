-- Local development migration. Do not deploy until clinical, privacy and role provisioning approval.
-- Existing review events and reports remain immutable. All new clinical decisions identify the verified reviewer.
create table skn_private.derma_profiles (
 user_id uuid primary key references skn_private.review_staff(user_id) on delete cascade,
 details jsonb not null,
 state text not null default 'pending' check(state in ('pending','verified','returned')),
 revision integer not null default 1,
 verified_by uuid references auth.users on delete set null,
 verified_at timestamptz,
 verification_note text not null default '',
 updated_at timestamptz not null default now()
);
create table skn_private.derma_templates (
 id bigint generated always as identity primary key,
 reviewer uuid not null references skn_private.review_staff(user_id) on delete cascade,
 title text not null check(length(trim(title)) between 1 and 80),
 body text not null check(length(trim(body)) between 1 and 2000),
 updated_at timestamptz not null default now()
);
create table skn_private.derma_drafts (
 case_id uuid references skn_private.review_cases(id) on delete cascade,
 reviewer uuid references skn_private.review_staff(user_id) on delete cascade,
 case_revision integer not null,
 draft_revision integer not null default 1,
 content jsonb not null,
 updated_at timestamptz not null default now(),
 primary key(case_id,reviewer)
);
create table skn_private.derma_decisions (
 case_id uuid primary key references skn_private.review_cases(id) on delete cascade,
 revision integer not null,
 outcome text not null check(outcome in ('approved','referred')),
 report jsonb,
 signer jsonb not null,
 at_time timestamptz not null default now()
);
alter table skn_private.derma_profiles enable row level security;
alter table skn_private.derma_templates enable row level security;
alter table skn_private.derma_drafts enable row level security;
alter table skn_private.derma_decisions enable row level security;
revoke all on skn_private.derma_profiles,skn_private.derma_templates,skn_private.derma_drafts,skn_private.derma_decisions from public,anon,authenticated;

-- Preserve the existing workflow, but put the credential and data-access gate in front of every operation.
alter function skn_private.review_action(text,uuid,integer,text,uuid,text[]) rename to review_action_legacy;
revoke all on function skn_private.review_action_legacy(text,uuid,integer,text,uuid,text[]) from public,anon,authenticated;

create function skn_private.review_action(op text,sid uuid,rev integer,msg text,target_id uuid,omit text[])
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 uid uuid:=auth.uid();
 staff text;
 page_no integer;
 filter_state text;
 search_term text:='';
 verified boolean;
 result jsonb;
 c skn_private.review_cases;
 p skn_private.derma_profiles;
begin
 if uid is null or op is null then raise exception 'sign in required'; end if;
 select kind into staff from skn_private.review_staff where user_id=uid and enabled for share;
 select * into p from skn_private.derma_profiles where user_id=uid for share;
 verified:=coalesce(p.state='verified',false);
 if op='queue' then
   if staff is null then return jsonb_build_object('role','none'); end if;
   page_no:=greatest(coalesce(rev,0),0);
   if page_no>100000 then raise exception 'invalid page'; end if;
   filter_state:=coalesce(msg,'all');
   if left(filter_state,1)='{' then
     search_term:=trim(coalesce((msg::jsonb)->>'search',''));
     filter_state:=coalesce((msg::jsonb)->>'filter','all');
     if length(search_term)>80 then raise exception 'invalid search'; end if;
   end if;
   if filter_state not in ('all','assigned','waiting','completed','pending') then raise exception 'invalid filter'; end if;
   return jsonb_build_object('role',staff,
    'profile',case when staff='reviewer' and p.user_id is not null then to_jsonb(p)-'verified_by' end,
    'templates',case when staff='reviewer' and verified then coalesce((
      select jsonb_agg(jsonb_build_object('id',t.id,'title',t.title,'body',t.body,'updated_at',t.updated_at) order by t.title)
      from skn_private.derma_templates t where t.reviewer=uid),'[]'::jsonb) end,
    'counts',case when staff='reviewer' and verified then (
      select jsonb_build_object('assigned',count(*) filter(where state='assigned'),
       'waiting',count(*) filter(where state='waiting'),
       'completed',count(*) filter(where state='completed'),
       'overdue',count(*) filter(where state='assigned' and changed_at<now()-interval '24 hours'))
      from skn_private.review_cases where reviewer=uid and owner_id<>uid
    ) end,
    'page',page_no,
    'total',case when staff='admin' or verified then (select count(*) from skn_private.review_cases rc where rc.state<>'withdrawn' and rc.owner_id<>uid and (staff='admin' or rc.reviewer=uid) and (filter_state='all' or rc.state=filter_state) and (search_term='' or strpos(lower(rc.id::text),lower(search_term))>0 or
       (staff='reviewer' and exists(select from public.profiles pr where pr.user_id=rc.owner_id and strpos(lower(pr.display_name),lower(search_term))>0)))) else 0 end,
    'cases',case when staff='admin' or verified then coalesce((
     select jsonb_agg(to_jsonb(t) order by case when t.state='assigned' then 0 when t.state='pending' then 1 when t.state='waiting' then 2 else 3 end,
      case when t.state in ('assigned','pending','waiting') then t.changed_at end asc nulls last,t.changed_at desc,t.id) from (
      select rc.id,rc.state,rc.revision,rc.changed_at,rc.reviewer, rc.state='assigned' and rc.changed_at<now()-interval '24 hours' as overdue,
       case when staff='reviewer' then (select display_name from public.profiles where user_id=rc.owner_id) end as patient_label,
       case when staff='reviewer' then (select q.answers->'concerns' from public.questionnaire_records q where q.id=rc.id) end as concerns,
       case when staff='reviewer' then exists(select from public.questionnaire_records q where q.id=rc.id and length(trim(coalesce(q.answers->>'notes','')))>0) end as has_note,
       case when staff='reviewer' then (select d.outcome from skn_private.derma_decisions d where d.case_id=rc.id) end as outcome
      from skn_private.review_cases rc
      where rc.state<>'withdrawn' and rc.owner_id<>uid and (staff='admin' or rc.reviewer=uid) and (filter_state='all' or rc.state=filter_state) and (search_term='' or strpos(lower(rc.id::text),lower(search_term))>0 or
       (staff='reviewer' and exists(select from public.profiles pr where pr.user_id=rc.owner_id and strpos(lower(pr.display_name),lower(search_term))>0)))
      order by case when rc.state='assigned' then 0 when rc.state='pending' then 1 when rc.state='waiting' then 2 else 3 end,case when rc.state in ('assigned','pending','waiting') then rc.changed_at end asc nulls last,rc.changed_at desc,rc.id limit 25 offset page_no*25
     ) t),'[]'::jsonb) else '[]'::jsonb end,
    'roster',case when staff='admin' then coalesce((
     select jsonb_agg(jsonb_build_object('id',s.user_id,'label',dp.details->>'full_name') order by dp.details->>'full_name')
     from skn_private.review_staff s join skn_private.derma_profiles dp on dp.user_id=s.user_id
     where s.kind='reviewer' and s.enabled and dp.state='verified'),'[]'::jsonb) end,
    'profileRequests',case when staff='admin' then coalesce((
     select jsonb_agg(to_jsonb(dp)-'verified_by' order by dp.updated_at desc)
     from skn_private.derma_profiles dp join skn_private.review_staff s on s.user_id=dp.user_id
     where s.kind='reviewer' and s.enabled),'[]'::jsonb) end);
 end if;
 if op='assign' then
   perform 1 from skn_private.review_staff where user_id=target_id and kind='reviewer' and enabled for share;
   if not found then raise exception 'invalid reviewer'; end if;
   perform 1 from skn_private.derma_profiles where user_id=target_id and state='verified' for share;
   if not found then raise exception 'reviewer credentials not verified'; end if;
 end if;
 if op in ('view','question','approve') then
   select * into c from skn_private.review_cases where id=sid for update;
   if c.id is not null and c.owner_id<>uid and staff='reviewer' and not verified then
     raise exception 'reviewer credentials not verified';
   end if;
 end if;
 -- New approvals must carry a structured plan and verified signature.
 if op='approve' then raise exception 'use signed clinical decision'; end if;
 if op='question' and position('{{' in msg)>0 then raise exception 'complete template placeholders'; end if;
 result:=skn_private.review_action_legacy(op,sid,rev,msg,target_id,omit);
 if op='view' and c.id is not null then
   result:=result||jsonb_build_object('decision',(
    select jsonb_build_object('outcome',d.outcome,'report',d.report,'signer',d.signer,'at',d.at_time)
    from skn_private.derma_decisions d where d.case_id=sid
   ));
   if staff='reviewer' and verified and c.reviewer=uid and c.owner_id<>uid and c.state<>'withdrawn' then
     result:=result||jsonb_build_object('patient_label',(select display_name from public.profiles where user_id=c.owner_id),'draft',(select to_jsonb(d)-'reviewer'-'case_id' from skn_private.derma_drafts d where d.case_id=sid and d.reviewer=uid),
       'templates',coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'title',t.title,'body',t.body,'updated_at',t.updated_at) order by t.title)
        from skn_private.derma_templates t where t.reviewer=uid),'[]'::jsonb));
   end if;
 end if;
 return result;
end $$;
revoke all on function skn_private.review_action(text,uuid,integer,text,uuid,text[]) from public,anon;
grant execute on function skn_private.review_action(text,uuid,integer,text,uuid,text[]) to authenticated;
create or replace function public.skn_review(op text,sid uuid default null,rev integer default null,msg text default null,target_id uuid default null,omit text[] default '{}')
returns jsonb language sql security invoker set search_path='' as $$
 select skn_private.review_action(op,sid,rev,msg,target_id,omit)
$$;

-- Profile and decision commands are server-validated, not merely UI gates.
create function skn_private.derma_action(op text,args jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 uid uuid:=auth.uid();
 staff text;
 p skn_private.derma_profiles;
 c skn_private.review_cases;
 d skn_private.derma_drafts;
 profile jsonb;
 key text;
 sid uuid;
 target uuid;
 v integer;
 note text;
 plan jsonb;
 payload jsonb;
 item jsonb;
 opt jsonb;
 result jsonb:='[]'::jsonb;
 candidate jsonb;
 seen_ids text[]:='{}';
 seen_categories text[]:='{}';
 outcome text;
begin
 if uid is null or op is null or jsonb_typeof(args) is distinct from 'object' then raise exception 'invalid request'; end if;
 if op='profile_save' then
   select kind into staff from skn_private.review_staff where user_id=uid and enabled for update;
 else
   select kind into staff from skn_private.review_staff where user_id=uid and enabled for share;
 end if;
 if staff is null then raise exception 'staff access required'; end if;
 if op='profile_save' and staff='reviewer' then
   profile:=args->'details';
   if jsonb_typeof(profile) is distinct from 'object' or (select count(*) from jsonb_object_keys(profile))<>8 then raise exception 'invalid profile'; end if;
   foreach key in array array['full_name','qualification','specialty','council','registration','clinic','contact','languages'] loop
     if jsonb_typeof(profile->key) is distinct from 'string' or length(trim(profile->>key)) not between 1 and 240 then raise exception 'all professional details required'; end if;
     profile:=jsonb_set(profile,array[key],to_jsonb(trim(profile->>key)));
   end loop;
   select * into p from skn_private.derma_profiles where user_id=uid for update;
   if coalesce(p.revision,0) is distinct from (args->>'revision')::int then raise exception 'stale profile'; end if;
   if p.details=profile then return jsonb_build_object('state',p.state,'revision',p.revision); end if;
   insert into skn_private.derma_profiles(user_id,details) values(uid,profile)
   on conflict(user_id) do update set details=excluded.details,state='pending',revision=derma_profiles.revision+1,
     verified_by=null,verified_at=null,verification_note='',updated_at=now()
   returning * into p;
   return jsonb_build_object('state',p.state,'revision',p.revision);
 elsif op='profile_verify' and staff='admin' then
   target:=(args->>'user_id')::uuid;
   outcome:=args->>'state';
   note:=trim(coalesce(args->>'note',''));
   if target=uid or outcome is null or outcome not in ('verified','returned') or length(note) not between 1 and 1000 then raise exception 'invalid verification'; end if;
   perform 1 from skn_private.review_staff where user_id=target and enabled and kind='reviewer' for share;
   if not found then raise exception 'invalid reviewer'; end if;
   update skn_private.derma_profiles set state=outcome,revision=revision+1,
    verified_by=case when outcome='verified' then uid end,verified_at=case when outcome='verified' then now() end,
    verification_note=note,updated_at=now()
   where user_id=target and revision=(args->>'revision')::integer returning * into p;
   if not found then raise exception 'stale profile'; end if;
   return jsonb_build_object('state',p.state,'revision',p.revision);
 end if;
 if staff<>'reviewer' then raise exception 'reviewer access required'; end if;
 select * into p from skn_private.derma_profiles where user_id=uid and state='verified' for share;
 if not found then raise exception 'reviewer credentials not verified'; end if;
 if op in ('template_save','template_update') then
   if jsonb_typeof(args->'title') is distinct from 'string' or jsonb_typeof(args->'body') is distinct from 'string'
      or length(trim(args->>'title')) not between 1 and 80 or length(trim(args->>'body')) not between 1 and 2000 or position('{{' in args->>'body')>0 then raise exception 'complete template required'; end if;
   if op='template_save' then
     if (select count(*) from skn_private.derma_templates where reviewer=uid)>=100 then raise exception 'template limit'; end if;
     insert into skn_private.derma_templates(reviewer,title,body) values(uid,trim(args->>'title'),trim(args->>'body'));
   else
     update skn_private.derma_templates set title=trim(args->>'title'),body=trim(args->>'body'),updated_at=now()
     where id=(args->>'id')::bigint and reviewer=uid and updated_at=(args->>'updated_at')::timestamptz;
     if not found then raise exception 'template unavailable or stale'; end if;
   end if;
   return jsonb_build_object('saved',true);
 elsif op='template_delete' then
   delete from skn_private.derma_templates where id=(args->>'id')::bigint and reviewer=uid;
   if not found then raise exception 'unavailable'; end if;
   return jsonb_build_object('deleted',true);
 end if;
 sid:=(args->>'sid')::uuid;
 v:=(args->>'revision')::integer;
 select * into c from skn_private.review_cases where id=sid and reviewer=uid and owner_id<>uid for update;
 if not found or c.state<>'assigned' or c.revision is distinct from v then raise exception 'unavailable or stale case'; end if;
 if op='draft_save' then
   profile:=args->'content';
   if jsonb_typeof(profile) is distinct from 'object' or length(profile::text)>30000
    or jsonb_typeof(profile->'note') is distinct from 'string' or length(profile->>'note')>2000
    or jsonb_typeof(profile->'plan') is distinct from 'array' then raise exception 'invalid draft'; end if;
   if jsonb_array_length(profile->'plan')>12 then raise exception 'invalid draft plan'; end if;
   for item in select value from jsonb_array_elements(profile->'plan') loop
     if jsonb_typeof(item) is distinct from 'object'
       or jsonb_typeof(item->'id') is distinct from 'string'
       or jsonb_typeof(item->'category') is distinct from 'string'
       or jsonb_typeof(item->'when') is distinct from 'string'
       or jsonb_typeof(item->'how') is distinct from 'string' or length(item->>'how')>1000
       or jsonb_typeof(item->'precaution') is distinct from 'string' or length(item->>'precaution')>1000
     then raise exception 'invalid draft step'; end if;
   end loop;
   select * into d from skn_private.derma_drafts where case_id=sid and reviewer=uid for update;
   if coalesce(d.draft_revision,0) is distinct from (args->>'draft_revision')::integer then raise exception 'stale draft'; end if;
   insert into skn_private.derma_drafts(case_id,reviewer,case_revision,content) values(sid,uid,v,profile)
   on conflict(case_id,reviewer) do update set case_revision=excluded.case_revision,content=excluded.content,
    draft_revision=derma_drafts.draft_revision+1,updated_at=now() returning * into d;
   return jsonb_build_object('draft_revision',d.draft_revision,'saved',true);
 end if;
 if op not in ('approve','refer') then raise exception 'invalid operation'; end if;
 select * into d from skn_private.derma_drafts where case_id=sid and reviewer=uid for update;
 if coalesce(d.draft_revision,0) is distinct from (args->>'draft_revision')::integer then raise exception 'stale draft'; end if;
 note:=trim(args->>'note');
 if jsonb_typeof(args->'note') is distinct from 'string' or length(note) not between 1 and 2000 or position('{{' in note)>0 then raise exception 'personalised note required'; end if;
 select report into payload from public.preview_reports where submission_id=sid;
 if not found then raise exception 'report unavailable'; end if;
 if op='approve' then
   if payload->'holds' is distinct from '[]'::jsonb then raise exception 'review hold'; end if;
   plan:=args->'plan';
   if jsonb_typeof(plan) is distinct from 'array' then raise exception 'invalid plan'; end if;
   if jsonb_array_length(plan) not between 1 and 12 then raise exception 'empty or invalid plan'; end if;
   candidate:=coalesce(payload->'alternatives',(payload->'AM')||(payload->'PM'));
   for item in select value from jsonb_array_elements(plan) loop
     select x into opt from jsonb_array_elements(candidate) x where x->>'id'=item->>'id' limit 1;
     if not found or opt->>'category' is null or item->>'id'=any(seen_ids) or opt->>'category'=any(seen_categories)
      or coalesce(item->>'when','') not in ('AM','PM','AM/PM')
      or (opt->>'category'='Sunscreen' and item->>'when'<>'AM')
      or jsonb_typeof(item->'how') is distinct from 'string' or length(trim(item->>'how')) not between 1 and 1000
      or position('{{' in item->>'how')>0
      or jsonb_typeof(item->'precaution') is distinct from 'string' or length(item->>'precaution')>1000 or position('{{' in item->>'precaution')>0
      then raise exception 'invalid routine step'; end if;
     seen_ids:=array_append(seen_ids,item->>'id'); seen_categories:=array_append(seen_categories,opt->>'category');
     result:=result||jsonb_build_array((opt-'approved'-'times')||jsonb_build_object('approved',true,'when',item->>'when','how',trim(item->>'how'),'precaution',trim(item->>'precaution')));
   end loop;
   payload:=jsonb_build_object('summary',note,'AM',coalesce((select jsonb_agg(x order by ord) from jsonb_array_elements(result) with ordinality t(x,ord) where x->>'when' in ('AM','AM/PM')),'[]'::jsonb),
     'PM',coalesce((select jsonb_agg(x order by ord) from jsonb_array_elements(result) with ordinality t(x,ord) where x->>'when' in ('PM','AM/PM')),'[]'::jsonb));
 else payload:=null; end if;
 update skn_private.review_cases set state='completed',revision=revision+1,changed_at=now() where id=sid returning * into c;
 insert into skn_private.review_events(case_id,revision,actor,action,note) values(sid,c.revision,uid,op,note);
 insert into skn_private.derma_decisions(case_id,revision,outcome,report,signer)
 values(sid,c.revision,case when op='approve' then 'approved' else 'referred' end,payload,p.details||jsonb_build_object('verified_at',p.verified_at));
 delete from skn_private.derma_drafts where case_id=sid;
 return jsonb_build_object('state','completed','revision',c.revision);
end $$;
revoke all on function skn_private.derma_action(text,jsonb) from public,anon;
grant execute on function skn_private.derma_action(text,jsonb) to authenticated;
create function public.skn_derma(op text,args jsonb default '{}')
returns jsonb language sql security invoker set search_path='' as $$
 select skn_private.derma_action(op,args)
$$;
revoke all on function public.skn_derma(text,jsonb) from public,anon;
grant execute on function public.skn_derma(text,jsonb) to authenticated;

-- Keep the tracker consistent with the signed plan; referrals never masquerade as approvals.
create or replace function skn_private.tracker_action(op text,chosen date,rev bigint,args jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 uid uuid:=auth.uid();
 today date:=(now() at time zone 'Asia/Kolkata')::date;
 d date:=coalesce(chosen,today);
 start_month date:=date_trunc('month',d)::date;
 version_no bigint;
 plan jsonb; payload jsonb; removed text[];
 sid uuid; token text:=args->>'key'; entry jsonb;
 logrow skn_private.tracker_days; source_id uuid;
begin
 if uid is null or op is null or d>today or d<date '2000-01-01' then raise exception 'invalid request'; end if;
 if op<>'read' then
   if chosen is null or (op not in ('journal','save','unsave') and d<>today) then raise exception 'invalid day'; end if;
   insert into skn_private.tracker_state(owner_id) values(uid) on conflict do nothing;
 end if;
 select revision into version_no from skn_private.tracker_state where owner_id=uid for update;
 version_no:=coalesce(version_no,0);
 if op<>'read' and rev is distinct from version_no then raise exception 'stale tracker'; end if;
 select steps,source into plan,source_id from skn_private.tracker_plans where owner_id=uid and starts<=d order by starts desc limit 1;
 plan:=coalesce(plan,'[]'::jsonb);
 if op='apply' then
   sid:=(args->>'id')::uuid;
   select report into payload from public.preview_reports where owner_id=uid and submission_id=sid;
   if payload->'holds' is distinct from '[]'::jsonb then raise exception 'routine unavailable'; end if;
   perform 1 from skn_private.review_cases where id=sid for share;
   if exists(select from skn_private.derma_decisions where case_id=sid and outcome='referred') then raise exception 'clinical referral'; end if;
   if exists(select from skn_private.derma_decisions where case_id=sid and outcome='approved') then
     select report into payload from skn_private.derma_decisions where case_id=sid and outcome='approved';
   else
     select e.removed into removed from skn_private.review_events e where e.case_id=sid and e.action='approve';
   end if;
   select jsonb_agg(jsonb_build_object('key',period||'/'||(item->>'id'),'period',period,
      'name',concat_ws(' ',item->>'brand',item->>'name'),'how',item->>'how','category',item->>'category') order by period,ord)
   into plan from unnest(array['AM','PM']) period
   cross join lateral jsonb_array_elements(payload->period) with ordinality as p(item,ord)
   where not ((item->>'id')=any(coalesce(removed,'{}')));
   if plan is null then raise exception 'empty plan'; end if;
   if exists(select from skn_private.tracker_days where owner_id=uid and day=d and cardinality(done)>0) then raise exception 'completed steps exist'; end if;
   source_id:=sid;
 elsif op in ('alternate','daily','check','uncheck') then
   if op<>'uncheck' and exists(select from skn_private.derma_decisions where case_id=source_id and outcome='referred') then raise exception 'clinical referral'; end if;
   select x into entry from jsonb_array_elements(plan) x where x->>'key'=token;
   if entry is null then raise exception 'invalid step'; end if;
   if op in ('alternate','daily') then
     select jsonb_agg(case when x->>'key'<>token then x when op='daily' then x-'anchor'
       else x||jsonb_build_object('anchor',d) end order by ord) into plan from jsonb_array_elements(plan) with ordinality p(x,ord);
   else
     if (d-(entry->>'anchor')::date)%2<>0 then raise exception 'rest day'; end if;
     insert into skn_private.tracker_days(owner_id,day) values(uid,d) on conflict do nothing;
     update skn_private.tracker_days set done=case when op='check' then array_append(array_remove(done,token),token)
        else array_remove(done,token) end where owner_id=uid and day=d;
   end if;
 elsif op='journal' then
   if coalesce(args->>'feeling','?') not in ('','Comfortable','Dry','Oily','Irritated','Other')
    or jsonb_typeof(args->'notes') is distinct from 'string' or length(args->>'notes')>2000 then raise exception 'invalid check-in'; end if;
   insert into skn_private.tracker_days(owner_id,day,feeling,notes) values(uid,d,args->>'feeling',args->>'notes')
   on conflict(owner_id,day) do update set feeling=excluded.feeling,notes=excluded.notes;
 elsif op='save' then
   insert into skn_private.tracker_saved values(uid,'preview-1',(args->>'id')::int) on conflict do nothing;
 elsif op='unsave' then
   delete from skn_private.tracker_saved where owner_id=uid and release='preview-1' and product_id=(args->>'id')::int;
 elsif op<>'read' then raise exception 'invalid operation';
 end if;
 if op in ('apply','alternate','daily') then
   insert into skn_private.tracker_plans values(uid,d,source_id,plan)
   on conflict(owner_id,starts) do update set steps=excluded.steps,source=excluded.source;
 end if;
 if op<>'read' then
   update skn_private.tracker_state set revision=revision+1 where owner_id=uid returning revision into version_no;
 end if;
 select * into logrow from skn_private.tracker_days where owner_id=uid and day=d;
 return jsonb_build_object('revision',version_no,'today',today,'day',d,'steps',plan,
 'clinical_referral',exists(select from skn_private.derma_decisions where case_id=source_id and outcome='referred'),
 'done',coalesce(logrow.done,'{}'),'notes',coalesce(logrow.notes,''),'feeling',coalesce(logrow.feeling,''),
 'saved',coalesce((select jsonb_agg(product_id order by product_id) from skn_private.tracker_saved where owner_id=uid and release='preview-1'),'[]'::jsonb),
 'days',(select jsonb_agg(jsonb_build_object('date',dt,'completed',coalesce(cardinality(l.done),0),
    'journal',coalesce(l.notes<>'' or l.feeling<>'',false),
    'due',(select count(*) from jsonb_array_elements(p.steps) t where not (t?'anchor') or (dt-(t->>'anchor')::date)%2=0)) order by dt)
    from (select start_month+i as dt from generate_series(0,least(today,(start_month+interval '1 month - 1 day')::date)-start_month) i) dates
    left join skn_private.tracker_days l on l.owner_id=uid and l.day=dt
    left join lateral (select steps from skn_private.tracker_plans where owner_id=uid and starts<=dt order by starts desc limit 1) p on true));
end $$;
