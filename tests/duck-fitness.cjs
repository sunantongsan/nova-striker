const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('features/duck-base/game.js', 'utf8');
const actions = source.slice(source.indexOf('var BOOST_FACTOR ='), source.indexOf('function moveBuilding('));
let time = 1000;
const gym = {id:1, k:'fitness', lv:1}, other = {id:2, k:'fitness', lv:2};
const D = {buildings:[gym, other], army:{}, recruitSerial:0, queue:[], res:{veggie:10000, syrup:3000, coin:12}};
const ctx = {
  D, armyUsed:()=>0, armySpace:()=>50, buzz(){}, U:{fork:{name:'Fork',res:'veggie',cost:25,space:1,time:5}, sling:{name:'Sling',res:'veggie',cost:50,space:1,time:6}, mop:{name:'Mop',res:'syrup',cost:90,space:8,time:60}}, window:{},
  now:()=>time, barracksLv:()=>3, coinsFor:ms=>Math.max(1,Math.ceil(ms/60000)),
  pay:(resource,n)=>{ if (ctx.D.res[resource]<n) return false; ctx.D.res[resource]-=n; return true; },
  writeSave(){}, sfx(){}, toast(){}, dirty:false
};
vm.runInNewContext(actions,ctx);
D.res.syrup=349;
assert.equal(ctx.startFitness(gym,'fork'), false);
assert.equal(D.res.syrup,349);
D.res.syrup=3000;
assert.ok(ctx.startFitness(gym,'fork'));
assert.ok(ctx.train('fork'));
assert.equal(D.queue[0].until,8500);
assert.equal(ctx.startFitness(gym,'sling'),false);
assert.equal(ctx.startFitness(other,'fork'),false);
assert.ok(ctx.startFitness(other,'sling'));
assert.ok(ctx.startFitness(other,'mop'));
const fork = ctx.fitnessJob('fork'), sling = ctx.fitnessJob('sling');
assert.equal(fork.until-time,300000);
assert.equal(sling.until-time,300000);
assert.equal(D.res.veggie,9975);
assert.equal(D.res.syrup,3000-350-350-640);
assert.equal(ctx.fitnessJob('mop').until-time,600000);
time += 3000;
assert.equal(fork.until-time,297000);
assert.equal(sling.until-time,297000);
ctx.window.duckFundAction=(purpose,price,target)=>{
  assert.equal(purpose,'training'); assert.equal(price,5);
  assert.deepEqual([target.gym,target.key,target.rank,target.until],[other.id,'sling',1,sling.until]); return false;
};
assert.equal(ctx.finishFitnessNow(sling),false);
assert.equal(D.res.coin,12); assert.equal(ctx.fitnessRank('sling'),0);
ctx.window.duckFundAction=()=>true;
assert.ok(ctx.finishFitnessNow(sling)); assert.equal(D.res.coin,7);
assert.equal(ctx.finishFitnessNow(sling),false);
assert.ok(ctx.startFitness(other,'sling'));
assert.equal(ctx.finishFitnessNow(sling),false);
ctx.D=JSON.parse(JSON.stringify(D));
time+=297001; ctx.finishFitness(time);
assert.equal(ctx.fitnessRank('fork'),1); assert.equal(ctx.fitnessRank('sling'),1);
assert.equal(ctx.fitnessJob('sling').rank,2); assert.equal(ctx.D.res.coin,7);
assert.equal(ctx.fitnessJob('sling').until,904000);
ctx.D.fitnessJobs[0].until=time+58000; // A job saved with older rules retains its deadline.
ctx.finishFitness(time+20000); assert.equal(ctx.fitnessRank('mop'),0);
console.log('Duck gym slots, saved ranks, delayed reward and single charge passed.');

const saved=ctx.D, first=saved.queue[0].until;
assert.equal(first,8500);
const before=saved.res.veggie;
assert.ok(ctx.train('fork'));
assert.equal(saved.res.veggie,before-100);
assert.equal(saved.queue[1].until,Math.max(time,first)+15000);
const ranks=[350,900,2000,4000,7000];
for(let r=0;r<5;r++){
  saved.fitnessRanks.fork=r;
  assert.equal(ctx.fitnessCost('fork'),ranks[r]);
  assert.equal(ctx.fitnessDuration('fork'),[5,15,30,60,120][r]*60000);
  assert.equal(ctx.recruitCost('fork'),[25,100,150,200,250][r]);
  assert.equal(ctx.recruitSeconds('fork'),[7.5,15,19.5,22.5,27][r]);
}
saved.fitnessRanks.fork=5;
assert.equal(ctx.recruitSeconds('fork'),30);
assert.equal(ctx.recruitCost('fork'),300);
console.log('Red syrup tiers, per-rank recruitment cost/time and existing queue passed.');

