const {PGlite} = require('@electric-sql/pglite');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {randomUUID} = require('node:crypto');

(async () => {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users(id uuid primary key,is_anonymous boolean not null default false);
    create function auth.uid() returns uuid language sql as $$select current_setting('test.owner')::uuid$$;
    create schema nova_private; grant usage on schema nova_private to authenticated;
    create table nova_private.test_wallets(user_id uuid primary key, gems bigint not null default 0);`);
  let migration=fs.readFileSync('supabase/migrations/20261202020000_duck_launch_referrals.sql','utf8');
  // Exercise the real time boundaries with an injected database clock in this isolated fixture.
  migration=migration.replace(':= statement_timestamp()',":= current_setting('test.clock')::timestamptz");
  await db.exec(migration);
  const [a,b,c]=[randomUUID(),randomUUID(),randomUUID()];
  for (const id of [a,b,c]) await db.query('insert into auth.users(id) values($1)',[id]);
  await db.exec("set role authenticated; set test.clock='2026-12-01 17:00:00Z'");
  async function call(owner,code,claimedOwner=owner) {
    await db.query("select set_config('test.owner',$1,false)",[owner]);
    const p={owner:claimedOwner,duck_referral:true,code};
    return (await db.query('select public.nova_test_command($1,$2::jsonb) r',[code===undefined?'test_status':'test_claim',JSON.stringify(p)])).rows[0].r;
  }
  const ac=(await call(a)).referral.code, bc=(await call(b)).referral.code;
  assert.match(ac,/^[A-F0-9]{12}$/);assert.equal((await call(a)).referral.code,ac);
  assert.equal((await call(a,ac)).referral.state,'self');
  assert.equal((await call(b,'not-real')).referral.state,'invalid');
  await assert.rejects(()=>call(b,ac,c));
  assert.equal((await call(b,ac.toLowerCase())).test_gems,2000);
  assert.equal((await call(b,ac)).referral.state,'already');
  assert.equal((await call(a,bc)).referral.state,'cycle');
  assert.equal((await call(a)).test_gems,5000);
  const tx=await call(c,ac);assert.equal(tx.referral.state,'credited');
  assert.equal((await call(a)).referral.count,2);assert.equal((await call(a)).test_gems,10000);
  await db.exec("set test.clock='2027-03-01 17:00:00Z'");assert.equal((await call(a,bc)).referral.state,'closed');
  await db.exec("set test.clock='2026-12-01 16:59:59Z'");assert.equal((await call(c)).referral.state,'closed');
  await assert.rejects(()=>db.query('select * from nova_private.duck_invite_rewards'));
  await db.exec('reset role; set role anon');await assert.rejects(()=>call(a));
  await db.close();console.log('Referral awards, replay, ownership, cycle, campaign boundaries and access passed.');
})().catch(e=>{console.error(e); process.exitCode=1});
