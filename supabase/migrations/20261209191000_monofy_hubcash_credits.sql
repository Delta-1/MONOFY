begin;
alter table public.monofy_app_users add column if not exists credits integer not null default 0;
create table if not exists public.monofy_credit_orders (
 id uuid primary key,
 subject text not null references public.monofy_app_users(subject),
 amount_cents integer not null check(amount_cents between 100 and 1000000),
 credits integer not null check(credits between 1 and 100000),
 app_id text not null, account_id text not null,
 charge_id text unique,
 status text not null default 'pending' check(status in ('pending','credited','refunded')),
 created_at timestamptz not null default now()
);
create index if not exists monofy_credit_orders_pending on public.monofy_credit_orders(subject,created_at desc) where status='pending';
create table if not exists public.monofy_credit_debts (
 subject text primary key references public.monofy_app_users(subject),
 owed bigint not null check(owed>=0)
);
create table if not exists public.monofy_credit_jobs (
 id uuid primary key,
 subject text not null references public.monofy_app_users(subject),
 cost integer not null check(cost between 1 and 100000),
 state text not null default 'reserved' check(state in ('reserved','earned','returned')),
 created_at timestamptz not null default now()
);
create index if not exists monofy_credit_jobs_pending on public.monofy_credit_jobs(subject,created_at) where state='reserved';
alter table public.monofy_credit_orders enable row level security;
alter table public.monofy_credit_debts enable row level security;
alter table public.monofy_credit_jobs enable row level security;
revoke all on public.monofy_credit_orders,public.monofy_credit_debts,public.monofy_credit_jobs from public,anon,authenticated;
grant select,insert,update on public.monofy_credit_orders,public.monofy_credit_debts,public.monofy_credit_jobs to service_role;

create or replace function public.monofy_start_credit_order(p_order uuid,p_subject text,p_amount integer,p_credits integer,p_app text,p_account text)
returns jsonb language plpgsql security invoker set search_path='' as $f$
declare existing uuid;
begin
 perform 1 from public.monofy_app_users where subject=p_subject for update;
 if not found then return jsonb_build_object('status','invalid');end if;
 select id into existing from public.monofy_credit_orders where id=p_order and subject=p_subject;
 if existing is not null then return jsonb_build_object('status','recover','id',existing);end if;
 select id into existing from public.monofy_credit_orders where subject=p_subject and status='pending' and created_at>now()-interval '45 minutes' order by created_at desc limit 1;
 if existing is not null then return jsonb_build_object('status','recover','id',existing);end if;
 insert into public.monofy_credit_orders(id,subject,amount_cents,credits,app_id,account_id)
 values(p_order,p_subject,p_amount,p_credits,p_app,p_account);
 return jsonb_build_object('status','create','id',p_order);
end;$f$;
create or replace function public.monofy_bind_credit_charge(p_order uuid,p_charge text)
returns boolean language plpgsql security invoker set search_path='' as $f$
begin
 update public.monofy_credit_orders set charge_id=p_charge where id=p_order and (charge_id is null or charge_id=p_charge);
 return found;
end;$f$;
create or replace function public.monofy_apply_credit_order(p_order uuid,p_charge text,p_state text)
returns jsonb language plpgsql security invoker set search_path='' as $f$
declare o public.monofy_credit_orders%rowtype; available integer; debt bigint; offset_amount integer;
begin
 select * into o from public.monofy_credit_orders where id=p_order for update;
 if not found or (o.charge_id is not null and o.charge_id<>p_charge) or p_state not in ('paid','refunded') then
  return jsonb_build_object('status','invalid');
 end if;
 if o.status='refunded' or (o.status='credited' and p_state='paid') then return jsonb_build_object('status',o.status);end if;
 select credits into available from public.monofy_app_users where subject=o.subject for update;
 select owed into debt from public.monofy_credit_debts where subject=o.subject;
 debt:=coalesce(debt,0);
 if p_state='paid' then
  offset_amount:=least(debt,o.credits)::integer;
  update public.monofy_app_users set credits=credits+o.credits-offset_amount where subject=o.subject;
  update public.monofy_credit_debts set owed=owed-offset_amount where subject=o.subject;
  update public.monofy_credit_orders set charge_id=p_charge,status='credited' where id=o.id;
  return jsonb_build_object('status','credited');
 end if;
 if o.status='credited' then
  update public.monofy_app_users set credits=greatest(0,credits-o.credits) where subject=o.subject;
  insert into public.monofy_credit_debts(subject,owed) values(o.subject,debt+greatest(0,o.credits-available))
   on conflict(subject) do update set owed=excluded.owed;
 end if;
 update public.monofy_credit_orders set charge_id=p_charge,status='refunded' where id=o.id;
 return jsonb_build_object('status','refunded');
end;$f$;
create or replace function public.monofy_reserve_credit_job(p_job uuid,p_subject text,p_cost integer)
returns jsonb language plpgsql security invoker set search_path='' as $f$
declare available integer; refunds integer;
begin
 select credits into available from public.monofy_app_users where subject=p_subject for update;
 if not found or p_cost not between 1 and 100000 then return jsonb_build_object('status','invalid');end if;
 with recovered as (
  update public.monofy_credit_jobs set state='returned' where subject=p_subject and state='reserved' and created_at<now()-interval '15 minutes' returning cost
 ) select coalesce(sum(cost),0) into refunds from recovered;
 if refunds>0 then
  update public.monofy_app_users set credits=credits+refunds where subject=p_subject returning credits into available;
 end if;
 if exists(select 1 from public.monofy_credit_jobs where id=p_job) then return jsonb_build_object('status','duplicate');end if;
 if available<p_cost then return jsonb_build_object('status','insufficient','credits',available);end if;
 insert into public.monofy_credit_jobs(id,subject,cost) values(p_job,p_subject,p_cost) on conflict(id) do nothing;
 if not found then return jsonb_build_object('status','duplicate');end if;
 update public.monofy_app_users set credits=credits-p_cost where subject=p_subject;
 return jsonb_build_object('status','reserved');
end;$f$;
create or replace function public.monofy_settle_credit_job(p_job uuid,p_subject text,p_success boolean)
returns boolean language plpgsql security invoker set search_path='' as $f$
declare amount integer;
begin
 perform 1 from public.monofy_app_users where subject=p_subject for update;
 update public.monofy_credit_jobs set state=case when p_success then 'earned' else 'returned' end
  where id=p_job and subject=p_subject and state='reserved' returning cost into amount;
 if not found then return exists(select 1 from public.monofy_credit_jobs where id=p_job and subject=p_subject and state=case when p_success then 'earned' else 'returned' end);end if;
 if not p_success then update public.monofy_app_users set credits=credits+amount where subject=p_subject;end if;
 return true;
end;$f$;
revoke all on function public.monofy_start_credit_order(uuid,text,integer,integer,text,text), public.monofy_bind_credit_charge(uuid,text), public.monofy_apply_credit_order(uuid,text,text), public.monofy_reserve_credit_job(uuid,text,integer), public.monofy_settle_credit_job(uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.monofy_start_credit_order(uuid,text,integer,integer,text,text), public.monofy_bind_credit_charge(uuid,text), public.monofy_apply_credit_order(uuid,text,text), public.monofy_reserve_credit_job(uuid,text,integer), public.monofy_settle_credit_job(uuid,text,boolean) to service_role;
commit;
