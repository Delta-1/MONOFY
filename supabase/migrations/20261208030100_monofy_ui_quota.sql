begin;
create schema if not exists monofy_ui_private;
revoke all on schema monofy_ui_private from public, anon, authenticated;
grant usage on schema monofy_ui_private to service_role;
create table if not exists monofy_ui_private.daily_quota (
  bucket date not null,
  client text not null,
  used integer not null check (used > 0),
  primary key (bucket,client)
);
alter table monofy_ui_private.daily_quota enable row level security;
revoke all on table monofy_ui_private.daily_quota from public, anon, authenticated;
grant select, insert, update, delete on table monofy_ui_private.daily_quota to service_role;

create or replace function public.monofy_ui_admit(p_client text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  today date := (timezone('UTC',now()))::date;
  per_client int;
  total int;
begin
  if p_client is null or p_client !~ '^[0-9a-f]{64}$' then return false; end if;
  -- One lock per day keeps the global budget exact, even with parallel requests.
  perform pg_advisory_xact_lock(1377209707, today - date '2000-01-01');
  select used into total from monofy_ui_private.daily_quota where bucket=today and client='global';
  if coalesce(total,0)>=80 then return false; end if;
  select used into per_client from monofy_ui_private.daily_quota where bucket=today and client=p_client;
  if coalesce(per_client,0)>=12 then return false; end if;
  insert into monofy_ui_private.daily_quota(bucket,client,used)
    values(today,'global',1),(today,p_client,1)
    on conflict (bucket,client) do update set used=monofy_ui_private.daily_quota.used+1;
  delete from monofy_ui_private.daily_quota where bucket<today-2;
  return true;
end;
$$;
revoke all on function public.monofy_ui_admit(text) from public, anon, authenticated;
grant execute on function public.monofy_ui_admit(text) to service_role;
commit;

