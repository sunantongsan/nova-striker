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
const gate=context.OPENING={images:new Set([asset]),warm:true,visible:true,visibleDraws:0,draws:0,quick:0,last:0,from:0,bar:{style:{}}};
context.openingDrawn(8000);assert.equal(context.OPENING,gate);
asset.dec=true;gate.warm=false;gate.visible=false;context.openingDrawn(8100);assert.equal(context.OPENING,gate);
gate.warm=true;gate.visible=true;context.openingDrawn(8200);assert.equal(context.OPENING,gate);context.openingDrawn(8240);assert.equal(context.OPENING,gate);context.openingDrawn(8280);assert.equal(context.OPENING,null);
console.log('PASS readiness after slow decode and terrain, cache hit/miss, cancellation, expiry, background and duplicate callback');

assert(!js.includes('function promoWait(') && !js.includes('assets/promo_'),'startup does not load the rotating promotional pictures');
assert(js.includes('startBaseWait();') && js.includes('function openingDrawn('),'base readiness remains active');

// Regression: run the actual readiness gate from both native-compatible clients.
for(const path of ['../features/duck-base/game.js','../features/duck-base/native71/game.js']){
 const src=fs.readFileSync(require('path').join(__dirname,path),'utf8');
 const part=src.slice(src.indexOf('function openingDrawn('),src.indexOf('startBaseWait();',src.indexOf('function openingDrawn(')));
 let opens=0;const ctx={OPENING:null,screen:'home',document:{hidden:false},SHEETQ:[],ready:()=>true,openBase:o=>{assert.equal(o,ctx.OPENING);ctx.OPENING=null;opens++}};
 vm.runInNewContext(part,ctx);
 const begin=()=>ctx.OPENING={warm:false,visible:false,visibleDraws:0,draws:0,quick:0,last:0,from:0,images:new Set([{complete:false,dec:false}]),bar:{style:{}}};
 let o=begin();[100,200,300,3000].forEach(t=>ctx.openingDrawn(t));assert.equal(ctx.OPENING,o,'missing terrain must not unlock a blank map');
 o.visible=true;ctx.openingDrawn(3040);ctx.openingDrawn(3080);assert.equal(ctx.OPENING,o,'require consecutive visible frames');ctx.openingDrawn(3120);assert.equal(ctx.OPENING,null,'visible map must not wait forever on optional cache');
 o=begin();o.visible=true;o.layout=()=>{};[2600,2640,2680].forEach(t=>ctx.openingDrawn(t));assert.equal(ctx.OPENING,o,'do not interrupt map layout');delete o.layout;ctx.openingDrawn(2720);assert.equal(ctx.OPENING,null);
 o=begin();o.warm=true;o.visible=true;o.images.clear();ctx.document.hidden=true;[2600,2640,2680].forEach(t=>ctx.openingDrawn(t));assert.equal(ctx.OPENING,o);ctx.document.hidden=false;ctx.openingDrawn(2720);ctx.openingDrawn(2760);ctx.openingDrawn(2800);assert.equal(ctx.OPENING,null);
 assert.equal(opens,3);console.log('PASS visible terrain readiness, bounded optional asset wait, layout and background on '+path);
}
