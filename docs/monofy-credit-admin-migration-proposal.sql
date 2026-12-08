-- Migration proposal. Create the migration with Supabase CLI before applying.
begin;
alter table public.monofy_app_users
  add column if not exists credits integer not null default 0 check(credits between 0 and 1000000);
create table if not exists public.monofy_app_credit_adjustments(
  id bigint generated always as identity primary key,
  actor_subject text not null check(actor_subject ~ '^[0-9a-f]{64}$'),
  subject text not null check(subject ~ '^[0-9a-f]{64}$'),
  previous_balance integer not null check(previous_balance between 0 and 1000000),
  new_balance integer not null check(new_balance between 0 and 1000000),
  created_at timestamptz not null default now()
);
alter table public.monofy_app_credit_adjustments enable row level security;
revoke all on public.monofy_app_credit_adjustments from public,anon,authenticated,service_role;
grant select,insert on public.monofy_app_credit_adjustments to service_role;
revoke all on sequence public.monofy_app_credit_adjustments_id_seq from public,anon,authenticated,service_role;
grant usage on sequence public.monofy_app_credit_adjustments_id_seq to service_role;
create or replace function public.monofy_app_admin_summary()
returns jsonb language sql stable security invoker set search_path='' as $$
  select jsonb_build_object('registered',count(*),'active7d',count(*) filter(where last_seen_at >= now()-interval '7 days'))
  from public.monofy_app_users;
$$;
create or replace function public.monofy_app_set_credits(p_actor text,p_subject text,p_expected integer,p_credits integer)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare new_balance integer;
begin
  if p_actor is null or p_actor !~ '^[0-9a-f]{64}$' or p_subject is null or p_subject !~ '^[0-9a-f]{64}$'
    or p_actor=p_subject or p_expected is null or p_expected not between 0 and 1000000
    or p_credits is null or p_credits not between 0 and 1000000 then
    return jsonb_build_object('status','invalid');
  end if;
  update public.monofy_app_users set credits=p_credits
    where subject=p_subject and credits=p_expected returning credits into new_balance;
  if not found then return jsonb_build_object('status','conflict'); end if;
  if p_expected<>p_credits then
    insert into public.monofy_app_credit_adjustments(actor_subject,subject,previous_balance,new_balance)
      values(p_actor,p_subject,p_expected,p_credits);
  end if;
  return jsonb_build_object('status','saved','credits',new_balance);
end;
$$;
revoke all on function public.monofy_app_admin_summary(),public.monofy_app_set_credits(text,text,integer,integer) from public,anon,authenticated;
grant execute on function public.monofy_app_admin_summary(),public.monofy_app_set_credits(text,text,integer,integer) to service_role;
commit;
