const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'../features/duck-base'),game=fs.readFileSync(path.join(dir,'game.js'),'utf8'),bridge=fs.readFileSync(path.join(dir,'bridge.js'),'utf8');
function section(name){const a=game.indexOf('// ---- src/'+name+'.js ----\n');assert(a>0,name);return game.slice(a,game.indexOf('\n// ---- src/',a+10)+1);}
const engine=new Function(`"use strict";
var stub=()=>new Proxy({},{get(t,k){if(!(k in t)){const a=Array.from({length:15},()=>({file:''}));a.byLevel=[null];t[k]={stages:a,rubble:{}};}return t[k];}});
var ART={buildings:stub(),turrets:stub(),walls:{},troops:{}},MAP=64,TEST=false,window={},duckText=v=>v,now=Date.now,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
`+['02-data','03-home','04-battle','08-field'].map(section).join('')+`
return {B,U,adoptHoney,bCost,originalCost,capacity,maxCount,bMaxLv,rate,tankCapacity,collectTanks,recruitOpen,
  set:d=>{D=d;},equipmentFor,honeyBounty,HONEY_CAP,AIR_LEVEL,train,recruitCost,newGame};`)();
const {B,U,adoptHoney,bCost,originalCost,capacity,maxCount,bMaxLv,rate,tankCapacity,recruitOpen}=engine;
const t=1e10,d=engine.newGame();engine.set(d);
assert.equal(d.buildings.filter(b=>b.k==='honeypump').length,2);
assert.equal(engine.recruitCost('fork'),24);
assert.equal(recruitOpen('balloon'),false);
assert.deepEqual(Object.keys(U).filter(k=>U[k].air&&!U[k].hidden).sort(),Object.keys(engine.AIR_LEVEL).sort());
for(let l=1;l<=15;l++){
  d.buildings.find(b=>b.k==='hq').lv=l;
  const cap=capacity('honey');
  assert.ok(rate({lv:l})*maxCount('honeypump',l)*8<=cap);
  assert.equal(tankCapacity({lv:l}),rate({lv:l})*8);
  if(l<15)assert.ok(bCost('hq',l+1)<=cap);
  for(const [k,v] of Object.entries(B)){
    if(v.retired){assert.equal(maxCount(k,l),0);continue;}
    if(k==='hq'||!maxCount(k,l))continue;
    for(let rank=1;rank<=bMaxLv(k,l);rank++)assert.ok(bCost(k,rank)>=0 && bCost(k,rank)<=cap,k+' '+rank+' HQ '+l);
  }
}
assert.equal(maxCount('forge',4),0);assert.equal(maxCount('studio',5),1);
assert.equal(engine.honeyBounty({k:'wall',lv:15}),0);
assert.equal(engine.honeyBounty({k:'hq',lv:15}),425000);
const old={t,army:{},res:{coin:3027,honey:40000000,veggie:123,syrup:5},
 buildings:['hq','barracks','honeypump','veggieblender','syrupstove','honeyjar','veggiejar','syrupjar'].map((k,id)=>({k,id,lv:k==='barracks'?15:k==='hq'?14:1}))};
old.buildings[2].stock=17;old.buildings[3].stock=10;old.buildings[4].stock=4;
old.buildings[5].up={until:t+50000,to:2};
const expected=40000000+123+100+17+10+80+originalCost('honeyjar',2)+old.buildings.slice(4).reduce((n,b)=>n+originalCost(b.k,1),0);
adoptHoney(old,t);engine.set(old);
assert.equal(old.res.honey,expected);assert.equal(old.res.coin,3027);assert.equal(old.res.veggie+old.res.syrup,0);
assert.ok(recruitOpen('fan'));assert.equal(old.buildings.length,4);
assert.deepEqual(adoptHoney(structuredClone(old),t+1000),old);
old.buildings[2].stock=100;assert.equal(engine.collectTanks(old.buildings,false),false);
assert.equal(old.res.honey,expected);
console.log('PASS 15 house levels, capacity, over-cap, prepaid refunds, legacy air, idempotent save and raid prizes');
