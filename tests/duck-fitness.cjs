const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('features/duck-base/game.js', 'utf8');
const actions = source.slice(source.indexOf('function fitnessRank('), source.indexOf('function finishTraining()'));
let time = 1000;
const gym = {id:1, k:'fitness', lv:1}, other = {id:2, k:'fitness', lv:2};
const D = {buildings:[gym, other], res:{veggie:10000, syrup:3000, coin:12}};
const ctx = {
  D, U:{fork:{name:'Fork',res:'veggie',cost:25,time:5}, sling:{name:'Sling',res:'veggie',cost:50,time:6}, mop:{name:'Mop',res:'syrup',cost:90,time:60}}, window:{},
  now:()=>time, barracksLv:()=>3, coinsFor:ms=>Math.max(1,Math.ceil(ms/60000)),
  pay:(resource,n)=>{ if (D.res[resource]<n) return false; D.res[resource]-=n; return true; },
  writeSave(){}, sfx(){}, toast(){}, dirty:false
};
vm.runInNewContext(actions,ctx);
assert.ok(ctx.startFitness(gym,'fork'));
assert.equal(ctx.startFitness(gym,'sling'),false);
assert.equal(ctx.startFitness(other,'fork'),false);
assert.ok(ctx.startFitness(other,'sling'));
assert.ok(ctx.startFitness(other,'mop'));
const fork = ctx.fitnessJob('fork'), sling = ctx.fitnessJob('sling');
assert.equal(fork.until-time,15000);
assert.equal(sling.until-time,18000);
assert.equal(D.res.veggie,9775);
assert.equal(D.res.syrup,2730);
assert.equal(ctx.fitnessJob('mop').until-time,180000);
time += 3000;
assert.ok(ctx.boostFitness(fork));
assert.equal(fork.until-time,4000);
assert.equal(sling.until-time,15000);
assert.equal(ctx.boostFitness(fork),false);
ctx.window.duckFundAction=(purpose,price,target)=>{
  assert.equal(purpose,'training'); assert.equal(price,1);
  assert.deepEqual([target.gym,target.key,target.rank,target.until],[other.id,'sling',1,sling.until]); return false;
};
assert.equal(ctx.finishFitnessNow(sling),false);
assert.equal(D.res.coin,12); assert.equal(ctx.fitnessRank('sling'),0);
ctx.window.duckFundAction=()=>true;
assert.ok(ctx.finishFitnessNow(sling)); assert.equal(D.res.coin,11);
assert.equal(ctx.finishFitnessNow(sling),false);
assert.ok(ctx.startFitness(other,'sling'));
assert.equal(ctx.boostFitness(sling),false);
assert.equal(ctx.finishFitnessNow(sling),false);
ctx.D=JSON.parse(JSON.stringify(D));
time+=4001; ctx.finishFitness(time);
assert.equal(ctx.fitnessRank('fork'),1); assert.equal(ctx.fitnessRank('sling'),1);
assert.equal(ctx.fitnessJob('sling').rank,2); assert.equal(ctx.D.res.coin,11);
assert.equal(ctx.fitnessJob('sling').until,22000);
ctx.D.fitnessJobs[0].until=time+58000; // A job saved with older rules retains its deadline.
ctx.finishFitness(time+20000); assert.equal(ctx.fitnessRank('mop'),0);
console.log('Duck gym slots, saved ranks, targeted speed, delayed reward and single charge passed.');
