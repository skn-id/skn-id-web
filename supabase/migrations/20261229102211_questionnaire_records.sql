create table public.questionnaire_records (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 schema_version smallint not null default 2 check(schema_version=2),
 revision integer not null default 1,
 step smallint not null check (step between 0 and 11),
 answers jsonb not null check(jsonb_typeof(answers)='object' and octet_length(answers::text)<60000),
 confirmed text[] not null default '{}',
 consent_version text not null check(consent_version='fictional-adult-v1'),
 consent_at timestamptz not null default now(),
 saved_at timestamptz not null default now(),
 submitted boolean not null default false,
 submitted_at timestamptz
);
create unique index questionnaire_one_draft on public.questionnaire_records(owner_id) where not submitted;
create index questionnaire_history on public.questionnaire_records(owner_id,saved_at desc);
alter table public.questionnaire_records enable row level security;
revoke all on public.questionnaire_records from public,anon,authenticated;
grant select, insert(step,answers,confirmed,consent_version), update(step,answers,confirmed,submitted,revision), delete on public.questionnaire_records to authenticated;
create policy q_read on public.questionnaire_records for select to authenticated using(owner_id=(select auth.uid()));
create policy q_start on public.questionnaire_records for insert to authenticated with check(owner_id=(select auth.uid()) and not submitted);
create policy q_edit on public.questionnaire_records for update to authenticated using(owner_id=(select auth.uid()) and not submitted) with check(owner_id=(select auth.uid()));
create policy q_discard on public.questionnaire_records for delete to authenticated using(owner_id=(select auth.uid()) and not submitted);

create schema if not exists skn_private;
create function skn_private.validate_questionnaire() returns trigger language plpgsql set search_path='' as $$
declare
 rules constant jsonb := $rules${"age":["Under 18","18–24","25–34","35–44","45–54","55–64","65+","Prefer not to say"],"skin":["Balanced","Dry or tight","Oily","Oily in some areas and dry in others","Irritated","Unsure","Other"],"concerns":["Acne","Pigmentation","Dark circles","Dryness","Excess oil","Visible pores","Ageing","Uneven texture","Redness","Shaving or hair removal irritation","Other","None"],"sensitive":["No reaction","Occasional irritation","Frequent irritation","Highly sensitive","Unsure","Other"],"tone":["Monk 1","Monk 2","Monk 3","Monk 4","Monk 5","Monk 6","Monk 7","Monk 8","Monk 9","Monk 10","Unsure","Prefer not to say"],"allergies":["Fragrance","Retinol","Essential oils","Skincare acids","Preservatives","Other","None","Unsure"],"health":["Skin conditions","Prescription treatments","Hormonal changes","Pregnancy or breastfeeding (if applicable)","Other","None","Prefer not to say"],"routine":["No routine","Basic routine","Moderate routine","Advanced routine","Inconsistent routine"],"sun":["Very little","Occasional","Moderate","High","Varies daily"],"budget":["Under ₹500","Under ₹1,000","Under ₹1,500","Flexible"]}$rules$;
 a jsonb := new.answers;
 k text; opts jsonb; v jsonb; arr jsonb;
 allowed text[] := array['notes'];
 exclusive constant text[] := array['None','Unsure','Prefer not to say'];
begin
 if tg_op='UPDATE' and (old.submitted or new.revision<>old.revision+1) then
   raise exception 'stale draft' using errcode='40001';
 end if;
 if new.submitted and new.step<>11 then raise exception 'review required'; end if;
 if a->>'age' in ('Under 18','Prefer not to say') then raise exception 'adult required'; end if;
 for k,opts in select * from jsonb_each(rules) loop
   if not a?k then
     if new.submitted then raise exception 'incomplete'; end if;
     continue;
   end if;
   allowed:=array_append(allowed,k);
   v:=a->k;
   if k in ('allergies','concerns','health') then
     if jsonb_typeof(v)<>'array' then raise exception 'invalid selection'; end if;
     arr:=v;
   else
     if jsonb_typeof(v)<>'string' then raise exception 'invalid option'; end if;
     arr:=jsonb_build_array(v);
   end if;
   if not opts @> arr or (new.submitted and jsonb_array_length(arr)=0)
      or (jsonb_array_length(arr)>1 and arr ?| exclusive)
      or jsonb_array_length(arr)<>(select count(distinct value) from jsonb_array_elements(arr))
   then raise exception 'invalid choices'; end if;
   if arr?'Other' then
     allowed:=array_append(allowed,k||'Other');
     if new.submitted and k<>'health' and coalesce(a->>(k||'Other'),'') !~ '[^[:space:]]' then raise exception 'description required'; end if;
   end if;
 end loop;
 if a?'concerns' and not (a->'concerns'?'None') then allowed:=allowed||array['concernNotes']; end if;
 if a?'allergies' and not (a->'allergies'?'None') then allowed:=allowed||array['allergyNotes']; end if;
 if a?'sensitive' then allowed:=allowed||array['reactions']; end if;
 if a?'routine' then allowed:=allowed||array['products']; end if;
 if a->'health'?'Skin conditions' then allowed:=allowed||array['conditions']; end if;
 if a->'health'?'Prescription treatments' then allowed:=allowed||array['treatment']; end if;
 if a->'health' ?| array['Hormonal changes','Pregnancy or breastfeeding (if applicable)'] then allowed:=allowed||array['healthNotes']; end if;
 if (a-allowed)<>'{}'::jsonb or exists(select from jsonb_each(a) e where not rules?e.key and (jsonb_typeof(e.value)<>'string' or length(a->>e.key)>2000)) then raise exception 'invalid field'; end if;
 if cardinality(new.confirmed)>6 or new.confirmed && exclusive or not coalesce(a->'allergies','[]') @> to_jsonb(new.confirmed) or cardinality(new.confirmed)<>(select count(distinct x) from unnest(new.confirmed) x) then raise exception 'invalid allergy'; end if;
 new.saved_at:=now();
 if new.submitted then new.submitted_at:=now(); end if;
 return new;
end $$;
revoke all on function skn_private.validate_questionnaire() from public,anon,authenticated;
create trigger validate_record before insert or update on public.questionnaire_records for each row execute function skn_private.validate_questionnaire();
