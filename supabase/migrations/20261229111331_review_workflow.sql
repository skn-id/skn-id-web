-- Development records only. No roles are assigned by this migration.
create table skn_private.review_staff (
 user_id uuid primary key references auth.users on delete cascade,
 kind text not null check(kind in ('admin','reviewer')),
 label text not null check(length(trim(label)) between 1 and 100),
 enabled boolean not null default false
);
create table skn_private.review_cases (
 id uuid primary key references public.preview_reports(submission_id) on delete cascade,
 owner_id uuid not null references auth.users on delete cascade,
 reviewer uuid references auth.users on delete set null,
 state text not null default 'pending' check(state in ('pending','assigned','waiting','completed','withdrawn')),
 revision int not null default 1,
 changed_at timestamptz not null default now(),
 check (owner_id<>reviewer)
);
create index staff_cases on skn_private.review_cases(reviewer,changed_at desc);
create index own_cases on skn_private.review_cases(owner_id);
create table skn_private.review_events (
 case_id uuid references skn_private.review_cases on delete cascade,
 revision integer not null,
 actor uuid not null,
 action text not null,
 note text,
 target uuid,
 removed text[],
 at_time timestamptz not null default now(),
 primary key(case_id,revision)
);
alter table skn_private.review_cases enable row level security;
alter table skn_private.review_events enable row level security;
alter table skn_private.review_staff enable row level security;
revoke all on skn_private.review_cases,skn_private.review_events,skn_private.review_staff from public,anon,authenticated;
create function skn_private.review_action(op text,sid uuid,rev integer,msg text,target_id uuid,omit text[])
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 uid uuid:=auth.uid();
 staff text;
 c skn_private.review_cases;
 payload jsonb;
 actor_owner boolean;
 actor_reviewer boolean;
 notes jsonb;
begin
 if uid is null or op is null then raise exception 'sign in required'; end if;
 select kind into staff from skn_private.review_staff where user_id=uid and enabled for share;
 if op='queue' then
   if staff is null then return jsonb_build_object('role','none'); end if;
   return jsonb_build_object('role',staff,'cases',coalesce((
    select jsonb_agg(to_jsonb(t) order by t.changed_at desc) from (
     select id,state,revision,changed_at,reviewer from skn_private.review_cases
     where state<>'withdrawn' and owner_id<>uid and (staff='admin' or reviewer=uid)
     order by changed_at desc limit 100
    ) t),'[]'::jsonb),'roster',case when staff='admin' then coalesce((
     select jsonb_agg(jsonb_build_object('id',user_id,'label',label) order by label)
     from skn_private.review_staff where kind='reviewer' and enabled),'[]'::jsonb) end);
 end if;
 if op='request' then
   insert into skn_private.review_cases(id,owner_id)
     select submission_id,owner_id from public.preview_reports where submission_id=sid and owner_id=uid
     on conflict do nothing returning * into c;
   if not found then raise exception 'unavailable'; end if;
 else
   select * into c from skn_private.review_cases where id=sid for update;
   if not found then
     if op='view' and exists(select from public.preview_reports where submission_id=sid and owner_id=uid)
       then return jsonb_build_object('state','unrequested'); end if;
     raise exception 'unavailable';
   end if;
   actor_owner:=c.owner_id=uid;
   actor_reviewer:=coalesce(staff='reviewer' and c.reviewer=uid and c.state<>'withdrawn',false);
   if not actor_owner and not actor_reviewer and not (coalesce(staff='admin',false) and op='assign') then raise exception 'unavailable'; end if;
   if op='view' then
     select coalesce(jsonb_agg(jsonb_build_object('action',e.action,'note',e.note,'at',e.at_time,'removed',e.removed) order by e.revision),'[]'::jsonb)
       into notes from skn_private.review_events e where case_id=sid;
     return jsonb_build_object('state',c.state,'revision',c.revision,'events',notes,
       'details',case when actor_reviewer then (
         select jsonb_build_object('answers',q.answers,'confirmed',q.confirmed,'report',p.report)
         from public.questionnaire_records q join public.preview_reports p on p.submission_id=q.id where q.id=sid
       ) end);
   end if;
   if rev is distinct from c.revision then raise exception 'stale case'; end if;
   if op in ('question','reply','approve') and (msg is null or length(msg)>2000 or msg !~ '[^[:space:]]') then raise exception 'note required'; end if;
   if op='assign' and staff='admin' and not actor_owner and c.state in ('pending','assigned','waiting') then
     perform 1 from skn_private.review_staff where user_id=target_id and kind='reviewer' and enabled and user_id<>c.owner_id for share;
     if not found then raise exception 'invalid reviewer'; end if;
     c.reviewer:=target_id;
     if c.state<>'waiting' then c.state:='assigned'; end if;
   elsif op='question' and actor_reviewer and c.state='assigned' then c.state:='waiting';
   elsif op='reply' and actor_owner and c.state='waiting' then c.state:='assigned';
   elsif op='withdraw' and actor_owner and c.state in ('pending','assigned','waiting') then
     c.state:='withdrawn'; c.reviewer:=null;
   elsif op='approve' and actor_reviewer and c.state='assigned' then
     select report into payload from public.preview_reports where submission_id=sid;
     if payload->'holds' is distinct from '[]'::jsonb then raise exception 'review hold'; end if;
     if omit is null or cardinality(omit)>24 or exists(
       select from unnest(omit) x where not exists(
         select from jsonb_array_elements((payload->'AM')||(payload->'PM')) p where p->>'id'=x
       )) then raise exception 'unknown product'; end if;
     if not exists(select from jsonb_array_elements((payload->'AM')||(payload->'PM')) p where not ((p->>'id')=any(omit))) then raise exception 'empty routine'; end if;
     c.state:='completed';
   else raise exception 'unavailable'; end if;
   update skn_private.review_cases set state=c.state,reviewer=c.reviewer,revision=revision+1,changed_at=now()
     where id=sid returning * into c;
 end if;
 insert into skn_private.review_events(case_id,revision,actor,action,note,target,removed)
 values(sid,c.revision,uid,op,case when op in ('question','reply','approve') then trim(msg) end,
 case when op='assign' then target_id end,case when op='approve' then omit end);
 return jsonb_build_object('state',c.state,'revision',c.revision);
end $$;
revoke all on function skn_private.review_action(text,uuid,integer,text,uuid,text[]) from public,anon;
grant usage on schema skn_private to authenticated;
grant execute on function skn_private.review_action(text,uuid,integer,text,uuid,text[]) to authenticated;
create function public.skn_review(op text,sid uuid default null,rev integer default null,msg text default null,target_id uuid default null,omit text[] default '{}')
returns jsonb language sql security invoker set search_path='' as $$
 select skn_private.review_action(op,sid,rev,msg,target_id,omit)
$$;
revoke all on function public.skn_review(text,uuid,integer,text,uuid,text[]) from public,anon;
grant execute on function public.skn_review(text,uuid,integer,text,uuid,text[]) to authenticated;
