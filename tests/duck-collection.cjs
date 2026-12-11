const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('features/duck-base/game.js','utf8');
const collection = source.slice(source.indexOf('function producerBoostUntil('),source.indexOf('function canPay('));
const hour=3600000;
let time=0, saved, writable=true;
const pump={k:'pump',lv:1,boost:hour}, juice={k:'juice',lv:0,up:{to:1,until:hour}};
const state={t:0,buildings:[pump,juice],res:{honey:97.5,veggie:0},queue:[]};
const fx=[];
const ctx={
  D:state,B:{pump:{make:'honey'},juice:{make:'veggie'}},BOOST_FACTOR:3,
  now:()=>time,rate:b=>b.lv*10,capacity:()=>100,duckText:s=>s,
  writeSave(){if(writable) saved=JSON.stringify(state);return writable;},
  updateTankMarker(){},baseChanged(){},tankPosition(){},finishFitness(){},hud(){},toast(){},buzz(){},sfx(){},builtFx(){},
  flyResources(awards){fx.push({...awards});}
};
vm.runInNewContext(collection,ctx);
time=2*hour;
ctx.homeTick();
assert.equal(pump.stock,40);
assert.equal(juice.stock,10); // Only the interval after construction contributes.
assert.equal(state.res.honey,97.5);
time+=50*hour;ctx.homeTick();
assert.equal(pump.stock,80);
assert.ok(ctx.collectProducer(pump,true));
assert.equal(state.res.honey,100);assert.equal(pump.stock,77.5);
assert.deepEqual(fx,[{honey:3}]); // HUD increases from 97 to 100.
assert.equal(ctx.collectProducer(pump,false),false);
assert.equal(JSON.parse(saved).buildings[0].stock,pump.stock);
assert.equal(JSON.parse(saved).res.honey,100);
writable=false;
assert.equal(ctx.collectProducer(juice,false),false);assert.equal(juice.stock,80);
assert.equal(state.res.veggie,0);assert.equal(fx.length,1);
writable=true;
assert.ok(ctx.collectProducer(juice,false));assert.equal(state.res.veggie,80);
assert.equal(ctx.collectProducer(juice,true),false);
console.log('PASS Duck collection: legacy clock, boost expiry, construction, offline cap, fractional space, atomic collection and feedback.');
