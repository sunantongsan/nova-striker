-- Moderated, account-based community event. No reward is tied to store reviews.
create table nova_private.duck_ideas (
 id uuid primary key default gen_random_uuid(),
 author uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('idea','feedback')),
 title text not null check(char_length(title) between 3 and 80),
 body text not null check(char_length(body) between 15 and 1200),
 credit text not null check(char_length(credit)<=40),
 state text not null default 'pending' check(state in ('pending','open','planned','released','rejected','accepted')),
 votes integer not null default 0 check(votes>=0),
 announcement text not null default '' check(char_length(announcement)<=300),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index duck_ideas_author on nova_private.duck_ideas(author,created_at desc);
create index duck_ideas_public on nova_private.duck_ideas(state,votes desc,created_at desc) where kind='idea';
create table nova_private.duck_idea_votes (
 idea uuid references nova_private.duck_ideas(id) on delete cascade,
 voter uuid references auth.users(id) on delete cascade,
 primary key(idea,voter)
);
create table nova_private.duck_idea_rewards (
 author uuid references auth.users(id) on delete cascade,
 kind text check(kind in ('idea','feedback')),
 idea uuid references nova_private.duck_ideas(id) on delete set null,
 amount integer not null check(amount in (100,1000)),
 primary key(author,kind)
);
create table nova_private.duck_idea_reports (
 idea uuid references nova_private.duck_ideas(id) on delete cascade,
 reporter uuid references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(idea,reporter)
);
create table nova_private.duck_idea_blocks (
 blocker uuid references auth.users(id) on delete cascade,
 blocked uuid references auth.users(id) on delete cascade,
 primary key(blocker,blocked)
);
alter table nova_private.duck_ideas enable row level security;
alter table nova_private.duck_idea_votes enable row level security;
alter table nova_private.duck_idea_rewards enable row level security;
alter table nova_private.duck_idea_reports enable row level security;
alter table nova_private.duck_idea_blocks enable row level security;
revoke all on nova_private.duck_ideas,nova_private.duck_idea_votes,nova_private.duck_idea_rewards,nova_private.duck_idea_reports,nova_private.duck_idea_blocks from public,anon,authenticated;

