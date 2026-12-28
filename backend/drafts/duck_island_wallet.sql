-- REVIEW ONLY. Not a migration and not connected to production.
-- Uses the same authenticated Nova wallet as the currently shipped Duck app.
-- Apply only to an isolated database with the exact existing schema and roles.
begin;
create table nova_private.duck_island_account_proofs (
 challenge text primary key check(challenge ~ '^[0-9a-f]{64}$'),
 owner uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
create table nova_private.duck_island_reward_receipts (
 receipt uuid primary key,
 war uuid not null,
 owner uuid not null references auth.users(id) on delete restrict,
 diamonds integer not null check(diamonds in (50,150,300)),
 parts integer not null check(parts between 0 and 1),
 blueprint jsonb,
 created_at timestamptz not null default now(),
 unique(war,owner),
 check((diamonds=300 and parts=1) or (diamonds<>300 and parts=0)),
 check(blueprint is null or (diamonds=300 and jsonb_typeof(blueprint)='array'))
);
-- A durable entitlement for the weapon inventory adapter, not a local item grant.
alter table nova_private.duck_island_account_proofs enable row level security;
alter table nova_private.duck_island_reward_receipts enable row level security;
revoke all on nova_private.duck_island_account_proofs,nova_private.duck_island_reward_receipts from public,anon,authenticated,service_role;

create function public.duck_island_bind_proof(p_challenge text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); prior uuid;
begin
 if me is null or p_challenge is null or p_challenge !~ '^[0-9a-f]{64}$' or not exists
 (select 1 from auth.users where id=me and not coalesce(is_anonymous,false)) then raise exception 'account_required'; end if;
 insert into nova_private.duck_island_account_proofs(challenge,owner) values(p_challenge,me) on conflict do nothing;
 select p.owner into strict prior from nova_private.duck_island_account_proofs p where p.challenge=p_challenge;
 if prior<>me then raise exception 'proof_conflict'; end if;
 return jsonb_build_object('confirmed',true);
end $$;
revoke all on function public.duck_island_bind_proof(text) from public,anon,authenticated,service_role;
grant execute on function public.duck_island_bind_proof(text) to authenticated;

create function public.duck_island_lookup_proof(p_challenge text)
returns jsonb language sql security definer set search_path='' as $$
 select jsonb_build_object('owner',p.owner) from nova_private.duck_island_account_proofs p
 where p.challenge=p_challenge and p.created_at>now()-interval '10 minutes'
$$;
revoke all on function public.duck_island_lookup_proof(text) from public,anon,authenticated,service_role;
grant execute on function public.duck_island_lookup_proof(text) to service_role;

create function public.duck_island_deliver_reward(p_receipt uuid,p_war uuid,p_owner uuid,p_diamonds integer,p_parts integer,p_blueprint jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare prior nova_private.duck_island_reward_receipts%rowtype; balance bigint;
begin
 if p_receipt is null or p_war is null or p_diamonds is null or p_parts is null or p_diamonds not in (50,150,300)
 or p_parts<>(case when p_diamonds=300 then 1 else 0 end)
 or (p_blueprint is not null and (p_diamonds<>300 or jsonb_typeof(p_blueprint)<>'array' or octet_length(p_blueprint::text)>4096))
 or not exists(select 1 from auth.users where id=p_owner and not coalesce(is_anonymous,false)) then raise exception 'invalid_reward'; end if;
 insert into nova_private.test_wallets(user_id) values(p_owner) on conflict do nothing;
 select gems into strict balance from nova_private.test_wallets where user_id=p_owner for update;
 select * into prior from nova_private.duck_island_reward_receipts where receipt=p_receipt or (war=p_war and owner=p_owner) limit 1;
 if found then
  if prior.receipt<>p_receipt or prior.war<>p_war or prior.owner<>p_owner or prior.diamonds<>p_diamonds or prior.parts<>p_parts or prior.blueprint is distinct from p_blueprint then
    raise exception 'reward_conflict';
  end if;
 else
  if balance+p_diamonds>2147483647 then raise exception 'wallet_full'; end if;
  insert into nova_private.duck_island_reward_receipts(receipt,war,owner,diamonds,parts,blueprint)
    values(p_receipt,p_war,p_owner,p_diamonds,p_parts,p_blueprint);
  update nova_private.test_wallets set gems=gems+p_diamonds where user_id=p_owner returning gems into balance;
 end if;
 return jsonb_build_object('receipt',p_receipt,'owner',p_owner,'diamondDelivered',true,'itemPending',p_parts>0 or p_blueprint is not null);
end $$;
revoke all on function public.duck_island_deliver_reward(uuid,uuid,uuid,integer,integer,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.duck_island_deliver_reward(uuid,uuid,uuid,integer,integer,jsonb) to service_role;
-- This inbox is an account-scoped view of delivered reward receipts. It
-- does not consume parts or modify a player's custom troop plans.
create function public.duck_island_reward_inbox()
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); result jsonb;
begin
 if me is null or not exists(select 1 from auth.users where id=me and not coalesce(is_anonymous,false)) then
   raise exception 'account_required';
 end if;
 select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc,r.receipt),'[]'::jsonb)
 into result from (
   select receipt,war,diamonds,parts,blueprint,created_at
   from nova_private.duck_island_reward_receipts
   where owner=me order by created_at desc,receipt limit 100
 ) r;
 return result;
end $$;
revoke all on function public.duck_island_reward_inbox() from public,anon,authenticated,service_role;
grant execute on function public.duck_island_reward_inbox() to authenticated;
commit;
