-- Three calendar months starting December 2 in the game's home time zone.
create table nova_private.duck_invite_codes (
  owner uuid primary key references auth.users(id) on delete cascade,
  code text not null unique
);
create table nova_private.duck_invite_rewards (
  invitee uuid primary key references auth.users(id) on delete cascade,
  inviter uuid not null check (inviter <> invitee),
  awarded_at timestamptz not null default now()
);
create index duck_invite_rewards_by_inviter on nova_private.duck_invite_rewards(inviter);
alter table nova_private.duck_invite_codes enable row level security;
alter table nova_private.duck_invite_rewards enable row level security;
revoke all on nova_private.duck_invite_codes, nova_private.duck_invite_rewards from public,anon,authenticated;

create function nova_private.duck_launch_referral(action text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  me uuid := auth.uid();
  starts constant timestamptz := '2026-12-02 00:00+07';
  ends constant timestamptz := '2027-03-02 00:00+07';
  now_at timestamptz := statement_timestamp();
  entered text := upper(btrim(payload->>'code'));
  my_code text;
  sponsor uuid;
  previous uuid;
  balance bigint;
  outcome text := 'status';
begin
  if me is null or payload->>'owner' is distinct from me::text or not exists
    (select 1 from auth.users where id=me and not coalesce(is_anonymous,false)) then
    raise exception 'Duck account required';
  end if;
  if action not in ('test_status','test_claim') or action is null then raise exception 'Invalid referral action'; end if;
  if now_at < starts or now_at >= ends then return jsonb_build_object('owner',me,'referral',jsonb_build_object('state','closed')); end if;

  select code into my_code from nova_private.duck_invite_codes where owner=me;
  while my_code is null loop
    insert into nova_private.duck_invite_codes(owner,code)
      values(me,upper(left(replace(gen_random_uuid()::text,'-',''),12))) on conflict do nothing;
    select code into my_code from nova_private.duck_invite_codes where owner=me;
  end loop;

  if action='test_claim' then
    -- Only redemptions are serialized, so simultaneous/cyclic claims cannot mint twice.
    perform pg_advisory_xact_lock(20261202,5000);
    select inviter into previous from nova_private.duck_invite_rewards where invitee=me;
    select owner into sponsor from nova_private.duck_invite_codes where code=entered;
    if previous is not null then outcome := 'already';
    elsif sponsor is null then outcome := 'invalid';
    elsif sponsor=me then outcome := 'self';
    elsif exists (with recursive parents(id) as (
      values(sponsor) union select r.inviter from nova_private.duck_invite_rewards r join parents p on r.invitee=p.id
    ) select 1 from parents where id=me) then outcome := 'cycle';
    else
      insert into nova_private.duck_invite_rewards(invitee,inviter) values(me,sponsor);
      insert into nova_private.test_wallets(user_id,gems) values(me,2000),(sponsor,5000)
        on conflict(user_id) do update set gems=nova_private.test_wallets.gems+excluded.gems;
      outcome := 'credited';
    end if;
  end if;
  select gems into balance from nova_private.test_wallets where user_id=me;
  return jsonb_build_object('owner',me,'test_gems',coalesce(balance,0),'referral',jsonb_build_object(
    'state',outcome,'code',my_code,'ends',ends,'count',(select count(*) from nova_private.duck_invite_rewards where inviter=me),
    'redeemed',exists(select 1 from nova_private.duck_invite_rewards where invitee=me)));
end $$;
revoke all on function nova_private.duck_launch_referral(text,jsonb) from public,anon;
grant execute on function nova_private.duck_launch_referral(text,jsonb) to authenticated;

create or replace function public.nova_test_command(action text,payload jsonb default '{}'::jsonb)
returns jsonb language plpgsql set search_path='' as $$
begin
  if payload ? 'duck_referral' then return nova_private.duck_launch_referral(action,payload); end if;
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
