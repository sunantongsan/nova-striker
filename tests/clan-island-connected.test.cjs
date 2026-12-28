'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const create=require('../features/duck-base/clan-island/connected.js');
const storage=()=>({data:new Map(),getItem(k){return this.data.get(k)||null},setItem(k,v){this.data.set(k,v)}});
test('connected client refuses a live endpoint and defaults off',()=>{
  assert.equal(create.install({location:{href:'https://play.game.example/'},RAID_SERVER:{url:'http://localhost:1234/duck-war/v1'},DUCK_ISLAND_CONNECTED_STAGE:true}),false);
  assert.equal(create.install({location:{href:'http://localhost:5000/'},RAID_SERVER:{url:'https://game.guardscan.xyz/duck-war/v1'},DUCK_ISLAND_CONNECTED_STAGE:true}),false);
  assert.equal(create.install({location:{href:'http://localhost:5000/'},RAID_SERVER:{url:'http://localhost:1234/duck-war/v1'}}),false);
});
test('lost mutation response retries original nonce and never modifies player save',async()=>{
  const db=storage(),calls=[]; db.setItem('duckwar.save.v1.player','{"army":{"fork":99},"res":{"coin":90}}');
  let lose=true;const call=async(name,payload)=>{calls.push({name,payload});if(lose){lose=false;throw Error('network lost');}return {ok:true};};
  const key='duckwar.save.v1.player.island-connected-stage.v1',client=create({call,storage:db,key,nonce:()=> 'fixed-nonce-01'});
  await assert.rejects(client.mutate('islandDonate',{k:'fork',qty:2}),/network/);
  await assert.rejects(client.mutate('islandRecall',{id:'old'}),/previous request/);
  const reloaded=create({call,storage:db,key,nonce:()=> 'fixed-nonce-02'});
  assert.deepEqual(await reloaded.retry(),{ok:true});assert.deepEqual(calls[0],calls[1]);assert.equal(reloaded.journal().op,null);
  assert.equal(db.getItem('duckwar.save.v1.player'),'{"army":{"fork":99},"res":{"coin":90}}');
});
test('battle start, save/restart, finish retry and pending polling are isolated',async()=>{
  const db=storage(),calls=[];let first=true,accepted=0,stage=0;
  const ticket={id:'battle-1',battle:{islandWar:1,army:{fork:3},field:{map:13}},remaining:180000};
  const call=async(name,payload)=>{calls.push({name,payload});
    if(name==='islandWarStart'){if(first){first=false;throw Error('lost ticket');}return ticket;}
    if(name==='islandWarFinish'){
      if(stage++===0){accepted++;throw Error('lost finish response');}
      if(stage===2){assert.equal(payload.id,ticket.id);assert.equal(payload.events.length,1);return {pending:true};}
      assert.deepEqual(payload,{id:ticket.id});return {points:40,breakdown:{structures:40,hq:0,towers:0,guards:0},verified:true};
    }throw Error(name);};
  const mk=()=>create({call,storage:db,key:'only-island',nonce:()=> 'battle-nonce'});let c=mk();
  await assert.rejects(c.mutate('islandWarStart',{army:{fork:3}}),/lost ticket/);c=mk();await c.retry();
  assert.deepEqual(calls[0],calls[1]);c.record([{t:1,k:'fork',x:1,y:2}],10);c=mk();
  assert.equal(c.journal().battle.ticks,10);await assert.rejects(c.finish(),/lost finish/);
  c=mk();assert.deepEqual(await c.finish(),{pending:true});assert.equal(c.journal().battle.submitted,true);
  c=mk();assert.equal((await c.finish()).points,40);assert.equal(c.journal().battle,null);assert.equal(accepted,1);
  assert.equal((await c.finish()).points,40);assert.equal(calls.length,5);
});
test('simultaneous mutations cannot race and account-specific journal is isolated',async()=>{
  const db=storage();let resolve;const call=()=>new Promise(r=>{resolve=r});
  const a=create({call,storage:db,key:'A',nonce:()=> 'nonce-001'}),b=create({call,storage:db,key:'B',nonce:()=> 'nonce-002'});
  const pending=a.mutate('islandWithdraw',{k:'fork',qty:1,purpose:'attack'});
  await assert.rejects(a.mutate('islandWithdraw',{k:'fork',qty:1,purpose:'defense'}),/progress/);
  assert.equal(b.journal().op,null);resolve({id:'loan'});await pending;
});

test('lost request remains in journal until server atomically resolves cancellation',async()=>{
  const db=storage(),calls=[];let attempt=0;
  const client=create({storage:db,key:'cancel-test',nonce:()=> 'fixed-cancel-01',call:async(name,payload)=>{
    calls.push({name,payload});if(attempt++<2)throw Error('network lost');return {committed:true,result:{ok:true}};
  }});
  await assert.rejects(client.mutate('islandDonate',{k:'fork',qty:5}),/network/);
  await assert.rejects(client.discard(),/network/);
  assert.equal(client.journal().op.payload.nonce,'fixed-cancel-01');
  assert.deepEqual(await client.discard(),{committed:true,result:{ok:true}});
  assert.deepEqual(calls[1],calls[2]);assert.equal(client.journal().op,null);
});
test('account link sends only server challenge, no client asserted owner or wallet balances',async()=>{
  const challenge='a'.repeat(64),calls=[];
  const client=create({storage:storage(),key:'link-test',nonce:()=> 'unused',call:async(n,p)=>{
    calls.push([n,p]);return n==='islandLinkChallenge'?{challenge,expires:Date.now()+60000}:{linked:true};
  }});
  const proved=[];assert.deepEqual(await client.link(async c=>proved.push(c)),{linked:true});assert.deepEqual(proved,[challenge]);
  assert.deepEqual(calls,[['islandLinkChallenge',{}],['islandLinkComplete',{challenge}]]);
});