create function nova_private.duck_build_together(action text,payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid();
 mode text:=payload->>'mode';
 k text:=payload->>'kind';
 rid uuid;
 item nova_private.duck_ideas;
 title_ text:=btrim(payload->>'title');
 body_ text:=btrim(payload->>'body');
 credit_ text:='';
 next_ text:=payload->>'state';
 note_ text:=btrim(coalesce(payload->>'announcement',''));
 admin_ boolean;
 gate jsonb;
 grant_ integer;
 outcome text:='ok';
 page_ integer:=greatest(0,least(1000,coalesce((payload->>'page')::integer,0)));
 public_ jsonb;
 mine_ jsonb;
 queue_ jsonb;
begin
 if me is null or payload->>'owner' is distinct from me::text or not exists
  (select 1 from auth.users where id=me and not coalesce(is_anonymous,false)) then
   raise exception 'Duck account required';
 end if;
 if action is distinct from 'test_status' and action is distinct from 'test_claim' then raise exception 'Invalid action'; end if;
 if mode not in ('list','submit','vote','report','block','admin','moderate') or mode is null then raise exception 'Invalid mode'; end if;
 if mode in ('submit','vote','report','block','moderate') and action<>'test_claim' then raise exception 'Invalid action'; end if;
 select exists(select 1 from nova_private.admins293 where user_id=me) into admin_;
 if mode in ('admin','moderate') then
   if not admin_ then raise exception 'Admin required'; end if;
   -- Reuse existing verified owner email + password + lockout. Never return the private dashboard.
   gate:=nova_private.admin293(jsonb_build_object('admin293','unlock','password',payload->>'password'));
   if gate ? 'error' then return jsonb_build_object('owner',me,'community',jsonb_build_object('error',gate->>'error','admin',true)); end if;
 end if;
 if mode='submit' then
   if k not in ('idea','feedback') or k is null or payload->'agreed' is distinct from 'true'::jsonb or
     title_ is null or char_length(title_) not between 3 and 80 or body_ is null or char_length(body_) not between 15 and 1200 then raise exception 'Invalid submission'; end if;
   if k='idea' and payload->'credit_ok'='true'::jsonb then
     credit_:=left(btrim(coalesce(payload->>'credit','')),40);
   end if;
   rid:=(payload->>'id')::uuid;
   if rid is null then raise exception 'Invalid submission id';end if;
   perform pg_advisory_xact_lock(hashtextextended(me::text,1000));
   select * into item from nova_private.duck_ideas where id=rid;
   if found then
      if item.author<>me or item.kind<>k or item.title<>title_ or item.body<>body_ or item.credit<>credit_ then raise exception 'Request conflict';end if;
      outcome:='submitted';
   elsif exists(select 1 from nova_private.duck_ideas where author=me and created_at>now()-interval '60 seconds') or
      (select count(*) from nova_private.duck_ideas where author=me and state='pending')>=3 then
      outcome:='slow_down';
   else
      insert into nova_private.duck_ideas(id,author,kind,title,body,credit) values(rid,me,k,title_,body_,credit_);
      outcome:='submitted';
   end if;
 elsif mode in ('vote','report','block') then
   select * into item from nova_private.duck_ideas where id=(payload->>'id')::uuid and kind='idea' and state in ('open','planned','released') for update;
   if not found or item.author=me then raise exception 'Unavailable idea'; end if;
   if mode='vote' then
     if item.state='released' then raise exception 'Voting closed';end if;
     insert into nova_private.duck_idea_votes(idea,voter) values(item.id,me) on conflict do nothing;
     if found then update nova_private.duck_ideas set votes=votes+1 where id=item.id;end if;
     outcome:='voted';
   elsif mode='report' then
     insert into nova_private.duck_idea_reports(idea,reporter) values(item.id,me) on conflict do nothing;
     outcome:='reported';
   else
     insert into nova_private.duck_idea_blocks(blocker,blocked) values(me,item.author) on conflict do nothing;
     outcome:='blocked';
   end if;
 elsif mode='moderate' then
   select * into item from nova_private.duck_ideas where id=(payload->>'id')::uuid for update;
   if not found then raise exception 'Unavailable idea';end if;
   if next_ is null or not (
     (item.kind='idea' and ((item.state='pending' and next_ in ('open','rejected')) or
       (item.state='open' and next_ in ('planned','released','rejected')) or
       (item.state='planned' and next_ in ('released','open','rejected')) or
       (item.state='released' and next_='rejected'))) or
     (item.kind='feedback' and item.state='pending' and next_ in ('accepted','rejected')) or item.state=next_
   ) then raise exception 'Invalid transition';end if;
   if next_='released' and char_length(note_) not between 3 and 300 then raise exception 'Release announcement required';end if;
   if next_ in ('open','accepted') and item.state='pending' then
     grant_:=case when item.kind='idea' then 1000 else 100 end;
     insert into nova_private.duck_idea_rewards(author,kind,idea,amount) values(item.author,item.kind,item.id,grant_) on conflict do nothing;
     if found then
       insert into nova_private.test_wallets(user_id) values(item.author) on conflict do nothing;
       update nova_private.test_wallets set gems=gems+grant_ where user_id=item.author and gems::bigint+grant_<=2147483647;
       if not found then raise exception 'Wallet limit';end if;
     end if;
   end if;
   update nova_private.duck_ideas set state=next_,announcement=case when next_='released' then note_ else announcement end,updated_at=now() where id=item.id;
   insert into nova_private.admin_audit293(actor,action,after_value) values(me,'duck_idea_moderation',jsonb_build_object('id',item.id,'before',item.state,'after',next_));
   outcome:='moderated';
 end if;
 select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into public_ from (
   select i.id,i.title,i.body,i.credit,i.state,i.votes,i.announcement,
    i.author=me own,exists(select 1 from nova_private.duck_idea_votes v where v.idea=i.id and v.voter=me) voted
   from nova_private.duck_ideas i where i.kind='idea' and i.state in ('open','planned','released')
    and not exists(select 1 from nova_private.duck_idea_blocks b where b.blocker=me and b.blocked=i.author)
   order by (i.state='released') desc, i.votes desc, i.updated_at desc,i.id limit 20 offset page_*20
 )x;
 select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into mine_ from (
   select i.id,i.title,i.kind,i.state,i.votes,i.announcement,coalesce(r.amount,0) reward
   from nova_private.duck_ideas i left join nova_private.duck_idea_rewards r on r.idea=i.id
   where i.author=me order by i.created_at desc limit 40
 )x;
 if mode in ('admin','moderate') then
   select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into queue_ from (
      select i.id,i.kind,i.title,i.body,i.credit,i.state,i.votes,i.announcement,
      (select count(*) from nova_private.duck_idea_reports r where r.idea=i.id) reports
      from nova_private.duck_ideas i where i.state not in ('rejected','accepted')
      order by (i.state='pending') desc, (select count(*) from nova_private.duck_idea_reports r where r.idea=i.id) desc,i.updated_at desc,i.id
      limit 20 offset page_*20
   )x;
 end if;
 return jsonb_build_object('owner',me,'test_gems',coalesce((select gems from nova_private.test_wallets where user_id=me),0),
 'community',jsonb_build_object('state',outcome,'admin',admin_,'ideas',public_,'mine',mine_,'queue',queue_,'page',page_,
 'idea_rewarded',exists(select 1 from nova_private.duck_idea_rewards where author=me and kind='idea'),
 'feedback_rewarded',exists(select 1 from nova_private.duck_idea_rewards where author=me and kind='feedback')));
end $$;
revoke all on function nova_private.duck_build_together(text,jsonb) from public,anon;
grant execute on function nova_private.duck_build_together(text,jsonb) to authenticated;

-- Preserve all existing request paths verbatim.
create or replace function public.nova_test_command(action text,payload jsonb default '{}'::jsonb)
returns jsonb language plpgsql set search_path='' as $$
begin
  if payload ? 'duck_community' then return nova_private.duck_build_together(action,payload); end if;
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
