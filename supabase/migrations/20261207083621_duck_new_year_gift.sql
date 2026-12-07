-- Freeze the opening instant at activation so previous registrations stay ineligible.
create table nova_private.duck_new_year_2027 (
  singleton boolean primary key default true check (singleton),
  starts_at timestamptz not null default statement_timestamp()
);
alter table nova_private.duck_new_year_2027 enable row level security;
revoke all on nova_private.duck_new_year_2027 from public, anon, authenticated;
insert into nova_private.duck_new_year_2027 default values;

alter table nova_private.test_wallets add column duck_new_year_2027_at timestamptz;

create or replace function nova_private.duck_link_bonus(payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  me uuid := auth.uid();
  joined_at timestamptz;
  claimed_at timestamptz := statement_timestamp();
  ends_at constant timestamptz := '2027-02-01 00:00:00+07';
  gift integer := 0;
  balance bigint;
  granted boolean;
  received_at timestamptz;
begin
  select created_at into joined_at from auth.users
    where id=me and not coalesce(is_anonymous,false);
  if not found or payload->>'owner' is distinct from me::text then
    raise exception 'Duck account required';
  end if;
  if claimed_at < ends_at and exists (
    select 1 from nova_private.duck_new_year_2027
    where joined_at >= starts_at and joined_at <= claimed_at
  ) then gift := 2027; end if;

  insert into nova_private.test_wallets(user_id) values(me) on conflict do nothing;
  -- The existing first-link flag guards both credits, even across simultaneous devices.
  update nova_private.test_wallets
    set gems=gems+1000+gift, duck_link_claimed=true,
        duck_new_year_2027_at=case when gift > 0 then claimed_at end
    where user_id=me and not duck_link_claimed returning gems, duck_new_year_2027_at into balance, received_at;
  granted := found;
  if not granted then
    gift := 0;
    select gems, duck_new_year_2027_at into strict balance, received_at from nova_private.test_wallets where user_id=me;
  end if;
  return jsonb_build_object('owner',me,'test_gems',balance,'duck_linked',true,
                            'granted',granted,'new_year_gift',gift,'new_year_received',received_at is not null);
end $$;
