create or replace function nova_private.duck_build_together(action text,payload jsonb)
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
   select i.id,i.title,i.body,case when i.state='released' then i.credit else '' end credit,i.state,i.votes,i.announcement,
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
