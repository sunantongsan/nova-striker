const {PGlite} = require('@electric-sql/pglite');
const assert = require('node:assert/strict');
const fs = require('node:fs');

(async () => {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql as $$
      select current_setting('request.jwt.claim.sub')::uuid $$;
    create schema nova_private; grant usage on schema nova_private to authenticated;
    create table nova_private.test_wallets(user_id uuid primary key, gems bigint not null default 0);
    create function nova_private.test_command(text,jsonb) returns jsonb language sql as $$select '"menus"'::jsonb$$;
    create function nova_private.save418(jsonb) returns jsonb language sql as $$select '"save"'::jsonb$$;
  `);
  await db.exec(fs.readFileSync('supabase/migrations/20261130140000_duck_base_spend.sql','utf8'));
  await db.exec(fs.readFileSync('supabase/migrations/20261130160000_duck_device_budgets.sql','utf8'));
  const owner='00000000-0000-4000-8000-000000000001', other='00000000-0000-4000-8000-000000000002';
  await db.query('insert into auth.users values ($1),($2)',[owner,other]);
  await db.query('insert into nova_private.test_wallets values ($1,9343160)',[owner]);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);
  await db.exec('set role authenticated');
  async function command(action,payload) {
    return (await db.query('select public.nova_test_command($1,$2::jsonb) r',[action,JSON.stringify(payload)])).rows[0].r;
  }
  const req={owner,amount:264,purpose:'fill',request_id:other,duck_spend:true};
  const paid=await command('test_claim',req);
  assert.equal(paid.test_gems,9342896);assert.equal(paid.duck_spend.paid,true);
  assert.deepEqual(await command('test_claim',req),paid);
  await assert.rejects(()=>command('test_claim',{...req,amount:263}),/details changed/);
  await assert.rejects(()=>command('test_claim',{...req,owner:other}),/Invalid/);
  await assert.rejects(()=>command('test_claim',{...req,amount:-3}),/Invalid/);
  const declined={...req,request_id:owner,amount:9343160};
  assert.equal((await command('test_claim',declined)).duck_spend.paid,false);
  assert.equal((await command('test_claim',declined)).test_gems,9342896);
  assert.equal(await command('test_status',{}),'menus');
  assert.equal(await command('test_status',{save418:'get'}),'save');
  const reserve = {duck_budget:true,owner,id:owner,op:'reserve',amount:1000,spent:0};
  const budget = args => command('test_claim',{...reserve,...args});
  const original = paid.test_gems;
  assert.equal((await budget({})).test_gems,original-1000);
  assert.equal((await budget({})).test_gems,original-1000);
  await assert.rejects(()=>budget({amount:950}),/changed/);
  await assert.rejects(()=>budget({owner:other}),/Invalid/);
  await assert.rejects(()=>budget({op:'return',spent:1001}),/Invalid/);
  assert.equal((await budget({op:'sync',spent:244})).budget.spent,244);
  assert.equal((await budget({op:'sync',spent:100})).budget.spent,244);
  const returned = await budget({op:'return',spent:559});
  assert.equal(returned.test_gems,original-559);
  assert.equal(returned.budget.closed,true);
  assert.deepEqual(await budget({op:'return',spent:559}),returned);
  assert.deepEqual(await budget({}),returned);
  await assert.rejects(()=>command('test_status',reserve),/Invalid Duck budget action/);
  await db.exec('reset role');
  await db.query('update nova_private.test_wallets set gems=1 where user_id=$1',[owner]);
  await db.exec('set role authenticated');
  assert.equal((await budget({id:other})).budget.denied,true);
  await db.exec('reset role');
  await db.query('update nova_private.test_wallets set gems=2000 where user_id=$1',[owner]);
  await db.exec('set role authenticated');
  assert.equal((await budget({id:other})).budget.denied,true);
  await assert.rejects(()=>budget({id:other,op:'return'}),/Invalid/);
  await db.exec('reset role; set role anon');
  await assert.rejects(()=>command('test_claim',req),/permission denied/);
  await assert.rejects(()=>budget({}),/permission denied/);
  await db.close();
  console.log('Passed balance, receipt replay, wrong owner, invalid amount, insufficient funds and existing routes.');
})().catch(e=>{console.error(e); process.exitCode=1;});
