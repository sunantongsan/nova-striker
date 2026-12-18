const assert = require('node:assert/strict');
const vm = require('node:vm');
const src = require('node:fs').readFileSync('features/duck-base/game.js','utf8');
let time=0, next, cached=false, shown=0, stop, problem='', box;
const env = {
  window:{NovaAds:{rewardProblem254:()=>problem}},
  Date:{now:()=>time}, D:{}, R:null, OPENING:null, duckVideoWait:null,
  navigator:{onLine:true}, document:{body:{appendChild(){}},createElement:()=>box={
    setAttribute(){},querySelector(){return {};},remove(){box=null;}
  }},
  clearTimeout(){next=null;},setTimeout(fn,delay){next=()=>{time+=delay;fn();};},
  screen:'home', toast(){},kitText:x=>x,hourglass(){},adsBattle(){},refreshVideoButtons(){}
};
vm.runInNewContext(src.slice(src.indexOf('function lastVideoProblem'),src.indexOf('function videoButton(')),env);
function tap(end) {
  stop=null;
  env.waitDuckVideo(()=>cached,()=>shown++,reason=>stop=reason,null,end);
}
function drain(){while(next)next();}
tap();tap();drain();
assert.equal(time,10000);assert.equal(stop,'timeout');assert.equal(shown,0);assert.equal(box,null);
cached=true;tap();assert.equal(shown,1);assert.equal(next,null);
cached=false;tap(time+380);drain();assert.equal(time,10380);assert.equal(stop,'timeout');
tap();problem='load/google/0';drain();assert.equal(stop,'unavailable');
tap();env.duckVideoWait.offline();assert.equal(stop,'offline');assert.equal(next,null);
tap();env.cancelDuckVideoWait();cached=true;drain();assert.equal(shown,1);
cached=false;tap();cached=true;drain();assert.equal(shown,2);
cached=false;tap();time+=11000;cached=true;drain();assert.equal(shown,2);
console.log('PASS 10s ad deadline, expiry, error, offline, cancel, late and warm ad');
