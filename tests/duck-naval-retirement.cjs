// Run: node tests/duck-naval-retirement.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../features/duck-base/native71/game.js'),'utf8');
new Function(src);
const helpers=src.slice(src.indexOf('function kitMoves('),src.indexOf('function kitWears('));
const h=new Function('HOUSE_MOVES',helpers+';return {activeTroopMoves,hasRetiredNavalMove,retireNavalDesign,planNavalRetirement,commitNavalRetirement};')([60,61,62,63,64,65,66,67,68,69]);
assert.deepEqual(h.activeTroopMoves(),[60,61,65,66,67]);
for(const id of [62,63,64,68,69])for(const len of [7,8]){
  const a=[10,13,16,4,2,id,0].concat(len===8?[11]:[]);
  const b=h.retireNavalDesign(a);
  assert.deepEqual(b,[10,13,16,4,2,60,0].concat(len===8?[11]:[]));
  assert.equal(h.retireNavalDesign(b),b);
  assert.equal(a[5],id);
}
const mixed=[10,13,16,4,2,63,66,11],tower=[0,0,19,0,0,0,50,62];
const d={maker:mixed,makers:{maker2:[10,13,16,4,0,68,69]},army:{maker:9,maker2:8},queue:[{k:'maker2',until:100}],res:{honey:9},buildings:[{kit:tower},{craft:{k:'design',p:mixed,until:987}},{craft:{k:'tower',p:tower}}]};
const snapshot=JSON.stringify(d),plan=h.planNavalRetirement(d);
assert.equal(plan.changes.length,3);
assert.equal(plan.changes[0].after[5],66);
assert.equal(JSON.stringify(d),snapshot);
assert.equal(h.planNavalRetirement({...d,playerAttack:{id:1}}).deferred,true);
assert.ok(!plan.changes.some(c=>c.before===tower));
for(const c of plan.changes)c.obj[c.key]=c.after;
assert.equal(h.planNavalRetirement(d).changes.length,0);
assert.deepEqual(d.army,{maker:9,maker2:8});
assert.equal(d.queue[0].until,100);
assert.equal(d.res.honey,9);
assert.equal(d.buildings[1].craft.until,987);
assert.deepEqual(d.buildings[0].kit,tower);
assert.deepEqual(d.buildings[2].craft.p,tower);
assert.ok(!/water:\{name:\['ทหารเรือ'/.test(src));
assert.ok(src.includes('if(hasRetiredNavalMove(a))return false;'));
console.log('PASS: naval retirement planning, stable assets, replay deferral, creation guard, JS syntax');
// Persistent-save integration fixture (fake localStorage, never production).
function storage(initial, failKey){
  const m=new Map(initial);return {getItem(k){return m.has(k)?m.get(k):null;},
    setItem(k,v){if(k===failKey)throw Error('quota');m.set(k,String(v));}};
}
const key='duckwar.save.v1.qa-player',bk=key+'.before-naval-retirement';
const legacy={v:1,maker:[10,13,16,4,0,68,69],army:{maker:42},res:{honey:1050,coin:100},makerName:'My duck',queue:[{k:'maker',until:999}],buildings:[{craft:{k:'design',p:mixed,until:987}},{kit:tower}]};
const raw=JSON.stringify(legacy),other='duckwar.save.v1.other-player';
let st=storage([[key,raw],[other,'unrelated']]);
assert.deepEqual(h.commitNavalRetirement(st,key),{status:'migrated',count:2});
const migrated=JSON.parse(st.getItem(key));
assert.deepEqual(migrated.maker,[10,13,16,4,0,60,0]);
assert.deepEqual(migrated.buildings[0].craft.p,[10,13,16,4,2,66,0,11]);
for(const field of ['army','res','makerName','queue'])assert.deepEqual(migrated[field],legacy[field]);
assert.deepEqual(migrated.buildings[1],legacy.buildings[1]);
assert.equal(migrated.buildings[0].craft.until,987);
assert.equal(st.getItem(bk),raw);
assert.equal(st.getItem(other),'unrelated');
assert.equal(h.commitNavalRetirement(st,key).status,'unchanged');
assert.equal(st.getItem(bk),raw);
for(const failed of [key,bk]){st=storage([[key,raw]],failed);assert.equal(h.commitNavalRetirement(st,key).status,'storage-error');assert.equal(st.getItem(key),raw);}
st=storage([[key,raw],[bk,'older save']]);assert.equal(h.commitNavalRetirement(st,key).status,'backup-conflict');assert.equal(st.getItem(key),raw);
st=storage([[key,JSON.stringify({...legacy,playerAttack:{id:'raid'}})]]);assert.equal(h.commitNavalRetirement(st,key).status,'deferred');assert.equal(st.getItem(bk),null);
st=storage([[key,'broken']]);assert.notEqual(h.commitNavalRetirement(st,key).status,'migrated');assert.equal(st.getItem(key),'broken');
console.log('PASS: backup before save, quota failure, conflicting backups, account isolation, idempotence and pending battle');
