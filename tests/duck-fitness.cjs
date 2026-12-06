const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('features/duck-base/game.js', 'utf8');
const actions = source.slice(source.indexOf('function train(k)'), source.indexOf('function finishTraining()'));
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
assert.ok(ctx.boostFitness(fork));
assert.equal(fork.until-time,99000);
assert.equal(sling.until-time,297000);
assert.equal(ctx.boostFitness(fork),false);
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
assert.equal(ctx.boostFitness(sling),false);
assert.equal(ctx.finishFitnessNow(sling),false);
ctx.D=JSON.parse(JSON.stringify(D));
time+=99001; ctx.finishFitness(time);
assert.equal(ctx.fitnessRank('fork'),1); assert.equal(ctx.fitnessRank('sling'),1);
assert.equal(ctx.fitnessJob('sling').rank,2); assert.equal(ctx.D.res.coin,7);
assert.equal(ctx.fitnessJob('sling').until,904000);
ctx.D.fitnessJobs[0].until=time+58000; // A job saved with older rules retains its deadline.
ctx.finishFitness(time+20000); assert.equal(ctx.fitnessRank('mop'),0);
console.log('Duck gym slots, saved ranks, targeted speed, delayed reward and single charge passed.');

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

assert.equal(ctx.tripleSpeedSaving(300000),200000);
assert.equal(ctx.fitnessDuration('fork'),0);

// Delayed ad receipts affect only the work selected when playback began.
vm.runInNewContext(source.slice(source.indexOf('function boostConstruction('),source.indexOf('function speedWithVideo(')),ctx);
const upgrade={until:time+9000}, building={up:upgrade};
assert.ok(ctx.boostConstruction(building,upgrade));
assert.equal(upgrade.until,time+3000);
assert.equal(ctx.boostConstruction(building,upgrade),false);
building.up={until:time+6000};
assert.equal(ctx.boostConstruction(building,upgrade),false);

const queue=[9000,21000,27000].map(ms=>({k:'fork',until:time+ms}));
saved.queue=queue;
const firstTwo=new Set(queue.slice(0,2));
assert.ok(ctx.boostTrainingQueue(firstTwo));
assert.deepEqual(queue.map(q=>q.until-time),[3000,7000,13000]);
assert.equal(ctx.boostTrainingQueue(firstTwo),false);
assert.ok(ctx.boostTrainingQueue(new Set(queue)));
assert.deepEqual(queue.map(q=>q.until-time),[3000,7000,9000]);
saved.heroRest={h_king:time+12000};
assert.ok(ctx.boostHeroRest('h_king',time+12000));
assert.equal(saved.heroRest.h_king,time+4000);
assert.equal(ctx.boostHeroRest('h_king',time+4000),false);
saved.heroRest.h_king=time+20000;
assert.equal(ctx.boostHeroRest('h_king',time+12000),false);
assert.ok(ctx.boostHeroRest('h_king',time+20000));
console.log('Triple-speed deadlines, queued durations and stale ad receipts passed.');
