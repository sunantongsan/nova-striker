const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../features/duck-base/clan-island/rules.js');
const E=require('../backend/duck-clan-island.cjs');
const now=Date.UTC(2026,11,28,9),catalog={fork:1,sling:1,balloon:5,fan:30};
const people=(id)=>[1,2,3].map((i)=>({id:id+i,role:i===1?'leader':'member',hq:5}));
const mk=(id='a',level=1,stock={fork:60,balloon:4})=>E.clan({id,level,members:people(id),stock,honey:100000});
const targets=[{id:'s1',category:'structures'},{id:'s2',category:'structures'},{id:'hq',category:'hq'},{id:'t1',category:'towers'},{id:'t2',category:'towers'},{id:'g',category:'guards'}];
const match=(a=mk(),b=mk('b'))=>E.match(a,b,now,a.members.map(m=>m.id),b.members.map(m=>m.id),targets,targets);
test('all fifteen levels match the approved limits',()=>{
  const expected=[1,1,1,2,2,2,3,3,3,4,4,4,5,5,6];
  expected.forEach((v,i)=>{const x=R.limits(i+1);assert.equal(x.withdrawals,v);assert.equal(x.housing,Math.min(80,v*20));assert.equal(x.bodyCap,80);assert.equal(x.attacks,Math.ceil((i+1)/5)+1)});
  assert.throws(()=>R.limits(16));
});
test('stock donation requires trained stock; weighted cap, no replay debit',()=>{
  const c=mk(),d=E.donate(c,'a1','donate-01',{balloon:2},{balloon:2},catalog);
  assert.equal(E.available(c,catalog,now,'a1').stock,80);
  assert.equal(E.available(d.state,catalog,now,'a1').stock,90);assert.equal(d.replayed,false);
  const same=E.donate(d.state,'a1','donate-01',{balloon:2},{balloon:0},catalog);assert.equal(same.replayed,true);assert.equal(same.state.stock.balloon,6);
  assert.throws(()=>E.donate(d.state,'a1','donate-02',{fan:1},{fan:1},catalog),/full/);
  assert.throws(()=>E.donate(c,'a2','donate-03',{fork:1},{fork:0},catalog),/trained/);
  assert.throws(()=>E.donate(c,'outside','donate-04',{fork:1},{fork:1},catalog),/member/);
});
test('daily attack and defense withdrawals share limit; next UTC day resets',()=>{
  let c=mk();const w=E.withdraw(c,'a1','withdraw-1','attack',{fork:20},now,catalog);c=w.state;
  assert.equal(E.available(c,catalog,now,'a1').remaining,0);
  assert.throws(()=>E.withdraw(c,'a1','withdraw-2','defense',{fork:1},now,catalog),/daily/);
  assert.equal(E.available(c,catalog,now+R.DAY,'a1').remaining,1);
  assert.throws(()=>E.withdraw(c,'a1','withdraw-3','attack',{fork:1},now+R.DAY,catalog),/existing/);
  assert.throws(()=>E.withdraw(c,'a2','withdraw-4','defense',{balloon:4,fork:1},now,catalog),/housing/);
  assert.equal(E.available(c,catalog,now,'a2').remaining,1);
});
test('reserve blocks depletion across simultaneous members; return survivors once',()=>{
  let c=mk();
  c=E.withdraw(c,'a1','withdraw-1','attack',{fork:20},now,catalog).state;
  c=E.withdraw(c,'a2','withdraw-2','defense',{fork:20},now,catalog).state;
  assert.throws(()=>E.withdraw(c,'a3','withdraw-3','attack',{balloon:4},now,catalog),/reserved/);
  c=E.closeAssignment(c,'withdraw-1',{fork:7},catalog);assert.equal(c.stock.fork,27);
  assert.equal(E.closeAssignment(c,'withdraw-1',{fork:7},catalog).stock.fork,27);
  assert.throws(()=>E.closeAssignment(c,'withdraw-2',{fork:21},catalog),/survivors/);
});
test('honey contributions and officer upgrades are atomic proposals with replay marker',()=>{
  const c=mk();assert.throws(()=>E.upgrade(c,'a2','upgrade-1'),/officer/);
  const d=E.giveHoney(c,'a1','give-001',500,500);assert.equal(d.state.honey,100500);
  assert.equal(E.giveHoney(d.state,'a1','give-001',500,0).replayed,true);
  const n=E.upgrade(d.state,'a1','upgrade-1');assert.equal(n.state.level,2);assert.equal(n.state.honey,90500);
});
test('scoring is disjoint, capped, and rejects unknown or duplicate snapshot IDs',()=>{
  assert.equal(R.score(targets,targets.map(t=>t.id)).total,100);
  assert.equal(R.score(targets,['s1','hq','t1','g','g']).total,70);
  assert.throws(()=>R.score(targets,['fake']),/unknown/);
  assert.throws(()=>R.score([...targets,targets[0]],[]),/snapshot/);
});
test('match requires equal locked roster, strength, tiers and complete targets',()=>{
  const a=mk(),b=mk('b');
  assert.equal(match(a,b).cap,2);
  assert.throws(()=>E.match(a,b,now,['a1','a1','a2'],['b1','b2','b3'],targets,targets),/duplicate/);
  assert.throws(()=>match(a,mk('b',6)),/tier/);
  b.members.forEach(m=>m.hq=15);assert.throws(()=>match(a,b),/strength/);
});
test('two three-day windows and rest day',()=>{
  assert.equal(R.windowAt(now).end-R.windowAt(now).start,3*R.DAY);
  assert.equal(R.windowAt(now+3*R.DAY).start-R.windowAt(now).start,3*R.DAY);
  assert.equal(R.windowAt(now+6*R.DAY),null);
});
test('same attack receipt replay, membership lock, expired receipt and daily limit',()=>{
  let w=match(),x=E.begin(w,'a','a1','attack01',now);w=x.state;
  assert.throws(()=>E.begin(w,'a','a3','attack01',now),/conflict/);
  assert.throws(()=>E.begin(w,'a','wrong','attack02',now),/roster/);
  assert.throws(()=>E.begin(w,'a','a1','attack02',now),/active/);
  assert.throws(()=>E.complete(w,'attack01',{attackId:'attack01',actor:'a1',destroyed:['hq']},now+9*60000),/expired/);
  w=E.complete(w,'attack01',{attackId:'attack01',actor:'a1',destroyed:['hq']},now+60000);
  assert.equal(E.total(w,'a'),30);
  w=E.complete(w,'attack01',{attackId:'attack01',actor:'a1',destroyed:targets.map(t=>t.id)},now+60000);assert.equal(E.total(w,'a'),30);
  w=E.begin(w,'a','a1','attack02',now+60000).state;
  w=E.complete(w,'attack02',{attackId:'attack02',actor:'a1',destroyed:['s1']},now+120000);
  assert.throws(()=>E.begin(w,'a','a1','attack03',now+120000),/daily/);
  assert.equal(E.begin(w,'a','a1','attack04',now+R.DAY).attack.day,R.day(now)+1);
});
test('end-only reward is single claim; no reward for absent members',()=>{
  let w=match();w=E.begin(w,'a','a1','attack01',now).state;
  w=E.complete(w,'attack01',{attackId:'attack01',actor:'a1',destroyed:['hq']},now+60000);
  assert.throws(()=>E.claim(w,'a','a1',now),/active/);
  assert.throws(()=>E.claim(w,'a','a2',w.end),/completed/);
  const c=E.claim(w,'a','a1',w.end);assert.deepEqual(c.reward,{diamonds:300,parts:1,blueprints:1});
  assert.equal(E.claim(c.state,'a','a1',w.end).replayed,true);
});
