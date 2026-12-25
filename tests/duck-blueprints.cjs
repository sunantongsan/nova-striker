const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'../features/duck-base'),game=fs.readFileSync(path.join(dir,'game.js'),'utf8'),bridge=fs.readFileSync(path.join(dir,'bridge.js'),'utf8');
function section(name){const a=game.indexOf('// ---- src/'+name+'.js ----\n');assert(a>0,name);return game.slice(a,game.indexOf('\n// ---- src/',a+10)+1);}
const engine=new Function(`"use strict";
var stub=()=>new Proxy({},{get(t,k){if(!(k in t)){const a=Array.from({length:15},()=>({file:''}));a.byLevel=[null];t[k]={stages:a,rubble:{}};}return t[k];}});
var ART={buildings:stub(),turrets:stub(),walls:{},troops:{}},MAP=64,TEST=false,window={},duckText=v=>v,now=Date.now,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
`+['02-data','03-home','04-battle','08-field'].map(section).join('')+`
var failure=false,writeSave=()=>!failure,sfx=()=>{},toast=()=>{},buzz=()=>{},hud=()=>{},baseChanged=()=>{},builtFx=()=>{};
`+game.slice(game.indexOf('function kitSave('),game.indexOf('function kitLab('))+`
var giveAllianceNest=()=>{},giveHoneyJars=()=>{},dirty=false,updateTankMarker=()=>{},kitText=x=>x;return {upgradeQuote,upgradeBuilding,bHp,capacity,towerRefit,towerResearch,towerKits,towerBuildQuote,bCost,bTime,kitCap,cleanTowerName,count,kitCount,specStart,specQuote,homeTick,buildVideoTime,kitPrice,kitInstall,kitStats,kitLevel,recruitCost,train,recruitCost,kitImpact,kitStatus,newGame,set:d=>D=d,fail:v=>failure=v};
`)();
const {kitPrice,kitInstall,kitStats,kitLevel,kitImpact,kitStatus}=engine;
const recruit=(a,quoted)=>{if(!d.maker)d.maker=a.slice();return quoted===engine.recruitCost('maker')&&!!engine.train('maker');};   // an old save's one design is slot one
const d=engine.newGame();engine.set(d);
d.buildings[0].lv=10;
const b={k:'slingshot',id:11,lv:1};
d.buildings.push(b,{k:'forge',id:12,lv:6},{k:'studio',id:13,lv:6});
const a=[1,3,2,8],soldier=[10,14,17,3],initial=d.res.honey=1000000;
d.towerKits={t1:{p:a.slice(),n:''}};
const full=engine.towerRefit(a),unit=kitPrice(soldier,false,10,0);
assert.equal(kitLevel(a,true),6);assert.equal(kitLevel(soldier,false),4);
assert.equal(kitLevel([0,0,4,0],true),1);
assert.equal(kitLevel([1,8,4,8],true),99);
assert.ok(kitStats(a,true,6).power>kitStats(a,true,1).power);
assert.ok(kitStats(soldier,false,6).speed>1);
assert.equal(kitStats([10,13,18,4],false,6).heal,30);
engine.fail(true);
assert.equal(kitInstall(b,a,full),false);assert.equal(d.res.honey,initial);assert.equal(b.kit,undefined);

