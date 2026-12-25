const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const js=fs.readFileSync(__dirname+'/../features/duck-base/game.js','utf8');
let now=1000,hot=false,opened=0,grants=0,timer,closed=0;
const dialog={setAttribute(){},querySelector(){return {}},showModal(){},close(){closed++},remove(){}};
const context={screen:'home',R:null,D:{},OPENING:null,SHEETQ:[],navigator:{onLine:true},
 document:{hidden:false,body:{appendChild(){}},createElement:()=>dialog,querySelectorAll:()=>[]},
 window:{DuckAds:{rewardCached:()=>hot,showRewarded(){opened++}}},
 Date:{now:()=>now},setTimeout:f=>{timer=f;return f},clearTimeout(){timer=null},
 restoreGameAds(){},adsBattle(){},kitText:t=>t,toast(){},duckText:t=>t,hourglass:()=>'',TEST:false};
vm.runInNewContext(js.slice(js.indexOf('var duckVideoWait='),js.indexOf('// The colonel wanders'))+
 js.slice(js.indexOf('function openingDrawn('),js.indexOf('startBaseWait();',js.indexOf('function openingDrawn('))),Object.assign(context,{openBase:o=>{assert.equal(o,context.OPENING);context.OPENING=null;}}));
const ask=()=>context.showRewardedVideo(won=>{if(won)grants++});
ask();const stale=timer;context.cancelDuckVideoWait();hot=true;stale();assert.equal(opened,0);
ask();ask();assert.equal(opened,1);context.window.duckAdResult('closed');assert.equal(grants,0);
hot=false;ask();now+=45001;hot=true;timer();assert.equal(opened,1);
hot=false;ask();context.document.hidden=true;timer();context.document.hidden=false;
hot=true;assert.equal(opened,1);assert.equal(closed,3);
hot=false;ask();const poll=timer;hot=true;poll();poll();assert.equal(opened,2);
const finish=context.window.duckAdResult;finish('earned');finish('earned');assert.equal(grants,1);
let asset={complete:true,dec:false};
const gate=context.OPENING={images:new Set([asset]),warm:true,draws:0,quick:0,last:0,from:0,bar:{style:{}}};
context.openingDrawn(8000);assert.equal(context.OPENING,gate);
asset.dec=true;gate.warm=false;context.openingDrawn(8100);assert.equal(context.OPENING,gate);
gate.warm=true;context.openingDrawn(8200);assert.equal(context.OPENING,null);
console.log('PASS readiness after slow decode and terrain, cache hit/miss, cancellation, expiry, background and duplicate callback');

assert(!js.includes('function promoWait(') && !js.includes('assets/promo_'),'startup does not load the rotating promotional pictures');
assert(js.includes('startBaseWait();') && js.includes('function openingDrawn('),'base readiness remains active');
