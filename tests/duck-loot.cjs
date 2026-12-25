// Prize boxes and fitted items: contents settle before the choice, nothing is lost or duplicated, art is complete and the patch fits.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'../features/duck-base'),game=fs.readFileSync(path.join(dir,'game.js'),'utf8');
const loot=game.slice(game.indexOf('// ---- src/096-loot.js ----'),game.indexOf('// ---------- in the field ----------'));
const e=new Function(`"use strict";var rollChest,CRY={},ATK_KIND={},ART={troops:{}},FIELD_DRILL=false,screen='home',dirty,saves=true,clock=1.8e12,D,U={fork:{hp:45,dmg:9},sling:{hp:22,dmg:8}},B={},HONEY_LIMIT=[0,900,3600,10800],hq=3;
var chestReady=()=>{},kitText=(a,b)=>b,duckText=v=>v,noop=()=>{},sfx=noop,buzz=noop,toast=noop,hud=noop,now=()=>clock,hqLv=()=>hq,recruitOpen=()=>true,writeSave=()=>saves,maxCount=(k,l)=>l>=({slingshot:1,boxtower:2,carrottower:3})[k]?1:0;
var pay=(r,n)=>D.res[r]>=n&&(D.res[r]-=n,true);`+loot.slice(0,loot.indexOf('function chestSprite('))+loot.slice(loot.indexOf("function lootStall("),loot.indexOf('// ---------- the store ----------'))+`
return{LOOT,U,roll:(...a)=>rollChest(...a),take:chestTake,lootAdd,lootFit,lootMerge,lootCount,lootFree,lootStall,lootBuy,base(l=3,honey=1e5){hq=l;D={res:{honey}};return D;},save(v){saves=v;},pass(ms){clock+=ms;}};`)();
let D=e.base(1);
// First win: the rocket, always. No new stars, no boxes.
for(const picks of [1,2]){D=e.base(1);const p=e.roll(1,3,3);assert.equal(p.boxes.length,3);assert(!p.boxes.some(b=>b.i==='rocket'));p.picks=picks;
  for(let n=0;n<picks;n++){assert.equal(e.lootCount('rocket',1),0);assert(e.take(n));}
  assert.equal(e.lootCount('rocket',1),1);assert.equal(Object.keys(D.loot.bag).length,picks+1,'different prizes, and the rocket');assert(!D.loot.pend);assert.equal(e.take(2),null);assert(!e.roll(2,3,3).gift);}
assert.equal(e.roll(1,3,0),null);assert.equal(e.roll(2,0,0),null);
// Contents by stars; only towers the base can own; settled once.
const seen=new Set();
for(let n=0;n<600;n++){const st=1+n%3,lv=1+n%4;e.base(lv);D=e.base(lv);D.loot={bag:{},on:{},first:2};const p=e.roll(5,st,1),frozen=JSON.stringify(p.boxes),rare=p.boxes.filter(b=>b.i&&e.LOOT[b.i].rare).length;
  assert.equal(p.boxes.length,st===3?3:2);assert.equal(rare,st===3?1:0);assert.equal(p.boxes.filter(b=>b.honey).length,st===1?1:0);
  for(const b of p.boxes)if(b.i){seen.add(b.i);if(lv<3)assert(e.LOOT[b.i].at!=='carrottower');if(lv<2)assert(e.LOOT[b.i].at!=='boxtower');}
  p.picks=n%2?2:1;const a=e.take(0);assert.equal(JSON.stringify(p.boxes),frozen);assert(a);assert.equal(!!D.loot.pend,p.picks===2);const again=e.take(0);assert.equal(again,null,'one box opens once');const b=e.take(1);assert.equal(!!b,p.picks===2);assert.equal(e.take(2),null);}
assert.equal(seen.size,8,'every item can drop');
// Wear, move, take off, merge.
D=e.base();e.lootAdd('pot',1,1);assert(e.lootFit('fork','pot',1));assert.equal(e.lootFree('pot',1),0);assert(e.lootFit('sling','pot',1),'moves over');assert.equal(D.loot.on.fork,undefined);
assert(!e.lootFit('slingshot','pot',1));assert(!e.lootFit('fork','rocket',1),'not owned');assert(e.lootFit('sling'));assert.equal(e.lootCount('pot',1),1);
e.lootAdd('pot',1,2);assert(e.lootFit('fork','pot',1));assert(!e.lootMerge('pot',1),'a worn piece is never melted');e.lootAdd('pot',1,1);assert(e.lootMerge('pot',1));assert.deepEqual(D.loot.bag.pot,[1,1,0]);
D.playerAttack={};assert(!e.lootFit('fork'));delete D.playerAttack;
// A failed save changes nothing.
D.loot.pend={boxes:[{honey:500},{i:'ice'}],picks:1,open:[],look:1};const was=JSON.stringify(D);e.save(false);assert.equal(e.take(0),null);assert(!e.lootFit('fork'));assert.equal(JSON.stringify(D),was);assert(!e.lootBuy(e.lootStall()[0].i));e.save(true);assert.equal(D.res.honey,1e5);
// The stall keeps its three pieces for the day and sells each once.
D=e.base();const s=e.lootStall();assert.equal(new Set(s.map(o=>o.i)).size,3);assert(e.lootBuy(s[0].i));assert.equal(D.res.honey,1e5-s[0].price);assert(!e.lootBuy(s[0].i));assert.deepEqual(e.lootStall().map(o=>o.i),s.map(o=>o.i));e.pass(864e5);assert(!e.lootStall()[0].sold);
// Artwork.
const has=f=>assert(fs.statSync(path.join(dir,'assets',f+'.webp')).size>3000,f);
for(const i of Object.keys(e.LOOT))has('loot_'+i);['carton','toolbox','treasure'].forEach(b=>has('loot_'+b));
for(const k of ['sling','box','carrot'])for(let l=1;l<=15;l++)has(k+'_'+String(l).padStart(2,'0'));
for(const k of ['fork_pot','sling_pot','sling_rocket'])['u_','raid_u_','p_'].forEach(p=>has(p+k));
assert(!/charmOf\(b\)[^;]*online/.test(game));
console.log('PASS prize boxes: contents, picks, fitting, merging, stall and artwork');