engine.fail(false);
assert.equal(kitInstall(b,a,full-1),false);
assert.ok(kitInstall(b,a,full));assert.equal(kitInstall(b,a,full),false);assert.deepEqual(b.kit,a);
assert.ok(recruit(soldier,unit));assert.equal(d.army.maker,1);
assert.equal(recruit(soldier,unit),false); // eight spaces per duck
assert.equal(initial-d.res.honey,full+unit);
for(const id of [1,2,3,4,5,8]){
 const ducks=[0,1,2,3].map(x=>({x,y:0,hp:100}));
 const scene={ducks,aidClock:0,fx:[],now:0},target=ducks[0];
 const harm=(t,n)=>t.hp-=n;
 kitImpact({kit:id,from:{k:'slingshot'},target,dmg:10},scene,harm);
 assert.equal(target.hp,90);
 if(id===1){for(let i=0;i<3;i++)kitStatus(target,.5,harm);assert.ok(target.hp<84);assert.equal(target.burning,undefined);}
 if(id===5){assert.ok(kitStatus(target,.1,harm));assert.ok(kitStatus(target,.6,harm));assert.equal(kitStatus(target,.1,harm),false);}
 assert.equal(ducks.filter(o=>o.hp<100).length,[2,8].includes(id)?3:1);
}
console.log('PASS workshop prices, slots, rollback, stale quotes, troop capacity, projectile effects and unlocks');
assert(!game.includes('minimap'));
assert.deepEqual([0,1,2,3,4,5,6,7,11].map(engine.kitCap),[0,2,3,4,5,6,7,8,9]);
assert.equal(engine.cleanTowerName(' <พายุ> '),'พายุ');
assert.equal(kitStats([0,0,4,0],true,1).range,9.1);
assert.equal(kitStats(a,true,6).range,10.5);
assert.equal(kitStats(a,true,6,{rangeLv:6}).range,14);
assert.equal(kitStats(a,true,6,{powerLv:6}).power,1.5*kitStats(a,true,6).power);
const data=engine.newGame();engine.set(data);
const tower={k:'slingshot',kit:a,lv:2},other={...tower};
data.buildings.push(tower,other,{k:'forge',lv:6},{k:'slingshot',lv:1});
assert.equal(engine.kitCount(),2);assert.equal(engine.count('slingshot'),1);
data.res.honey=2000000;
engine.fail(true);assert(!engine.specStart(tower,'powerLv',2,true));assert.equal(data.res.honey,2000000);
engine.fail(false);
for(const key of ['powerLv','rangeLv']){
 for(let rank=2;rank<=6;rank++){
  const q=engine.specQuote(tower,key),before=data.res.honey;
  assert(engine.specStart(tower,key,rank,true));assert.equal(before-data.res.honey,q.price/2);
  assert.equal(tower.up.until-tower.up.start,q.minutes*60000);
  assert(!engine.specStart(tower,key,rank,true));tower.up.until=Date.now()-2;engine.homeTick();
  assert.equal(tower[key],rank);assert.equal(tower.lv,2);assert.equal(other[key],undefined);
 }
 if(key==="rangeLv")assert(!engine.specStart(tower,key,7,true));
}
assert.deepEqual([30,60,75,120,150,240,270,360,420].map(x=>engine.buildVideoTime(x*60000)/60000),[0,10,15,30,40,90,120,210,270]);
// Rebuilding from the catalog and placing from the forge share a fresh, full-price quote.
for(let hq=5;hq<=15;hq++){
 data.buildings[0].lv=hq;data.jarVersion=0;
 const light=[0,0,4,0],cheap=engine.towerBuildQuote(light),heavy=engine.towerBuildQuote([1,2,8,8]);
 assert.equal(cheap.amount,engine.bCost('slingshot',1)+engine.towerRefit(light));
 assert(engine.towerRefit(light)<kitPrice(light,true,hq)*.26);assert.equal(engine.towerResearch(light,1).price,kitPrice(light,true,hq));
 assert.equal(cheap.ms,Math.ceil(cheap.amount*3/10000)*60000);
 assert(heavy.amount>cheap.amount&&heavy.ms>cheap.ms);
 assert.deepEqual(engine.towerBuildQuote([0,5,4,0]),cheap);
 if(hq===5||hq===10||hq===15)console.log(hq,cheap,heavy);
}

const forge=data.buildings.find(b=>b.k==='forge');
data.res.honey=10000000;
for(const [rank,price,hours] of [[7,500000,12],[8,1000000,24],[9,2000000,48]]){
 forge.lv=rank-2;
 assert(!engine.specStart(tower,'powerLv',rank));
 forge.lv++;
 const before=data.res.honey;
 assert(engine.specStart(tower,'powerLv',rank));
 assert.equal(before-data.res.honey,price);
 assert.equal(tower.up.until-tower.up.start,hours*3600000);
 tower.up.until=Date.now()-1;engine.homeTick();
 assert.equal(tower.powerLv,rank);
 assert.equal(kitStats(a,true,8,tower).power,kitStats(a,true,8).power*(1+.1*(rank-1)));
}
assert.equal(engine.specQuote(tower,'powerLv'),null);
for(let hq=5;hq<=15;hq++){
 data.buildings[0].lv=hq;data.jarVersion=0;
 for(const kit of [[0,0,4,0],a,[1,0,29,29,29,29]]){
  let prev=engine.towerBuildQuote(kit);
  for(let lv=1;lv<Math.min(hq+1,15);lv++){
   const q=engine.upgradeQuote({k:'slingshot',kit,lv});
   assert(q.amount>prev.amount && q.ms>prev.ms && q.amount<=engine.capacity('honey'));
   assert(q.amount>engine.bCost('slingshot',lv+1));
   assert.equal(engine.upgradeQuote({k:'slingshot',lv}).amount,engine.bCost('slingshot',lv+1));
   prev=q;
  }
 }
}
const quote=engine.upgradeQuote(tower),balance=data.res.honey;
engine.fail(true);assert(!engine.upgradeBuilding(tower,false,quote));engine.fail(false);
assert.equal(data.res.honey,balance);assert(!tower.up);
assert(engine.upgradeBuilding(tower,true,quote));
assert.equal(balance-data.res.honey,Math.ceil(quote.amount/2));
assert.equal(tower.up.until-tower.up.start,quote.ms);
tower.up.until=Date.now()-1;engine.homeTick();
assert.equal(tower.lv,3);assert.equal(tower.powerLv,9);
console.log('PASS custom tower upgrades, HQ capacity, rollback, half price, ranks 7-9');
