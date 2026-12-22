const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('features/duck-base/game.js','utf8');
const collection = source.slice(source.indexOf('function buildingName('),source.indexOf('function specLabel('))+source.slice(source.indexOf('function producerBoostUntil('),source.indexOf('function canPay('));
const hour=3600000;
let time=0, saved, writable=true;
const pump={k:'pump',lv:1,boost:hour}, juice={k:'juice',lv:0,up:{to:1,until:hour}};
const state={t:0,buildings:[pump,juice],res:{honey:97.5,veggie:0},queue:[]};
const fx=[];
const ctx={
  D:state,B:{pump:{make:'honey'},juice:{make:'veggie'}},BOOST_FACTOR:3,
  now:()=>time,rate:b=>b.lv*10,capacity:()=>100,duckText:s=>s,
  writeSave(){if(writable) saved=JSON.stringify(state);return writable;},
  updateTankMarker(){},baseChanged(){},tankPosition(){},finishFitness(){},finishCrafts(){},giveAllianceNest(){},giveHoneyJars(){},hud(){},toast(){},buzz(){},sfx(){},builtFx(){},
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
assert.deepEqual(fx,[]); // Manual honey still responds to a tap without a flight.
assert.equal(pump.pop,time);
delete pump.pop;
assert.equal(ctx.collectProducer(pump,false),false);
assert.equal(JSON.parse(saved).buildings[0].stock,pump.stock);
assert.equal(JSON.parse(saved).res.honey,100);
writable=false;
assert.equal(ctx.collectProducer(juice,false),false);assert.equal(juice.stock,80);
assert.equal(state.res.veggie,0);assert.equal(fx.length,0);
writable=true;
assert.ok(ctx.collectProducer(juice,false));assert.equal(state.res.veggie,80);
assert.equal(ctx.collectProducer(juice,true),false);
console.log('PASS Duck collection: legacy clock, boost expiry, construction, offline cap, fractional space, atomic collection and feedback.');

// Geometry is irrelevant to automatic transfers. Coincident manual and automatic pickups spend each tank once.
const syrup={k:'stove',lv:1,stock:5.8,x:35,y:35}, secondPump={k:'pump',lv:1,stock:3};
ctx.B.stove={make:'syrup'}; ctx.B.wall={};
state.buildings.push(syrup,secondPump,{k:'wall',x:34,y:35});
state.res.syrup=0;state.res.honey=95;juice.stock=2.5;
const before=JSON.stringify(state), oldFx=fx.length;
writable=false;assert.equal(ctx.collectTanks(state.buildings,false),false);
assert.equal(JSON.stringify(state),before);assert.equal(fx.length,oldFx);
writable=true;assert.equal(ctx.collectTanks(state.buildings,false),true);
assert.equal(state.res.syrup,5);assert.equal(state.res.veggie,82);assert.equal(state.res.honey,100);
assert.equal(pump.stock,72.5);assert.equal(secondPump.stock,3);assert.equal(juice.stock,0.5);
assert.equal(ctx.collectProducer(syrup,true),false);
assert.equal(ctx.collectTanks(state.buildings,false),false);
state.res.honey=93;assert.equal(ctx.collectTanks(state.buildings,false),true);
assert.equal(state.res.honey,100);assert.equal(pump.stock,65.5);
assert.deepEqual(JSON.parse(saved).res,state.res);
assert.equal(pump.pop,undefined);
assert.deepEqual(fx,[{veggie:80},{veggie:2},{syrup:5}]);
console.log('PASS automatic shared-store settlement, full and partially full stores, retry after spending, multi-tank rollback and manual pickup interleaving');

// A random stroll only inspects the tiles on four short rays, even in a dense base.
const map=40, tiles=new Array(map*map);
const walker=vm.createContext({
  MAP:map,layoutRevision:0,B:{hq:{size:3}},HEROES:{colonel:{speed:2}},
  homeFootprints:()=>tiles,hqB:()=>({x:10,y:10}),now:()=>0
});
vm.runInContext(source.slice(source.indexOf('var COLONEL = null;'),source.indexOf('var homeTiles = null;')),walker);
walker.colonelTick(.01);
const c=walker.COLONEL;
const tile=()=>Math.floor(c.y)*map+Math.floor(c.x);
for(const offset of [1,-1,map,-map]) tiles[tile()+offset]=true;
assert.equal(walker.colonelDestination(c),null);
tiles[tile()+1]=false;
tiles[tile()+2]=true;
const target=walker.colonelDestination(c);
assert.equal(target.x,c.x+1);assert.equal(target.y,c.y);
c.wait=0;walker.colonelTick(.05);
assert.ok(c.moving);assert.ok(c.x<target.x);
tiles[tile()]=true;walker.layoutRevision++;
walker.colonelTick(.05);
assert.ok(!tiles[tile()]);
for(let i=0;i<2400;i++){
  walker.colonelTick(.05);
  assert.ok(c.x>=1 && c.y>=1 && c.x<map-1 && c.y<map-1);
  assert.ok(!tiles[tile()]);
}
console.log('PASS random short walks, blocked exits, map boundaries and relocation when a new building covers the colonel');
