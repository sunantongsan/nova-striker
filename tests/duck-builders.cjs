const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const game = fs.readFileSync('features/duck-base/game.js', 'utf8');
const wallet = fs.readFileSync('features/duck-base/transition.js', 'utf8');
const state = {builders:2, res:{coin:18600}};
const context = vm.createContext({
  D:state, window:{}, hud(){}, toast(){}, duckText:text=>text, writeSave:()=>true,
  pay(resource, price) {
    if (state.res[resource] < price) return false;
    state.res[resource] -= price;
    return true;
  }
});
vm.runInContext(game.slice(game.indexOf('var BUILDER_PRICES'), game.indexOf('function buildAvailability')), context);
vm.runInContext(wallet.slice(wallet.indexOf('  function useFundedAction('), wallet.indexOf('  function receivePayment(')), context);
assert.equal(context.hireBuilder(4), false);
for (const [index, price] of [600,1200,2400,4800,9600].entries()) {
  const slot = index + 3;
  const balance = state.res.coin;
  const receipt = {purpose:'building', target:{builderSlot:slot}, price};
  context.useFundedAction({...receipt, price:price-1});
  assert.equal(state.builders, slot-1);
  context.useFundedAction(receipt);
  context.useFundedAction(receipt);
  assert.equal(state.builders, slot);
  assert.equal(state.res.coin, balance-price);
}
assert.equal(context.hireBuilder(8), false);
assert.equal(state.res.coin, 0);
state.builders = 2;
assert.equal(context.hireBuilder(3), false);
state.duckBudget = {spent:0};
context.window.duckFundAction = (purpose, price, target) => {
  assert.equal(purpose, 'building');
  assert.equal(target.builderSlot, 3);
  state.duckBudget.spent += price;
  state.res.coin += price;
  return true;
};
context.writeSave = () => false;
assert.equal(context.hireBuilder(3), false);
assert.equal(state.builders, 2);
assert.equal(state.duckBudget.spent, 0);
assert.equal(state.res.coin, 0);
console.log('PASS builder prices, slot order, receipt replay, cap, insufficient funds and save rollback');

Object.assign(context, {
  B:{workshop:{max:5}}, count:k=>state.buildings.filter(b=>b.k===k).length,
  footprintFree:(k,x,y)=>x>=1 && y>=1 && !state.buildings.some(b=>b.x===x && b.y===y),
  baseChanged(){}, builtFx(){}, now:()=>123, placing:null, writeSave:()=>true
});
Object.assign(state,{next:10,buildings:[],res:{coin:1800}});
delete context.window.duckFundAction;
const barnReceipt = {purpose:'building',target:{builderSlot:3,x:2,y:3},price:600};
context.useFundedAction(barnReceipt);
context.useFundedAction(barnReceipt);
assert.equal(state.buildings.length,1);
assert.deepEqual([state.builders,state.next,state.res.coin],[3,11,1200]);
assert.equal(context.hireBuilder(4,{x:2,y:3}),false);
context.writeSave=()=>false;
assert.equal(context.hireBuilder(4,{x:5,y:3}),false);
assert.deepEqual([state.buildings.length,state.builders,state.next,state.res.coin],[1,3,11,1200]);

vm.runInContext(game.slice(game.indexOf('function chargeBuilding'), game.indexOf('function busyBuilders')),context);
state.buildings.push({k:'lab',lv:15});
state.res.honey=1000;
Object.assign(context,{bCost:()=>250});
context.B.slingshot={res:'honey'};
const charge=context.chargeBuilding('slingshot',2);
assert.equal(state.res.honey,750);
context.refundBuilding(charge);
assert.equal(state.res.honey,1000);
const oldBarn={k:'workshop',lv:0};
context.creditExistingBarn(state,oldBarn);
assert.equal(state.builders,3);
oldBarn.lv=1;
context.creditExistingBarn(state,oldBarn);
context.creditExistingBarn(state,oldBarn);
assert.equal(state.builders,4);
console.log('PASS placed barn receipt replay, occupied tiles, rollback, legacy barn credit and honey payment with a level 15 lab');

vm.runInContext(game.slice(game.indexOf('var AID_CAPACITY'),game.indexOf('function chargeBuilding')),context);
vm.runInContext(game.slice(game.indexOf('var AID_KEYS'),game.indexOf('function prepareAidRaid')),context);
context.writeSave=()=>true;
context.sfx=()=>{};
const syrup=state.res.syrup=10000;
state.buildings= [{k:'lab',lv:1}];
assert.equal(context.aidTransaction('cola',false,1),false);
assert.equal(context.aidTransaction('balm',false,1),true);
assert.equal(state.res.syrup,syrup-40);
state.buildings[0].lv=6;
assert.equal(context.aidTransaction('cola',false,1),true);
assert.equal(context.aidTransaction('cola',false,1),false);
assert.equal(context.aidTransaction('cola',true,1),true);
assert.equal(context.aidTransaction('cola',true,1),false);
assert.deepEqual(Array.from(context.equippedAids(),s=>s.rank),[1,2]);
context.writeSave=()=>false;
const balance=state.res.syrup;
assert.equal(context.aidTransaction('cola',true,2),false);
assert.equal(context.aidRank('cola'),2);
assert.equal(state.res.syrup,balance);
context.writeSave=()=>true;
assert.equal(context.aidTransaction('cola',true,2),true);
assert.equal(context.aidTransaction('cola',true,3),false);
assert.equal(state.res.honey,1000);
console.log('PASS recipe unlocks, red syrup, full pack, permanent upgrades, stale confirmation and save rollback');

vm.runInContext(game.slice(game.indexOf('function prepareAidRaid'),game.indexOf('function tickAid')),context);
vm.runInContext(game.slice(game.indexOf('function releaseAid('),game.indexOf('function aidRaidCards')),context);
const raid = context.R = {online:true, tick:7, events:[], buildings:[]};
Object.assign(context,{MAP:40,raidBar(){}});
state.aidBag=['ice','cola'];
state.playerAttack={id:'local-test',events:[],ticks:0};
context.prepareAidRaid(context.equippedAids());
raid.aidPick='ice';
context.releaseAid(4,4);
assert.deepEqual(state.aidBag,['ice','cola']);
assert.equal(raid.aidPick,'ice');
raid.aidPick='cola';
context.releaseAid(NaN,4);
assert.equal(raid.events.length,0);
context.writeSave=()=>false;
context.releaseAid(4,4);
assert.deepEqual(state.aidBag,['ice','cola']);
assert.equal(raid.aidZones.length,0);
context.writeSave=()=>true;
context.releaseAid(4,4);
context.releaseAid(4,4);
assert.deepEqual(state.aidBag,['ice']);
assert.equal(raid.aidPack.length,1);
assert.equal(raid.aidZones.length,1);
assert.equal(raid.aidPick,null);
assert.equal(raid.events.length,1);
assert.deepEqual(raid.events[0],state.playerAttack.events[0]);
console.log('Single-tap aid use, invalid targets, failed save and one durable online event.');
