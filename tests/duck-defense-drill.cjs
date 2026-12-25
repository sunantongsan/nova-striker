const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/../features/duck-base/game.js','utf8');
function slice(start,end){
 const a=source.indexOf(start),b=source.indexOf(end,a+1);
 assert(a>=0&&b>a,start);return source.slice(a,b);
}
const D={res:{honey:150000,coin:3027},guards:[],army:{fork:4},aidBag:['flag'],raid:8,stars:16,medals:21,tut:'done'};
const before=JSON.stringify(D),noop=()=>{},ui={classList:{remove:noop},append:noop};
let charges=0,starts=0,exits=0;
const ctx={D,screen:'home',guardPick:null,placing:null,moving:null,FIELD_DRILL:false,
 R:null,duckText:x=>x,kitText:x=>x,clearTimeout:noop,$:()=>ui,h:()=>({...ui}),
 closeSheet:noop,guardMode:noop,toast:noop,popClose:noop,popCard:(_,build)=>build(ui),
 interruptGesture:noop,adsBattle:noop,canvas:{},cancelCommandBox:noop,sfx:noop,
 hqLv:()=>5,postCap:()=>3,battleClock:()=>0,raidTick:noop,
 goHome(){exits++;ctx.R=null;ctx.FIELD_DRILL=false;ctx.screen='home';},
 enterRaid(){assert(ctx.FIELD_DRILL);starts++;ctx.screen='raid';ctx.R={drill:true,buildings:[{k:'hq'}],troops:[]};},
 endRaid(){charges++;}
};
vm.runInNewContext(slice('function startDrill()', 'input.tap = (function (raw)'),ctx);
for(const outcome of ['exit','win','loss']){
 ctx.startDrill();ctx.startDrill();
 if(outcome!=='exit'){
  ctx.R.pct=outcome==='win'?0:1;ctx.R.buildings[0].dead=outcome==='loss';
  ctx.endRaid();ctx.endRaid();assert(ctx.R.over);
 }
 ctx.exitDrill();assert.equal(JSON.stringify(D),before);
}
assert.equal(starts,3);assert.equal(exits,3);assert.equal(charges,0);
ctx.R={drill:false};ctx.endRaid();assert.equal(charges,1);
console.log('PASS defense practice skips raid settlement, including repeat taps, early exit and both results');
