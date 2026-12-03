const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {PGlite} = require('@electric-sql/pglite');
const {randomUUID} = require('node:crypto');

const handoff = fs.readFileSync('features/duck-base/index.html','utf8').match(/<script>\n(\/\/ Complete a guest-to-account handoff[\s\S]+?)<\/script>/)[1];
function storage() {
  const values = new Map();
  return {getItem:k=>values.get(k) ?? null, setItem:(k,v)=>values.set(k,v), removeItem:k=>values.delete(k)};
}
async function test() {
  const owner = randomUUID(), other = randomUUID(), localStorage = storage(), sessionStorage = storage();
  const NovaCloud = {accountInfo:()=>JSON.stringify({id:owner})};
  const run = ()=>vm.runInNewContext(handoff,{localStorage,sessionStorage,window:{NovaCloud},NovaCloud,console});
  const prefix='duckwar.save.v1.', guest=prefix+'guest';
  const original = JSON.stringify({v:1,name:'ฝูงเป็ด',res:{coin:249},buildings:[{id:1,lv:4}],tut:7});
  localStorage.setItem(guest,original); localStorage.setItem(guest+'.raid-device','ticket');
  run(); assert.equal(localStorage.getItem(prefix+owner),null);
  localStorage.setItem('duck.linkingGuest','1'); run(); run();
  assert.equal(localStorage.getItem(prefix+owner),original); assert.equal(localStorage.getItem(guest),null);
  assert.equal(localStorage.getItem(prefix+owner+'.raid-device'),'ticket');
  localStorage.setItem(guest,'another base'); localStorage.setItem('duck.linkingGuest','1'); run();
  assert.equal(localStorage.getItem(prefix+owner),original); assert.equal(localStorage.getItem(guest),'another base');
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth;
    create table auth.users(id uuid primary key,is_anonymous boolean default false);
    create function auth.uid() returns uuid language sql as $$select current_setting('test.owner')::uuid$$;
    create schema nova_private; grant usage on schema nova_private to authenticated;
    create table nova_private.test_wallets(user_id uuid primary key,gems bigint not null default 0);`);
  await db.exec(fs.readFileSync('supabase/migrations/20261203033000_duck_account_link.sql','utf8'));
  await db.query('insert into auth.users values($1,false),($2,true)',[owner,other]);
  await db.query('insert into nova_private.test_wallets values($1,249,false)',[owner]);
  await db.exec('set role authenticated');
  const setOwner = id=>db.query("select set_config('test.owner',$1,false)",[id]);
  const claim = async id=>(await db.query("select public.nova_test_command('test_claim',$1) as r",[JSON.stringify({duck_link:true,owner:id})])).rows[0].r;
  await setOwner(owner); assert.equal((await claim(owner)).test_gems,1249);
  assert.deepEqual(await claim(owner),{owner,test_gems:1249,duck_linked:true,granted:false});
  await assert.rejects(()=>claim(other)); await setOwner(other); await assert.rejects(()=>claim(other));
  await db.close(); console.log('Duck guest transfer, existing account, balance and replay passed.');
}
test().catch(e=>{console.error(e);process.exitCode=1;});
