const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const base='features/duck-base/';
const transition=fs.readFileSync(base+'transition.js','utf8'), html=fs.readFileSync(base+'index.html','utf8'), services=fs.readFileSync(base+'services.js','utf8');
const snippet=transition.slice(transition.indexOf('  // The daily notification'),transition.indexOf('  const paymentWindow ='));
const button={dataset:{},setAttribute(k,v){this[k]=v}};
let clock=Date.parse('2026-12-26T10:00:00Z'), account='uid', requests=0, serial=0;
const timers=new Map(), events={};
const ctx={
 Date:class extends Date{static now(){return clock;}},Number,Math,
 document:{hidden:false,getElementById:id=>id==='duck-checkin-shortcut'?button:{classList:{contains:()=>false}},addEventListener:(k,f)=>events[k]=f},
 navigator:{onLine:true},baseOwner:'uid',walletOwner:()=>account,duckText:s=>s,window:null,
 setTimeout:(f,ms)=>{timers.set(++serial,{f,ms});return serial;},clearTimeout:id=>timers.delete(id),
 addEventListener:(k,f)=>events[k]=f, walletChecked:true,paymentOpen:false,googleLink:null,referral:false,community:false,raidAd:null,
 screen:'home',D:{name:'QA',tut:'done'},dailyRequest:null,dailyAction:null,sentPurchase:null,paymentTimer:null,waitingPurchase:false,
 newId:()=>String(++serial),DuckHost:{openPlayerPanel(){requests++},backToDucks(){ctx.dailyRequest=null;ctx.paymentOpen=false;}}
};
ctx.window=ctx;vm.createContext(ctx);vm.runInContext(snippet,ctx);
const data=(claimed,owner='uid',time=clock,reset=clock+3600000,day='2026-12-26')=>({owner,checkin233:{claimed,day,server_time:new Date(time).toISOString(),next_reset:new Date(reset).toISOString()}});
assert.equal(button.dataset.dailyState,'unknown');
ctx.refreshDaily();assert.equal(requests,1);
ctx.receiveDaily('war',{request_id:'another',data:data(false)});assert.equal(button.dataset.dailyState,'unknown');
ctx.receiveDaily('war',{request_id:ctx.dailyRequest.id,data:data(false)});assert.equal(button.dataset.dailyState,'ready');
assert.equal(ctx.duckDailyStatus(data(true,'other')),false);assert.equal(button.dataset.dailyState,'ready');
ctx.duckDailyStatus(data(true));assert.equal(button.dataset.dailyState,'claimed');
ctx.duckDailyStatus(data(false));assert.equal(button.dataset.dailyState,'claimed','old same-day response cannot relight');
clock+=3600001;ctx.dailyBadge();assert.equal(button.dataset.dailyState,'unknown');
ctx.screen='raid';ctx.refreshDaily();assert.equal(requests,1,'no status request mid-raid');
ctx.screen='home';ctx.refreshDaily();assert.equal(requests,2);
ctx.receiveDaily('war',{request_id:ctx.dailyRequest.id,data:data(false,'uid',clock,clock+3600000,'2026-12-27')});
assert.equal(button.dataset.dailyState,'ready');
ctx.navigator.onLine=false;events.offline();assert.equal(button.dataset.dailyState,'unknown');
ctx.navigator.onLine=true;events.online();assert.equal(button.dataset.dailyState,'ready');
account='other';assert.equal(ctx.duckDailyStatus(data(true)),false);
assert.match(transition,/NovaCloud\.warRequest\('test_status',JSON\.stringify\(\{checkin233:true\}\),dailyRequest\.id\)/);
assert.match(services,/parent\.duckDailyStatus\(result\)/);
const activity=html.match(/<nav id="duck-activities"[\s\S]+?<\/nav>/)[0];
for(const id of ['duck-checkin-shortcut','duck-invite-shortcut','duck-community-shortcut'])assert(activity.includes('id="'+id+'"'));
assert(!html.match(/<nav id="quick-tools"[\s\S]+?<\/nav>/)[0].includes('checkin'));
assert.match(html,/animation:duck-activity-glow 1\.4s ease-in-out 2/);
assert.match(html,/prefers-reduced-motion:reduce[\s\S]*?data-daily-state=ready[^\n]*:after,[\s\S]*?animation:none/);
console.log('PASS home activity shortcuts: authenticated status, ready/claimed/reset, wrong account and stale reply rejection, offline/raid, finite glow');
