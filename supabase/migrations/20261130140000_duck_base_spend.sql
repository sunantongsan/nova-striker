-- The Android host sends its existing authenticated test-command RPC. Base purchases
-- may only debit the caller's wallet. A replay returns the original decision.
create table nova_private.duck_base_spends (
  owner uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  purpose text not null,
  amount bigint not null check (amount > 0),
  paid boolean not null,
  created_at timestamptz not null default now(),
  primary key(owner, request_id)
);
alter table nova_private.duck_base_spends enable row level security;
revoke all on nova_private.duck_base_spends from public, anon, authenticated;

create function nova_private.duck_base_spend(payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  nonce uuid := (payload->>'request_id')::uuid;
  cost bigint := (payload->>'amount')::bigint;
  purpose text := payload->>'purpose';
  balance bigint;
  receipt nova_private.duck_base_spends%rowtype;
begin
  if uid is null or uid::text is distinct from payload->>'owner' or nonce is null
     or cost is null or cost <= 0 or purpose is null
     or purpose not in ('fill','building','training','hero') then
    raise exception 'Invalid Duck base purchase';
  end if;
  insert into nova_private.test_wallets(user_id) values(uid) on conflict do nothing;
  select gems into strict balance from nova_private.test_wallets where user_id=uid for update;
  select * into receipt from nova_private.duck_base_spends where owner=uid and request_id=nonce;
  if found then
    if receipt.amount<>cost or receipt.purpose<>purpose then raise exception 'Purchase details changed'; end if;
  else
    insert into nova_private.duck_base_spends(owner,request_id,purpose,amount,paid)
      values(uid,nonce,purpose,cost,balance>=cost) returning * into receipt;
    if receipt.paid then
      update nova_private.test_wallets set gems=gems-cost where user_id=uid returning gems into balance;
    end if;
  end if;
  return jsonb_build_object('owner',uid,'test_gems',balance,'duck_spend',jsonb_build_object(
    'id',nonce,'purpose',purpose,'amount',cost,'paid',receipt.paid));
end $$;
revoke all on function nova_private.duck_base_spend(jsonb) from public,anon;
grant execute on function nova_private.duck_base_spend(jsonb) to authenticated;

-- Preserve the existing dispatcher including all unrelated save and service commands.
create or replace function public.nova_test_command(action text,payload jsonb default '{}'::jsonb)
returns jsonb language plpgsql set search_path='' as $$
begin
  if payload ? 'duck_spend' then
    if action is distinct from 'test_claim' then raise exception 'Invalid Duck base action'; end if;
    return nova_private.duck_base_spend(payload);
  end if;
  if payload ? 'save418' then return nova_private.save418(payload); end if;
  return nova_private.test_command(action,payload);
end $$;
revoke all on function public.nova_test_command(text,jsonb) from public,anon;
grant execute on function public.nova_test_command(text,jsonb) to authenticated,service_role;
