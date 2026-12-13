-- Nova Duck anonymous ad funnel counters (applied to production on 2026-12-13).
create table if not exists nova_private.ad_events (
  day date not null,
  device uuid not null,
  app_version integer not null,
  format text not null check (format in ('reward','banner')),
  event text not null,
  code integer not null default -1,
  n integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (day, device, app_version, format, event, code)
);
comment on table nova_private.ad_events is 'Nova Duck anonymous ad funnel counts per install per day (Bangkok). Written only via public.nova_ad_events_log.';
alter table nova_private.ad_events enable row level security;

create or replace function public.nova_ad_events_log(device uuid, app_version integer, events jsonb)
returns void language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  e jsonb; d date := (now() at time zone 'Asia/Bangkok')::date; total integer;
  dev uuid := nova_ad_events_log.device; ver integer := nova_ad_events_log.app_version;
begin
  if dev is null or ver is null or ver < 1 or ver > 100000
     or jsonb_typeof(events) <> 'array' or jsonb_array_length(events) > 40 then
    raise exception 'invalid ad events' using errcode = '22023';
  end if;
  select coalesce(sum(a.n),0) into total from nova_private.ad_events a where a.day = d and a.device = dev;
  if total > 20000 then return; end if;
  for e in select * from jsonb_array_elements(events) loop
    if (e->>'f') is null or (e->>'f') not in ('reward','banner')
       or (e->>'e') is null or (e->>'e') not in ('request','loaded','failed','show','show_failed','impression','earned','closed','tap','tap_unavailable')
       or coalesce((e->>'c')::int, -2) not between -1 and 99
       or coalesce((e->>'n')::int, 0) not between 1 and 500 then
      continue;
    end if;
    insert into nova_private.ad_events as t (day, device, app_version, format, event, code, n)
    values (d, dev, ver, e->>'f', e->>'e', (e->>'c')::int, (e->>'n')::int)
    on conflict (day, device, app_version, format, event, code)
    do update set n = least(t.n + excluded.n, 100000), updated_at = now();
  end loop;
end $$;
revoke all on function public.nova_ad_events_log(uuid, integer, jsonb) from public;
grant execute on function public.nova_ad_events_log(uuid, integer, jsonb) to anon, authenticated;

-- Daily summary: select * from nova_private.ad_funnel_daily order by day desc;
create or replace view nova_private.ad_funnel_daily as
select day, app_version, format,
  sum(n) filter (where event='request') requests,
  sum(n) filter (where event='loaded') filled,
  sum(n) filter (where event='failed') failed,
  sum(n) filter (where event='tap') taps,
  sum(n) filter (where event='tap_unavailable') taps_no_ad,
  sum(n) filter (where event='show') shows,
  sum(n) filter (where event='impression') impressions,
  sum(n) filter (where event='earned') earned,
  count(distinct device) devices
from nova_private.ad_events group by 1,2,3;
