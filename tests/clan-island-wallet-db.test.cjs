'use strict';
// Synthetic PostgreSQL via PGlite; uses real staged functions and grants,
// no production credentials or actual player records.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {PGlite}=require('@electric-sql/pglite');
test('SQL ledger proof is authenticated and retry credits exactly once',async()=>{
 const db=new PGlite();
 try{
  await db.exec(`create role anon;create role authenticated;create role service_role;
    create schema auth;create schema nova_private;
    create table auth.users(id uuid primary key,is_anonymous boolean default false);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create table nova_private.test_wallets(user_id uuid primary key references auth.users(id),gems integer not null default 0);
    insert into auth.users values('11111111-2222-4333-8444-555555555555',false),('22222222-2222-4333-8444-555555555555',false),('33333333-2222-4333-8444-555555555555',true);`);
  await db.exec(fs.readFileSync(path.join(__dirname,'../backend/drafts/duck_island_wallet.sql'),'utf8'));
  const owner='11111111-2222-4333-8444-555555555555',other='22222222-2222-4333-8444-555555555555',challenge='a'.repeat(64),rid='aaaaaaaa-2222-4333-8444-555555555555',war='bbbbbbbb-2222-4333-8444-555555555555';
  const proof=()=>db.query('select public.duck_island_bind_proof($1) v',[challenge]);
  const deliver=(id=rid,amount=300)=>db.query('select public.duck_island_deliver_reward($1,$2,$3,$4,$5,$6) v',[id,war,owner,amount,1,null]);
  await db.exec("set role authenticated;select set_config('request.jwt.claim.sub','"+owner+"',false);");
  assert.equal((await proof()).rows[0].v.confirmed,true);
  await assert.rejects(deliver(),/permission denied/);await db.exec('reset role');
  await db.exec("set role authenticated;select set_config('request.jwt.claim.sub','"+other+"',false);");
  await assert.rejects(proof(),/proof_conflict/);await db.exec('reset role');
  await db.exec('set role service_role');
  assert.equal((await db.query('select public.duck_island_lookup_proof($1) v',[challenge])).rows[0].v.owner,owner);
  const first=(await deliver()).rows[0].v;assert.equal(first.diamondDelivered,true);assert.deepEqual((await deliver()).rows[0].v,first);
  await assert.rejects(deliver('cccccccc-2222-4333-8444-555555555555'),/reward_conflict/);
  await db.exec('reset role');
  assert.equal((await db.query('select gems from nova_private.test_wallets where user_id=$1',[owner])).rows[0].gems,300);
  assert.equal(Number((await db.query('select count(*) n from nova_private.duck_island_reward_receipts')).rows[0].n),1);
  const inbox=()=>db.query('select public.duck_island_reward_inbox() v');
  await db.exec("set role authenticated;select set_config('request.jwt.claim.sub','"+owner+"',false);");
  const items=(await inbox()).rows[0].v;assert.equal(items.length,1);assert.equal(items[0].receipt,rid);assert.equal(items[0].parts,1);
  await db.exec("select set_config('request.jwt.claim.sub','"+other+"',false);");
  assert.deepEqual((await inbox()).rows[0].v,[]);
  await db.exec("select set_config('request.jwt.claim.sub','33333333-2222-4333-8444-555555555555',false);");
  await assert.rejects(inbox(),/account_required/);
  await db.exec('reset role');await db.exec('set role anon');
  await assert.rejects(inbox(),/permission denied/);

 }finally{await db.close();}
});
