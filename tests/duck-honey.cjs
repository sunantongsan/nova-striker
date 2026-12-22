const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'../features/duck-base'),game=fs.readFileSync(path.join(dir,'game.js'),'utf8'),bridge=fs.readFileSync(path.join(dir,'bridge.js'),'utf8');
function section(name){const a=game.indexOf('// ---- src/'+name+'.js ----\n');assert(a>0,name);return game.slice(a,game.indexOf('\n// ---- src/',a+10)+1);}
const engine=new Function(`"use strict";
var stub=()=>new Proxy({},{get(t,k){if(!(k in t)){const a=Array.from({length:15},()=>({file:''}));a.byLevel=[null];t[k]={stages:a,rubble:{}};}return t[k];}});
var ART={buildings:stub(),turrets:stub(),walls:{},troops:{}},MAP=64,TEST=false,window={},duckText=v=>v,now=Date.now,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
var noop=()=>{},sfx=noop,toast=noop,buzz=noop,burst=noop,crashFx=noop;
`+['02-data','03-home','04-battle','08-field'].map(section).join('')+`
return {B,U,adoptHoney,bCost,originalCost,capacity,maxCount,bMaxLv,rate,tankCapacity,collectTanks,recruitOpen,
  setField,set:d=>{D=d;},HONEY_HOUSE,JAR_CAP,JAR_COST,jarPrize,jarTotal,honeyRoom,honeyFill,catBase,startRaid,damage,raid:()=>R,equipmentFor,honeyBounty,HONEY_CAP,AIR_LEVEL,train,recruitCost,newGame};`)();
const {B,U,adoptHoney,bCost,originalCost,capacity,maxCount,bMaxLv,rate,tankCapacity,recruitOpen}=engine;
const t=1e10,d=engine.newGame();engine.set(d);
assert.equal(d.buildings.filter(b=>b.k==='honeypump').length,2);
assert.equal(engine.recruitCost('fork'),24);
assert.equal(recruitOpen('balloon'),false);
assert.deepEqual(Object.keys(U).filter(k=>U[k].air&&!U[k].hidden).sort(),Object.keys(engine.AIR_LEVEL).sort());
for(let l=1;l<=15;l++){
  d.buildings.find(b=>b.k==='hq').lv=l;
  // The house alone pays for a bottle, last level's bottles pay for everything new, and a full set holds what the house used to.
  const house=engine.HONEY_HOUSE[l],most=maxCount('honeyjar',l),jar=lv=>Array.from({length:most},(_,i)=>({id:900+i,k:'honeyjar',lv,x:0,y:0}));
  assert.equal(most,[1,1,2,2,3,3,4,4,5][Math.min(8,l-1)]);assert.equal(bMaxLv('honeyjar',l),l);
  assert.ok(bCost('honeyjar',l)<=house&&bCost('honeyjar',l)>(l>1?bCost('honeyjar',l-1):0));
  assert.ok(engine.honeyRoom([{k:'hq',lv:l},...jar(l)])>=engine.HONEY_CAP[l]);
  if(l>1&&l<15)assert.ok(bCost('hq',l+1)<=engine.honeyRoom([{k:'hq',lv:l},...jar(l-1)]),'next house '+l);
  d.buildings=d.buildings.filter(b=>b.k!=='honeyjar').concat(jar(l));
  const cap=capacity('honey');d.res.honey=cap/2;assert.equal(engine.honeyFill(),.5);
  assert.equal(engine.jarTotal(d.buildings,.5),most*Math.floor(engine.JAR_CAP[l]*.1));
  assert.ok(engine.jarTotal(d.buildings,1)<=cap*.2);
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
// A cat bottle leaks whole drops while it is hit and gives exactly its share when it breaks.
engine.setField(0);engine.set(engine.newGame());engine.startRaid(20);const R=engine.raid(),pot=R.buildings.find(b=>b.k==='honeyjar');
assert.ok(pot&&pot.jarAll>0);assert.equal(engine.catBase(2).buildings.filter(b=>b.k==='honeyjar').length,0);
engine.damage(pot,pot.max/2,null);assert.equal(R.taken.honey,Math.floor(pot.jarAll/2));engine.damage(pot,pot.max,null);
assert.equal(R.taken.honey,pot.jarAll+engine.honeyBounty(pot));assert.equal(R.jarTaken,pot.jarAll);
// The first village holds three bottles and its first win pays for the second duck house; replaying it pays far less.
engine.set(engine.newGame());const debut=engine.catBase(1);assert.equal(debut.buildings.filter(b=>b.k==='honeyjar').length,3);
assert.ok(debut.loot.honey>=bCost('hq',2));const again=engine.newGame();again.catStars={1:3};engine.set(again);assert.ok(engine.catBase(1).loot.honey<debut.loot.honey/2);
console.log('PASS bottles, 15 house levels, capacity, over-cap, prepaid refunds, legacy air, idempotent save and raid prizes');
