-- Convert the retired Nova mining balance into spendable DUCK. Use the same
-- lock, integer denomination and cumulative receipt as the existing claim RPC.
do $transfer$
declare
    s record;
    finish timestamptz;
    bonus_seconds numeric;
    amount numeric;
    r record;
begin
    perform pg_advisory_xact_lock(153014, 1);
    -- Finish the outstanding legacy intervals using the mining251 reward rule.
    for s in select * from nova_private.mining_sessions251
             where settled_at < least(ends_at, now()) order by started_at for update loop
        finish := least(s.ends_at, now());
        with spans as (
            select greatest(rs.started_at, s.settled_at) as a, least(rs.ends_at, finish) as b
            from nova_private.miners251 m join nova_private.mining_sessions251 rs on rs.owner = m.owner
            where m.inviter = s.owner and rs.started_at < finish and rs.ends_at > s.settled_at
        ), events as (select a as t, 1 as d from spans union all select b, -1 from spans),
        totals as (select t, sum(d) as d from events group by t),
        steps as (select t, lead(t) over(order by t) as nxt, sum(d) over(order by t) as n from totals)
        select coalesce(sum(extract(epoch from (nxt-t)) * least(20,n)), 0)
        into bonus_seconds from steps where nxt > t;
        amount := (extract(epoch from (finish-s.settled_at)) + bonus_seconds * .15) * s.base_rate / 3600;
        update nova_private.miners251 set earned = earned + amount where owner = s.owner;
        insert into nova_private.mining_ledger251(owner,kind,amount,source) values(s.owner,'mining',amount,s.id);
        update nova_private.mining_sessions251 set settled_at = finish where id = s.id;
    end loop;
    for r in select owner, floor(earned)::bigint - credited as due from nova_private.miners251
             where floor(earned) > credited order by owner for update loop
        insert into nova_private.test_wallets(user_id) values(r.owner) on conflict do nothing;
        update nova_private.test_wallets set gems = gems + r.due where user_id = r.owner;
        update nova_private.miners251 set credited = credited + r.due where owner = r.owner;
        insert into nova_private.mining_ledger251(owner,kind,amount) values(r.owner,'duck410_legacy_transfer',r.due);
    end loop;
end $transfer$;
