const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('features/duck-base/game.js','utf8');
const html = fs.readFileSync('features/duck-base/index.html','utf8');
const extract = (a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)+a.length));
let level=3, busy=0, funds=1000, have=0, max=2, forge=4, need=1, made=0, full=false;
const classes=new Set(), detail={dataset:{},textContent:'',innerHTML:''}, n={textContent:''};
const card={dataset:{k:'test',group:'2'},classList:{toggle(k,v){if(v)classes.add(k);else classes.delete(k);}},querySelector(s){return s==='.n'?n:s==='.build-detail'?detail:null;}};
const body={querySelector:()=>null,querySelectorAll:s=>s==='.card[data-k]'||s==='.cards .card'?[card]:[]};
const ctx=vm.createContext({
  B:{test:{max:[0,0,2],unlock:3,time:8,res:'honey'}},
  D:{builders:2}, RES:{honey:{name:'น้ำผึ้ง'}}, document:{documentElement:{lang:'th'}}, window:{},
  duckText:s=>s, kitText:(th,en)=>th, maxCount:()=>max, count:()=>have,hqLv:()=>level,busyBuilders:()=>busy,
  bCost:()=>100,canPay:(r,v)=>funds>=v, hudText:(el,v)=>el.textContent=v, constructionPrice:()=>'<span>100</span>',
  buildNews:()=>({fresh:{}}), BUILDER_PRICES:[], towerKits:()=>({t1:{p:[1]}}),stationLevel:()=>forge,
  kitRulesOk:()=>true,kitGuns:a=>a,kitLevel:()=>need,towerMade:()=>made,TOWER_EACH:3,kitFull:()=>full,towerBuildQuote:()=>({amount:100})
});
vm.runInContext(extract('function buildAvailability(', 'function towerBuildLabel(')+extract('function setCatalogState(', 'function buildMenu(')+extract('function towerAvailability(', 'function craftCoins('),ctx);
function state(expected, reason) {
  ctx.refreshBuildCatalog(body);
  assert.equal(card.dataset.buildState,expected);
  assert.equal(classes.has('locked'),expected==='locked');
  assert.equal(classes.has('off'),expected!=='ready');
  assert.equal(card.blockReason,reason);
}
state('ready','');assert.match(detail.innerHTML,/100/);
have=1;state('ready','');assert.equal(n.textContent,'1/2');
have=2;state('complete','สร้างครบแล้ว');
max=0;level=2;have=0;state('locked','อัปบ้านเป็ดเป็นเลเวล 3 เพื่อปลดล็อก');assert(n.hidden);
max=2;level=3;busy=2;state('waiting','เป็ดช่างไม่ว่าง');assert(!n.hidden);
busy=0;funds=99;state('waiting','น้ำผึ้ง ไม่พอ');
funds=100;state('ready','');
const towerState=expected=>assert.equal(ctx.towerAvailability('t1').status,expected);
towerState('ready');need=5;towerState('locked');need=1;made=3;towerState('complete');made=0;full=true;towerState('locked');forge=8;towerState('complete');full=false;busy=2;towerState('waiting');busy=0;funds=0;towerState('waiting');funds=100;towerState('ready');
assert.match(html,/animation:duck-build-ready 1\.35s ease-out 2/);
assert.match(html,/data-build-state=locked[\s\S]*?filter:grayscale\(1\);opacity:\.48/);
assert.match(html,/prefers-reduced-motion:reduce[^\n]*data-build-state=ready[^\n]*animation:none/);
console.log('PASS catalog state: available, partial, complete, locked, busy, insufficient funds; custom tower states; finite animation and reduced motion');
