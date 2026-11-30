-- A player explicitly moves a limited amount from the shared wallet into a base.
-- Only a server-recorded allocation can be returned to the shared wallet.
create table nova_private.duck_device_budgets (
  owner uuid not null references auth.users(id) on delete cascade,
  id uuid not null,
  amount integer not null check (amount between 1 and 10000),
  spent integer not null default 0 check (spent between 0 and amount),
  denied boolean not null default false,
  closed boolean not null default false,
  primary key(owner,id)
);
alter table nova_private.duck_device_budgets enable row level security;
revoke all on nova_private.duck_device_budgets from public,anon,authenticated;

create function nova_private.duck_device_budget(payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  token uuid := (payload->>'id')::uuid;
  op text := payload->>'op';
  amount_requested integer := (payload->>'amount')::integer;
  used integer := (payload->>'spent')::integer;
  balance bigint;
  b nova_private.duck_device_budgets%rowtype;
begin
  if uid is null or uid::text is distinct from payload->>'owner' or token is null
     or op is null or op not in ('reserve','sync','return') or used is null or used<0 then
    raise exception 'Invalid Duck budget request';
  end if;
  insert into nova_private.test_wallets(user_id) values(uid) on conflict do nothing;
  select gems into strict balance from nova_private.test_wallets where user_id=uid for update;
  select * into b from nova_private.duck_device_budgets where owner=uid and id=token;
  if op='reserve' then
    if used<>0 or amount_requested is null or amount_requested not between 1 and 10000 then raise exception 'Invalid Duck budget amount'; end if;
    if b.id is null then
      insert into nova_private.duck_device_budgets(owner,id,amount,denied)
        values(uid,token,amount_requested,balance<amount_requested) returning * into b;
      if not b.denied then
        update nova_private.test_wallets set gems=gems-b.amount where user_id=uid returning gems into balance;
      end if;
    elsif b.amount<>amount_requested then raise exception 'Duck budget amount changed';
    end if;
    if b.denied then
      return jsonb_build_object('owner',uid,'test_gems',balance,'budget',jsonb_build_object('id',token,'denied',true));
    end if;
  else
    if b.id is null or b.denied or used>b.amount then raise exception 'Invalid Duck budget settlement'; end if;
    if not b.closed and (used>b.spent or op='return') then
      update nova_private.duck_device_budgets set spent=greatest(spent,used),closed=(op='return')
        where owner=uid and id=token returning * into b;
      if b.closed then
        update nova_private.test_wallets set gems=gems+b.amount-b.spent where user_id=uid returning gems into balance;
      end if;
    end if;
  end if;
  return jsonb_build_object('owner',uid,'test_gems',balance,'budget',jsonb_build_object(
    'id',b.id,'amount',b.amount,'spent',b.spent,'closed',b.closed));
end $$;
revoke all on function nova_private.duck_device_budget(jsonb) from public,anon;
grant execute on function nova_private.duck_device_budget(jsonb) to authenticated;

create or replace function public.nova_test_command(action text,payload jsonb default '{}'::jsonb)
returns jsonb language plpgsql set search_path='' as $$
begin
  if payload ? 'duck_budget' then
    if action is distinct from 'test_claim' then raise exception 'Invalid Duck budget action'; end if;
    return nova_private.duck_device_budget(payload);
  end if;
  if payload ? 'duck_spend' then
    if action is distinct from 'test_claim' then raise exception 'Invalid Duck base action'; end if;
    return nova_private.duck_base_spend(payload);
  end if;
  if payload ? 'save418' then return nova_private.save418(payload); end if;
  return nova_private.test_command(action,payload);
end $$;
revoke all on function public.nova_test_command(text,jsonb) from public,anon;
grant execute on function public.nova_test_command(text,jsonb) to authenticated,service_role;
