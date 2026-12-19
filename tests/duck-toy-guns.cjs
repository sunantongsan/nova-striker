// Ten toy weapons and nine pieces of clothing: levels, crafting, colours, and one distinct result for each weapon.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'../features/duck-base'),game=fs.readFileSync(path.join(dir,'game.js'),'utf8');
const section=name=>{const a=game.indexOf('// ---- src/'+name+'.js ----\n');assert(a>0,name);return game.slice(a,game.indexOf('\n// ---- src/',a+10)+1);};
const e=new Function(`"use strict";
var stub=()=>new Proxy({},{get(t,k){if(!(k in t)){const a=Array.from({length:15},()=>({file:''}));a.byLevel=[null];t[k]={stages:a,rubble:{}};}return t[k];}});
var ART={buildings:stub(),turrets:stub(),walls:{},troops:{}},MAP=64,TEST=false,window={},duckText=v=>v,kitText=(a,b)=>b,clock=1e12,now=()=>clock,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
var noop=()=>{},sfx=noop,toast=noop,buzz=noop,hud=noop,builtFx=noop,baseChanged=noop,writeSave=()=>true,dirty=false,D;
`+['02-data','03-home','04-battle','08-field'].map(section).join('')+game.slice(game.indexOf('var KIT_NAMES='),game.indexOf('function kitLab('))+`
return{DUCK_GUNS,KIT_GUNS,KIT_NEED,KIT_POWER,KIT_CRAFT,KIT_GEAR,KIT_SHOTS,kitSlot,kitLevel,kitStats,kitPrice,kitImpact,kitStatus,kitShotSetup,kitFlight,kitName,kitTip,kitMissing,kitRecruit,startCraft,finishCrafts,armsOwned,recruitCost,
base(lv){D={res:{honey:1e7,tin:0,coin:9},builders:5,army:{},mods:{},buildings:[{id:1,k:'hq',lv:15,x:30,y:30},{id:2,k:'studio',lv,x:1,y:1},{id:3,k:'camp',lv:15,x:5,y:5},{id:4,k:'barracks',lv:15,x:9,y:9}]};return D;},pass(ms){clock+=ms;finishCrafts(clock);}};`)();
// Choice: 16 guns, six of each clothing, eight colours. Towers keep their six.
assert.equal(e.DUCK_GUNS.length,16);assert.equal(new Set(e.DUCK_GUNS).size,16);assert.equal(e.KIT_GUNS.length,6);
for(const slot of [0,1,2])assert.equal(Object.keys(e.KIT_GEAR).filter(i=>e.kitSlot(+i)===slot).length,6);
for(const i of [...e.DUCK_GUNS,...Object.keys(e.KIT_GEAR).map(Number)]){assert(e.kitName(i)&&e.kitTip(i),'words for '+i);assert(e.KIT_NEED[i]>=1&&e.KIT_NEED[i]<=11);if(i>=20)assert(e.KIT_CRAFT[i][0]>0&&e.KIT_CRAFT[i][1]>0);}
for(const i of e.DUCK_GUNS)assert(e.KIT_POWER[i]>0);
assert.equal(e.kitLevel([30,34,37,29],false),10);assert.equal(e.kitLevel([30,34,37,29,7],false),10);
for(const bad of [[30,34,37,29,8],[30,34,37,29,0],[34,30,37,20],[10,13,16,30],[10,13,16,6],[10,13,16],[10,13,16,4,1,1],['10',13,16,4]])assert.equal(e.kitLevel(bad,false),99,JSON.stringify(bad));
assert.equal(e.kitLevel([0,0,20,0],true),99,'towers refuse toy guns');
const old=e.kitStats([11,13,18,4],false,1);assert.deepEqual([old.power,old.delay,old.speed,old.heal,old.hp],[1.45,1.7,1,30,1]);
assert.equal(e.kitPrice([10,13,16,4],false,10,0),e.kitPrice([10,13,16,4,3],false,10,0),'feather dye is free');
// A new part is crafted in the workshop before it can be recruited with.
const D=e.base(10),design=[10,13,16,24];assert.deepEqual(e.kitMissing(design),[24]);assert(!e.kitRecruit(design,1));
assert(e.startCraft(D.buildings[1],'maker',24));assert(!e.startCraft(D.buildings[1],'maker',20),'one job at a time');e.pass(864e5);assert(e.armsOwned('maker',24));assert.deepEqual(e.kitMissing(design),[]);
const low=e.base(3);assert(!e.startCraft(low.buildings[1],'maker',29));
// Results. Targets: the one aimed at, two close by, one in line behind it, one far away.
function fire(id){
  const T=[[10,0],[10.8,.9],[9.4,-1],[13,0],[20,9]].map(([x,y],i)=>({id:i,x,y,hp:1000,max:1000})),duck={side:'duck',x:5,y:0,hp:50,max:200};
  const scene={buildings:T,cats:[],ducks:[],fx:[],aidClock:1,now:0};
  for(let n=0;n<(e.KIT_SHOTS[id]||1);n++){const s={fx:5,fy:0,t:0,dur:.5,dmg:100,target:T[0],from:duck};e.kitShotSetup(s,id,n);assert(s.dur>=.5);e.kitImpact(s,scene,(o,v)=>{o.hp-=v;});}
  return{T,duck,scene,lost:T.map(o=>Math.round(1000-o.hp))};
}
// The microphone makes a tower miss its beat, once every two seconds.
function beat(){const b={k:'slingshot',x:10,y:0,hp:9,max:9,cool:.1},scene={buildings:[b],cats:[],ducks:[],fx:[],aidClock:1,now:0};for(let i=0;i<2;i++)e.kitImpact({kit:28,n:0,fx:5,fy:0,dmg:1,target:b,from:{side:'duck',x:5,y:0}},scene,()=>{});assert(Math.abs(b.cool-.55)<1e-9);return true;}
const seen=new Set();for(const id of e.DUCK_GUNS.filter(i=>i>=20)){const r=fire(id);assert(r.lost[0]>=100,id+' hits its target');assert.equal(r.lost[4],0,id+' spares the far one');assert(r.scene.fx.some(f=>f.id===id));
  const sign=JSON.stringify([r.lost,!!r.T[0].sticky,!!r.T[0].foam,r.duck.hp>50,id===28&&beat()]);assert(!seen.has(sign),id+' is unlike the others '+sign);seen.add(sign);}
assert.deepEqual(fire(22).lost,[200,0,0,0,0]);assert.equal(fire(23).lost.filter(v=>v).length,3);assert(fire(26).lost[3]>0&&fire(26).lost[1]>0);assert(fire(25).duck.hp>50);assert(fire(20).T[0].garlic>1);assert(fire(21).T[0].sticky>1);
const stuck={fx:0,fy:0,t:.5,dur:.5};e.kitShotSetup(stuck,27,0);assert.equal(e.kitFlight(stuck),1);assert(stuck.t<stuck.dur,'the durian waits on its target');
for(const f of ['kit_parts','maker_20','maker_22','maker_24','maker_26','maker_28','maker_30','maker_31','maker_32'])assert(fs.statSync(path.join(dir,'assets',f+'.webp')).size>50000,f);
console.log('PASS toy weapons: 16 guns, 18 clothes, 8 colours, crafting gate and ten distinct results');