const hour = 3600000;
assert.equal(ctx.tripleSpeedSaving(300000, hour), 200000);
assert.equal(ctx.fitnessDuration('fork'), 0);
assert.equal(ctx.workDeadline(0, 3*hour, hour), hour);
assert.equal(ctx.workDeadline(0, 6*hour, hour), 4*hour);
assert.equal(ctx.workDeadline(hour, 5, hour), hour + 5);

vm.runInNewContext(source.slice(source.indexOf('function jobBoostEnd('), source.indexOf('function speedWithVideo(')),ctx);
vm.runInNewContext(source.slice(source.indexOf('function migrateSave('), source.indexOf('function hqCenter(')),ctx);
const start = time;
const building = {k:'gym',up:{until:start+6*hour}}, second = {k:'gym',up:{until:start+5*hour}};
saved.buildings = [building, second];
saved.queue = [.5,2.5,4].map(hours=>({k:'fork',until:start+hour*hours}));
saved.heroRest = {king:start+3*hour,colonel:start+6*hour};
saved.fitnessJobs = [{k:'sling',gym:other.id,rank:2,until:start+hour}, {k:'mop',gym:gym.id,rank:2,until:start+4*hour}];
assert.ok(ctx.boostJob(building.up));
assert.equal(building.up.until,start+4*hour);
assert.equal(second.up.until,start+5*hour);
assert.equal(ctx.boostJob(building.up),false);
assert.deepEqual(saved.queue.map(q=>q.until-start),[.5*hour,2.5*hour,4*hour]);
assert.equal(saved.heroRest.king,start+3*hour);
assert.equal(saved.fitnessJobs[0].until,start+hour);
assert.ok(ctx.boostArmyTraining());
assert.deepEqual(saved.queue.map(q=>q.until-start),[hour/6,5*hour/6,2*hour]);
assert.equal(saved.queue[1].boostUntil,start+5*hour/6);
assert.equal(saved.queue[2].boostUntil,start+hour);
assert.ok(ctx.train('fork'));
assert.equal(saved.queue.at(-1).until-saved.queue.at(-2).until,30000);
assert.ok(ctx.boostJob(saved.fitnessJobs[0]));
assert.equal(saved.fitnessJobs[1].until,start+4*hour);
assert.ok(ctx.boostRest('king',saved.heroRest.king));
assert.equal(saved.heroRest.king,start+hour);
assert.equal(saved.heroRest.colonel,start+6*hour);
assert.equal(ctx.boostRest('king',start+3*hour),false);
assert.equal(ctx.boostRest('king',start+hour),false);
saved.queue.shift();
assert.equal(ctx.boostArmyTraining(),false);
time += hour;
ctx.D = JSON.parse(JSON.stringify(saved));
assert.ok(ctx.boostJob(ctx.D.buildings[0].up));
assert.equal(ctx.D.buildings[0].up.until, time+hour);
const old = {catStars:{},map:40,speedUntil:time+hour, buildings:[{k:'pump'}, {k:'gym',up:{until:time+4*hour}}], heroRest:{king:time+1000},queue:[]};
ctx.B = {pump:{make:'honey'},gym:{}};
ctx.migrateSave(old);
assert.equal(old.speedUntil,undefined);
assert.equal(old.buildings[0].boost,time);
assert.equal(old.buildings[1].up.until,time+4*hour);
assert.equal(ctx.boostJob(old.buildings[1].up),false);
assert.equal(old.heroBoostExpiry.king,time+1000);
assert.equal(ctx.migrateSave(old).buildings[0].boost,time);
console.log('Selected job isolation, queue duration, rest identity, expiry, save reload and patch 66 migration passed.');

const mixed={catStars:{},map:40,buildings:[],fitnessRanks:{},queue:[
  {k:'fork',until:time+2000,workMs:5000},
  {k:'sling',until:time+8000},
  {k:'fork',until:time+13000}
]};
ctx.D=ctx.migrateSave(mixed);
assert.deepEqual(mixed.queue.map(j=>j.until-time),[2000,6000,7000]);
assert.deepEqual(mixed.queue.map(j=>j.workMs),[5000,6000,5000]);
assert.deepEqual(ctx.migrateSave(mixed).queue.map(j=>j.id),[1,2,3]);

