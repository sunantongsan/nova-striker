const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('features/duck-base/game.js', 'utf8');
const actions = source.slice(source.indexOf('var BOOST_FACTOR ='), source.indexOf('function finishTraining()'));
let time = 1000;
const gym = {id:1, k:'fitness', lv:1}, other = {id:2, k:'fitness', lv:2};
const D = {buildings:[gym, other], army:{}, queue:[], res:{veggie:10000, syrup:3000, coin:12}};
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
assert.equal(D.queue[0].until,6000);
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
assert.equal(first,6000);
const before=saved.res.veggie;
assert.ok(ctx.train('fork'));
assert.equal(saved.res.veggie,before-100);
assert.equal(saved.queue[1].until,Math.max(time,first)+10000);
const ranks=[350,900,2000,4000,7000];
for(let r=0;r<5;r++){
  saved.fitnessRanks.fork=r;
  assert.equal(ctx.fitnessCost('fork'),ranks[r]);
  assert.equal(ctx.fitnessDuration('fork'),[5,15,30,60,120][r]*60000);
  assert.equal(ctx.recruitCost('fork'),[25,100,150,200,250][r]);
  assert.equal(ctx.recruitSeconds('fork'),[5,10,13,15,18][r]);
}
saved.fitnessRanks.fork=5;
assert.equal(ctx.recruitSeconds('fork'),20);
assert.equal(ctx.recruitCost('fork'),300);
console.log('Red syrup tiers, per-rank recruitment cost/time and existing queue passed.');

const hour = 3600000;
assert.equal(ctx.tripleSpeedSaving(300000, hour), 200000);
assert.equal(ctx.fitnessDuration('fork'), 0);
assert.equal(ctx.workDeadline(0, 3*hour, hour), hour);
assert.equal(ctx.workDeadline(0, 6*hour, hour), 4*hour);
assert.equal(ctx.workDeadline(hour, 5, hour), hour + 5);

ctx.homeTick = () => {};
vm.runInNewContext(source.slice(source.indexOf('function activateBaseBoost('), source.indexOf('function speedWithVideo(')),ctx);
const start = time;
const long = {until:start+6*hour}, legacy = {until:start+5*hour, boosted:true};
saved.buildings.push({up:long}, {up:legacy});
saved.queue = [.5,2.5,4].map(hours=>({k:'fork',until:start+hour*hours}));
saved.heroRest = {king:start+3*hour,colonel:start+6*hour};
saved.heroBoost = {colonel:saved.heroRest.colonel};
saved.fitnessJobs = [{k:'sling',gym:other.id,rank:2,until:start+hour}, {k:'mop',gym:gym.id,rank:2,until:start+4*hour}];
assert.ok(ctx.activateBaseBoost());
assert.equal(saved.speedUntil, start+hour);
assert.equal(long.until, start+4*hour);
assert.equal(legacy.until, start+5*hour);
assert.deepEqual(saved.queue.map(j=>j.until-start),[10*60000,50*60000,2*hour]);
assert.equal(saved.heroRest.king, start+hour);
assert.equal(saved.heroRest.colonel, start+6*hour);
assert.deepEqual(saved.fitnessJobs.map(j=>j.until-start), [hour/3,2*hour]);
const snapshot = JSON.stringify(saved);
assert.equal(ctx.activateBaseBoost(),false);
assert.equal(JSON.stringify(saved),snapshot);
ctx.D = JSON.parse(snapshot);
time += hour/2;
ctx.D.queue = [];
assert.ok(ctx.train('fork'));
assert.equal(ctx.D.queue[0].until-time, Math.ceil(20000/3));
ctx.D.fitnessRanks.fork = 0; ctx.D.res.syrup = 10000;
ctx.D.fitnessJobs = []; assert.ok(ctx.startFitness(ctx.D.buildings[0],'fork'));
assert.equal(ctx.D.fitnessJobs[0].until-time, 100000);
time += hour;
assert.equal(ctx.D.buildings.at(-2).up.until, start+4*hour);
assert.ok(ctx.train('fork'));
assert.equal(ctx.D.queue.at(-1).until-time,10000);
assert.ok(ctx.activateBaseBoost());
assert.equal(ctx.D.buildings.at(-2).up.until-time, 50*60000);
console.log('Base-wide hourly boost, expiry, legacy rewards, parallel jobs, new work, reload and renewal passed.');
