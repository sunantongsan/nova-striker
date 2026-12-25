const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const src = fs.readFileSync('features/duck-base/game.js','utf8');
let time = 100, callback, completed = 0;
const b = {};
const ctx = vm.createContext({
  BOOST_MS:3600000, BOOST_FACTOR:3, D:{buildings:[b]}, now:()=>time,
  duckText:s=>s, selected:null, toast(){}, hud(){}, sfx(){}, buzz(){},
  writeSave:()=>true, homeTick(){ if (b.up.until <= time) { delete b.up; completed++; } },
  showRewardedVideo(cb){callback=cb;}
});
for (const name of ['clock','tripleSpeedSaving','workDeadline','jobBoostEnd','buildVideoTime','buildVideoLabel','watchBuildVideo']) {
  const start=src.indexOf('function '+name+'(');
  assert.ok(start>=0);
  const end=name==='clock' ? src.indexOf('\n',start) : src.indexOf('\n}',start)+2;
  vm.runInContext(src.slice(start,end),ctx);
}
const minute=60000;
for (const [input,expected] of [[10,0],[30,0],[31,20/60],[60,10],[120,30],[180,50],[210,60],[300,150],[600,450]]) {
  assert.equal(ctx.buildVideoTime(input*minute),expected*minute);
}
assert.match(ctx.buildVideoLabel(30*minute),/เสร็จทันที/);
assert.match(ctx.buildVideoLabel(30*minute+1),/1ว/);
function watch(m) {
  b.up={until:time+m*minute};
  ctx.watchBuildVideo(b,b.up);
  return callback;
}
const cancel=watch(300), old=b.up.until;
cancel(false); assert.equal(b.up.until,old);
const stale=watch(120), instant=watch(30);
stale(true); assert.equal(completed,0);
instant(true); instant(true); assert.equal(completed,1);
const earned=watch(300);
time+=20000; earned(true); earned(true);
assert.equal(b.up.until-time,150*minute-20000);
assert.equal(b.up.boostUntil-time,60*minute);
time+=60*minute;
ctx.watchBuildVideo(b,b.up);assert.notEqual(callback,earned);
callback(true);assert.equal(b.up.until-time,Math.ceil((60*minute-20000)/3));
console.log('PASS building video preview, threshold, cancellation, stale jobs, duplicate payout and repeat after cooldown');
