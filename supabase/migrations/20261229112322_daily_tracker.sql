-- Only the private function can write. Identity and current day come from the server.
create table skn_private.tracker_state(
 owner_id uuid primary key references auth.users on delete cascade,
 revision bigint not null default 0
);
create table skn_private.tracker_plans(
 owner_id uuid references auth.users on delete cascade,
 starts date not null,
 source uuid not null,
 steps jsonb not null,
 primary key(owner_id,starts)
);
create table skn_private.tracker_days(
 owner_id uuid references auth.users on delete cascade,
 day date not null,
 done text[] not null default '{}',
 feeling text not null default '',
 notes text not null default '',
 primary key(owner_id,day)
);
create table skn_private.tracker_saved(
 owner_id uuid references auth.users on delete cascade,
 release text not null,
 product_id integer not null,
 primary key(owner_id,release,product_id),
 foreign key(release,product_id) references public.preview_products(release,id)
);
create index saved_variant on skn_private.tracker_saved(release,product_id);
alter table skn_private.tracker_state enable row level security;
alter table skn_private.tracker_plans enable row level security;
alter table skn_private.tracker_days enable row level security;
alter table skn_private.tracker_saved enable row level security;
revoke all on skn_private.tracker_state,skn_private.tracker_plans,skn_private.tracker_days,skn_private.tracker_saved from public,anon,authenticated;

create function skn_private.tracker_action(op text,chosen date,rev bigint,args jsonb)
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
   select e.removed into removed from skn_private.review_events e where e.case_id=sid and e.action='approve';
   select jsonb_agg(jsonb_build_object('key',period||'/'||(item->>'id'),'period',period,
      'name',concat_ws(' ',item->>'brand',item->>'name'),'how',item->>'how','category',item->>'category') order by period,ord)
   into plan from unnest(array['AM','PM']) period
   cross join lateral jsonb_array_elements(payload->period) with ordinality as p(item,ord)
   where not ((item->>'id')=any(coalesce(removed,'{}')));
   if plan is null then raise exception 'empty plan'; end if;
   if exists(select from skn_private.tracker_days where owner_id=uid and day=d and cardinality(done)>0) then raise exception 'completed steps exist'; end if;
   source_id:=sid;
 elsif op in ('alternate','daily','check','uncheck') then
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
 'done',coalesce(logrow.done,'{}'),'notes',coalesce(logrow.notes,''),'feeling',coalesce(logrow.feeling,''),
 'saved',coalesce((select jsonb_agg(product_id order by product_id) from skn_private.tracker_saved where owner_id=uid and release='preview-1'),'[]'::jsonb),
 'days',(select jsonb_agg(jsonb_build_object('date',dt,'completed',coalesce(cardinality(l.done),0),
    'journal',coalesce(l.notes<>'' or l.feeling<>'',false),
    'due',(select count(*) from jsonb_array_elements(p.steps) t where not (t?'anchor') or (dt-(t->>'anchor')::date)%2=0)) order by dt)
    from (select start_month+i as dt from generate_series(0,least(today,(start_month+interval '1 month - 1 day')::date)-start_month) i) dates
    left join skn_private.tracker_days l on l.owner_id=uid and l.day=dt
    left join lateral (select steps from skn_private.tracker_plans where owner_id=uid and starts<=dt order by starts desc limit 1) p on true));
end $$;
revoke all on function skn_private.tracker_action(text,date,bigint,jsonb) from public,anon;
grant execute on function skn_private.tracker_action(text,date,bigint,jsonb) to authenticated;
create function public.skn_tracker(op text default 'read',chosen date default null,rev bigint default null,args jsonb default '{}')
returns jsonb language sql security invoker set search_path='' as $$
 select skn_private.tracker_action(op,chosen,rev,args)
$$;
revoke all on function public.skn_tracker(text,date,bigint,jsonb) from public,anon;
grant execute on function public.skn_tracker(text,date,bigint,jsonb) to authenticated;
