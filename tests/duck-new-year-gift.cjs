const assert = require('node:assert/strict');
const fs = require('node:fs');
const {randomUUID} = require('node:crypto');
const {PGlite} = require('@electric-sql/pglite');

(async () => {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users(id uuid primary key, created_at timestamptz, is_anonymous boolean default false);
    create function auth.uid() returns uuid language sql as $$select current_setting('test.owner')::uuid$$;
    create schema nova_private; grant usage on schema nova_private to authenticated;
    create table nova_private.test_wallets(user_id uuid primary key, gems bigint not null default 0);`);
  for (const file of ['20261202020000_duck_launch_referrals','20261203033000_duck_account_link','20261207083621_duck_new_year_gift']) {
    const sql = fs.readFileSync('supabase/migrations/'+file+'.sql','utf8');
    await db.exec(sql.replaceAll(':= statement_timestamp()',":= current_setting('test.clock')::timestamptz"));
  }
  await db.exec("update nova_private.duck_new_year_2027 set starts_at='2026-12-07 09:00Z'");
  async function newUser(created, guest=false) {
    const id=randomUUID();
    await db.query('insert into auth.users values($1,$2,$3)',[id,created,guest]);
    return id;
  }
  const before=await newUser('2026-12-07 08:59:59Z'), invited=await newUser('2026-12-07 09:00Z');
  const sponsor=await newUser('2026-12-08'), late=await newUser('2027-01-31 16:00Z');
  const guest=await newUser('2026-12-09',true);
  await db.exec("set role authenticated; set test.clock='2027-01-31 16:59:59Z'");
  async function command(owner,action,payload) {
    await db.query("select set_config('test.owner',$1,false)",[owner]);
    return (await db.query('select public.nova_test_command($1,$2) r',[action,JSON.stringify({owner,...payload})])).rows[0].r;
  }
  const link = owner=>command(owner,'test_claim',{duck_link:true});
  assert.equal((await link(before)).test_gems,1000);
  await assert.rejects(()=>link(guest));
  await assert.rejects(()=>command(invited,'test_claim',{duck_link:true,owner:sponsor}));
  const code=(await command(sponsor,'test_status',{duck_referral:true})).referral.code;
  assert.equal((await command(invited,'test_claim',{duck_referral:true,code})).test_gems,2000);
  const first=await link(invited);
  assert.equal(first.new_year_gift,2027);
  assert.equal(first.test_gems,5027);
  const replay=await link(invited);
  assert.equal(replay.new_year_gift,0);
  assert.equal(replay.test_gems,5027);
  assert.equal((await link(sponsor)).test_gems,8027);
  await db.exec("set test.clock='2027-01-31 17:00:00Z'");
  assert.equal((await link(late)).test_gems,1000);
  await db.close();
  console.log('New Year gift: eligible account, existing account, cutoff, owner, guest, referral and repeat link passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
