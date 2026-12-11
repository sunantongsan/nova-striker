-- Adjust future check-in quotes and grants. Existing claims and issued video receipts keep their recorded values.
do $migration$
declare
  target regprocedure;
  original text;
  updated text;
  rule record;
begin
  for rule in select * from (values
    (coalesce(to_regprocedure('nova_private.test_command_before399(text,jsonb)'),
              to_regprocedure('nova_private.test_command(text,jsonb)')),
     'amount:=case when (streak-1)%7=6 then 15 else 5 end',
     'amount:=case when (streak-1)%7=6 then 100 else 10 end'),
    ('nova_private.checkin_ad234(text,jsonb,text)'::regprocedure,
     'amount:=case when (streak-1)%7=6 then 45 else 15 end',
     'amount:=case when (streak-1)%7=6 then 300 else 30 end'),
    ('nova_private.test_command_before_mining251(text,jsonb)'::regprocedure,
     'grant_amount:=case when (streak340-1)%7=6 then 45 else 15 end',
     'grant_amount:=case when (streak340-1)%7=6 then 300 else 30 end')
  ) as rules(fn, previous, replacement)
  loop
    original := pg_get_functiondef(rule.fn);
    if original is null or strpos(original, rule.previous)=0 then
      raise exception 'Missing check-in grant in %', rule.fn;
    end if;
    execute replace(original, rule.previous, rule.replacement);
  end loop;

  target := 'nova_private.test_command_before_welcome247(text,jsonb)'::regprocedure;
  original := pg_get_functiondef(target);
  if strpos(original, '%7=6 then 15 else 5 end')=0 or strpos(original, '%7=6 then 45 else 15 end')=0 then
    raise exception 'Missing check-in quote in %', target;
  end if;
  updated := replace(original, '%7=6 then 15 else 5 end', '%7=6 then 100 else 10 end');
  execute replace(updated, '%7=6 then 45 else 15 end', '%7=6 then 300 else 30 end');
end
$migration$;
