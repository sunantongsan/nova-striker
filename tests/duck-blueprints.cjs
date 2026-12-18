const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'../features/duck-base'),game=fs.readFileSync(path.join(dir,'game.js'),'utf8'),bridge=fs.readFileSync(path.join(dir,'bridge.js'),'utf8');
function section(name){const a=game.indexOf('// ---- src/'+name+'.js ----\n');assert(a>0,name);return game.slice(a,game.indexOf('\n// ---- src/',a+10)+1);}
const engine=new Function(`"use strict";
var stub=()=>new Proxy({},{get(t,k){if(!(k in t)){const a=Array.from({length:15},()=>({file:''}));a.byLevel=[null];t[k]={stages:a,rubble:{}};}return t[k];}});
var ART={buildings:stub(),turrets:stub(),walls:{},troops:{}},MAP=64,TEST=false,window={},duckText=v=>v,now=Date.now,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
`+['02-data','03-home','04-battle','08-field'].map(section).join('')+`
var failure=false,writeSave=()=>!failure,sfx=()=>{},toast=()=>{},buzz=()=>{},hud=()=>{},baseChanged=()=>{},builtFx=()=>{};
`+game.slice(game.indexOf('function kitSave('),game.indexOf('function kitLab('))+`
return {kitPrice,kitInstall,kitStats,kitLevel,kitRecruit,recruitCost,kitImpact,kitStatus,newGame,set:d=>D=d,fail:v=>failure=v};
`)();
const {kitPrice,kitInstall,kitStats,kitLevel,kitRecruit,kitImpact,kitStatus}=engine;
const d=engine.newGame();engine.set(d);
d.buildings[0].lv=10;
const b={k:'slingshot',id:11,lv:1};
d.buildings.push(b,{k:'forge',id:12,lv:6},{k:'studio',id:13,lv:6});
const a=[1,3,2,8],soldier=[10,14,17,3],initial=d.res.honey=1000000;
const full=kitPrice(a,true,10),unit=kitPrice(soldier,false,10,0);
assert.equal(kitLevel(a,true),6);assert.equal(kitLevel(soldier,false),4);
assert.equal(kitLevel([0,0,4,0],true),1);
assert.equal(kitLevel([1,8,4,8],true),99);
assert.ok(kitStats(a,true,6).power>kitStats(a,true,1).power);
assert.ok(kitStats(soldier,false,6).speed>1);
assert.equal(kitStats([10,13,18,4],false,6).heal,30);
engine.fail(true);
assert.equal(kitInstall(b,a,full),false);assert.equal(d.res.honey,initial);assert.equal(b.kit,undefined);
assert.equal(kitRecruit(soldier,unit),false);assert.equal(d.res.honey,initial);assert.equal(d.maker,undefined);
engine.fail(false);
assert.equal(kitInstall(b,a,full-1),false);
assert.ok(kitInstall(b,a,full));assert.equal(kitInstall(b,a,full),false);assert.deepEqual(b.kit,a);
assert.ok(kitRecruit(soldier,unit));assert.equal(d.army.maker,1);
assert.equal(kitRecruit([10,14,17,2],unit),false);
assert.equal(kitRecruit(soldier,unit),false); // eight spaces per duck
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
