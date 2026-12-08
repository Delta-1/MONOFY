begin;
-- Keep the common ledger, daily global limit, minute ceilings, lock and lease
-- semantics. A verified owner may use up to 40 total admissions through voice.
-- Existing text callers keep the unprivileged 12/day admission behavior.
create or replace function public.monofy_app_admit_ai_voice(p_subject text,p_request uuid,p_owner_email text) returns text
language plpgsql security invoker set search_path='' as $f$
declare
  current_min timestamptz := date_trunc('minute',now(),'UTC');
  current_day timestamptz := date_trunc('day',now(),'UTC');
  account_daily_limit integer := 12;
begin
 if p_subject is null or p_subject !~ '^[a-f0-9]{64}$' or p_request is null then return 'invalid'; end if;
 perform pg_advisory_xact_lock(1377209708,1);
 -- The application supplies this value only from its validated server-side owner
 -- configuration, and only after verifying its signed owner session.
 if p_owner_email is not null and length(p_owner_email) between 3 and 254
    and exists (select from public.monofy_app_users u
      where u.subject=p_subject and lower(btrim(u.email))=p_owner_email)
 then account_daily_limit := 40; end if;
 delete from public.monofy_app_ai_leases where expires_at <= now();
 delete from public.monofy_app_ai_usage where bucket < current_day - interval '2 days';
 if exists (select from public.monofy_app_ai_usage
   where (bucket=current_day and kind='day' and ((subject='all' and used>=80) or (subject=p_subject and used>=account_daily_limit)))
      or (bucket=current_min and kind='min' and ((subject='all' and used>=10) or (subject=p_subject and used>=3))))
 then return 'quota'; end if;
 if (select count(*) from public.monofy_app_ai_leases)>=3 then return 'busy'; end if;
 insert into public.monofy_app_ai_leases values(p_request,now()+interval '45s');
 insert into public.monofy_app_ai_usage(bucket,kind,subject,used) values
  (current_day,'day','all',1),(current_day,'day',p_subject,1),(current_min,'min','all',1),(current_min,'min',p_subject,1)
 on conflict(bucket,kind,subject) do update set used=monofy_app_ai_usage.used+1;
 return 'accepted';
end;$f$;
revoke all on function public.monofy_app_admit_ai_voice(text,uuid,text) from public,anon,authenticated;
grant execute on function public.monofy_app_admit_ai_voice(text,uuid,text) to service_role;

create or replace function public.monofy_app_admit_ai(p_subject text,p_request uuid) returns text
language sql security invoker set search_path='' as $f$
 select public.monofy_app_admit_ai_voice(p_subject,p_request,null::text);
$f$;
revoke all on function public.monofy_app_admit_ai(text,uuid) from public,anon,authenticated;
grant execute on function public.monofy_app_admit_ai(text,uuid) to service_role;
commit;
