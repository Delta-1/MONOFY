begin;
create table if not exists public.monofy_app_users(
 subject text primary key check(subject ~ '^[0-9a-f]{64}$'),
 email text not null check(length(email) between 3 and 254),
 display_name text not null default '' check(length(display_name)<=100),
 last_seen_at timestamptz not null default now()
);
create index if not exists monofy_app_users_seen_idx on public.monofy_app_users(last_seen_at desc,subject);
create table if not exists public.monofy_app_ai(
 id smallint primary key check(id=1),
 enabled boolean not null default false,
 model text not null,
 key_ciphertext text not null,
 updated_at timestamptz not null default now()
);
create table if not exists public.monofy_app_ai_usage(
 bucket timestamptz not null,kind text not null,subject text not null,used integer not null check(used>0),
 primary key(bucket,kind,subject)
);
create table if not exists public.monofy_app_ai_leases(
 request_id uuid primary key, expires_at timestamptz not null
);
alter table public.monofy_app_users enable row level security;
alter table public.monofy_app_ai enable row level security;
alter table public.monofy_app_ai_usage enable row level security;
alter table public.monofy_app_ai_leases enable row level security;
revoke all on public.monofy_app_users,public.monofy_app_ai,public.monofy_app_ai_usage,public.monofy_app_ai_leases from public,anon,authenticated;
grant select,insert,update,delete on public.monofy_app_users,public.monofy_app_ai,public.monofy_app_ai_usage,public.monofy_app_ai_leases to service_role;
create or replace function public.monofy_app_admit_ai(p_subject text,p_request uuid) returns text
language plpgsql security invoker set search_path='' as $f$
declare
  current_min timestamptz := date_trunc('minute',now(),'UTC');
  current_day timestamptz := date_trunc('day',now(),'UTC');
begin
 if p_subject is null or p_subject !~ '^[a-f0-9]{64}$' or p_request is null then return 'invalid'; end if;
 perform pg_advisory_xact_lock(1377209708,1);
 delete from public.monofy_app_ai_leases where expires_at <= now();
 delete from public.monofy_app_ai_usage where bucket < current_day - interval '2 days';
 if exists (select from public.monofy_app_ai_usage
   where (bucket=current_day and kind='day' and ((subject='all' and used>=80) or (subject=p_subject and used>=12)))
      or (bucket=current_min and kind='min' and ((subject='all' and used>=10) or (subject=p_subject and used>=3))))
 then return 'quota'; end if;
 if (select count(*) from public.monofy_app_ai_leases)>=3 then return 'busy'; end if;
 insert into public.monofy_app_ai_leases values(p_request,now()+interval '45s');
 insert into public.monofy_app_ai_usage(bucket,kind,subject,used) values
  (current_day,'day','all',1),(current_day,'day',p_subject,1),(current_min,'min','all',1),(current_min,'min',p_subject,1)
 on conflict(bucket,kind,subject) do update set used=monofy_app_ai_usage.used+1;
 return 'accepted';
end;$f$;
revoke all on function public.monofy_app_admit_ai(text,uuid) from public,anon,authenticated;
grant execute on function public.monofy_app_admit_ai(text,uuid) to service_role;
commit;
