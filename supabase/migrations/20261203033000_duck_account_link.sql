alter table nova_private.test_wallets add column duck_link_claimed boolean not null default false;

create function nova_private.duck_link_bonus(payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  me uuid := auth.uid();
  balance bigint;
  granted boolean;
begin
  if me is null or payload->>'owner' is distinct from me::text or not exists
    (select 1 from auth.users where id=me and not coalesce(is_anonymous,false)) then
    raise exception 'Duck account required';
  end if;
  insert into nova_private.test_wallets(user_id) values(me) on conflict do nothing;
  update nova_private.test_wallets set gems=gems+1000, duck_link_claimed=true
    where user_id=me and not duck_link_claimed returning gems into balance;
  granted := found;
  if not granted then select gems into strict balance from nova_private.test_wallets where user_id=me; end if;
  return jsonb_build_object('owner',me,'test_gems',balance,'duck_linked',true,'granted',granted);
end $$;
revoke all on function nova_private.duck_link_bonus(jsonb) from public,anon;
grant execute on function nova_private.duck_link_bonus(jsonb) to authenticated;

create or replace function public.nova_test_command(action text,payload jsonb default '{}'::jsonb)
returns jsonb language plpgsql set search_path='' as $$
begin
  if payload ? 'duck_link' then
    if action is distinct from 'test_claim' then raise exception 'Invalid Duck link action'; end if;
    return nova_private.duck_link_bonus(payload);
  end if;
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