mixed.army={};mixed.res={coin:5,veggie:5000};mixed.t=time;ctx.finishFitness=()=>{};
vm.runInNewContext(source.slice(source.indexOf('function homeTick()'),source.indexOf('function canPay(')),ctx);
ctx.window.duckFundAction=()=>true;
const one=mixed.queue[0];
assert.ok(ctx.finishTraining(one));assert.equal(ctx.finishTraining(one),false);
assert.deepEqual(mixed.army,{fork:1});assert.equal(mixed.res.coin,4);
assert.deepEqual(mixed.queue.map(j=>j.until-time),[6000,5000]);
assert.ok(ctx.train('sling'));
assert.equal(mixed.queue.findLast(j=>j.k==='sling').until-time,15000);
time+=15000;ctx.homeTick();ctx.homeTick();
assert.equal(mixed.army.fork,2);assert.equal(mixed.army.sling,2);
console.log('Parallel training, legacy lanes, one-unit finish, boost isolation and offline collection passed.');

mixed.res.coin=10;
for (const k of ['fork','sling','fork']) assert.ok(ctx.train(k));
assert.equal(ctx.armyFinishPrice(time,mixed.recruitSerial),3);
// A previous per-unit boost on the first fork has already booked its faster ETA.
const firstFork=mixed.queue[0];
const savedMs=firstFork.until-time;
assert.ok(ctx.boostJob(firstFork));
mixed.queue[2].until -= savedMs - (firstFork.until-time);
assert.ok(ctx.boostArmyTraining());
assert.deepEqual(mixed.queue.map(j=>j.until-time),[2500,3000,5000]);
const cutoff=mixed.recruitSerial;
assert.ok(ctx.train('fork')); assert.equal(mixed.queue.at(-1).until-time,7500);
assert.equal(ctx.finishArmyTraining(cutoff,2),false);
assert.equal(mixed.res.coin,10);
ctx.window.duckFundAction=()=>false;
assert.equal(ctx.finishArmyTraining(cutoff,3),false);assert.equal(mixed.queue.length,4);
ctx.window.duckFundAction=()=>true;
assert.ok(ctx.finishArmyTraining(cutoff,3));assert.equal(mixed.res.coin,7);
assert.equal(mixed.queue.length,1);assert.equal(mixed.queue[0].until-time,2500);
assert.equal(ctx.finishArmyTraining(cutoff,3),false);
assert.equal(ctx.boostArmyTraining(),false);
ctx.D=JSON.parse(JSON.stringify(mixed)); time+=hour;ctx.homeTick();
assert.ok(ctx.train('sling')); assert.equal(ctx.D.queue[0].until-time,9000);
console.log('Army-wide video, existing boost, parallel lanes, queued price, late receipt, reload and expiry passed.');

ctx.D.queue=[{id:20,k:'fork',until:time+65000},{id:21,k:'sling',until:time+30000},{id:22,k:'fork',until:time+135000}];
assert.equal(ctx.armyFinishPrice(time,22),5); // 65 s + 30 s + 70 s, rounded per unit.
assert.equal(ctx.armyFinishPrice(time+65000,22),2);

vm.runInNewContext(source.slice(source.indexOf('function buildingBoost('),source.indexOf('function syncBoostClocks(')),ctx);
const yard = {id:3,k:'barracks',lv:1};
ctx.B = {barracks:{},fitness:{}};
Object.assign(ctx.D, {buildings:[yard,gym,other],armyBoostUntil:time+hour,res:{coin:10},fitnessJobs:[]});
ctx.D.queue = [{id:23,k:'fork',until:time+3000,boostUntil:time+3000}];
assert.equal(ctx.buildingBoost(yard,time),'army');
assert.ok(ctx.finishArmyTraining(23,1));
assert.equal(ctx.D.queue.length,0);
assert.equal(ctx.buildingBoost(yard,time),'');
assert.equal(ctx.D.armyBoostUntil,time+hour);
ctx.D.fitnessJobs.push({k:'fork',gym:gym.id,rank:1,until:time+60000});
assert.equal(ctx.buildingBoost(gym,time),'fitness');
assert.equal(ctx.buildingBoost(other,time),'');
assert.ok(ctx.boostJob(ctx.D.fitnessJobs[0]));
assert.equal(ctx.buildingBoost(gym,time),'gym');
assert.equal(ctx.buildingBoost(gym,time+60000),'');
console.log('Idle yard hides its clock after gem finish and assigned gym shows active upgrades.');
