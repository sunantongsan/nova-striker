const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const src = fs.readFileSync('features/duck-base/game.js','utf8');
const hq = {k:'hq',lv:1};
const ctx = vm.createContext({D:{buildings:[hq]},duckText:s=>s});
for (const [start,end] of [['function grow(', 'function bHp('],['function hqLv(', 'function capacity(']]) {
  vm.runInContext(src.slice(src.indexOf(start),src.indexOf(end)),ctx);
}
const tiers = [100,100,100,110,110,110,120,120,120,140,140,140,160,160,160];
for (const [i,percent] of tiers.entries()) {
  hq.lv=i+1;
  assert.equal(ctx.bTime('wall',1),0);
  assert.equal(ctx.bTime('honeyjar',1),5*percent/100);
  assert.equal(ctx.bTime('hq',10),Math.round(ctx.baseBuildSeconds('hq',7)*1.8**3)*percent/100);
  // Each rank still takes longer than the last, and nothing up to rank 15 waits longer than five days.
  for (const k of ['hq','camp','honeyjar','slingshot','boxtower','lab','forge']) for (let lv=2;lv<=15;lv++) assert.ok(ctx.baseBuildSeconds(k,lv)>ctx.baseBuildSeconds(k,lv-1)&&ctx.bTime(k,lv)<=5*86400,k+lv);
  const carrot = Math.round(ctx.B.carrottower.time*2.2**4);
  assert.equal(ctx.bTime('carrottower',7),Math.round(carrot*1.65**2)*percent/100);
  const mortar = ctx.baseBuildSeconds('mortar',15);
  assert.equal(ctx.bTime('mortar',16),(mortar+86400)*percent/100);
}
console.log('PASS Duck construction at HQ 1-15, instant walls and non-compounding special upgrades');
