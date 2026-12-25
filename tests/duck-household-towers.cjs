// Popcorn, microwave and hair dryer: unlocks, art on disk, targets, heat, push and translated words.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'../features/duck-base'),game=fs.readFileSync(path.join(dir,'game.js'),'utf8'),bridge=fs.readFileSync(path.join(dir,'bridge.js'),'utf8');
const section=name=>{const a=game.indexOf('// ---- src/'+name+'.js ----\n');assert(a>0,name);return game.slice(a,game.indexOf('\n// ---- src/',a+10)+1);};
const e=new Function(`"use strict";
var stub=()=>new Proxy({},{get(t,k){if(!(k in t)){const a=Array.from({length:15},()=>({file:''}));a.byLevel=[null];t[k]={stages:a,rubble:{}};}return t[k];}});
var ART={buildings:stub(),turrets:stub(),walls:{},troops:{}},MAP=64,TEST=false,window={},renderFraction=null,duckText=v=>v,now=Date.now,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
var noop=()=>{},sfx=noop,toast=noop,buzz=noop,burst=noop,crashFx=noop,muzzleFx=noop,meleeFx=noop,impactFx=noop,emitSmoke=noop,shake=noop,finishPlayerRaid=noop,heroCaption=noop,cancelCommandBox=noop,signalHqDefense=noop,canvas={},dirty=false;
`+['02-data','03-home','04-battle','08-field'].map(section).join('')+`
return{B,U,ART,HOUSEHOLD,maxCount,bCost,HONEY_CAP,scene(k,units){setField(0);var b={id:1,k:k,x:40,y:40,lv:1,hp:999,max:999,cool:0,aim:0,dead:false};
  R={buildings:[b],troops:units,ducks:units,cats:[],shots:[],fx:[],taken:{},aidZones:[],aidClock:0,now:1e6,tick:0,routeCache:new Map(),groundRevision:0};
  return{b,R,run(s){for(var i=0;i<s*20;i++){R.tick++;R.now+=50;turretTick(b,.05);R.troops.forEach(function(t){if(t.blow)blowTick(t,.05);});R.shots=R.shots.filter(function(q){return!shotTick(q,.05);});}}};}};`)();
const duck=(kind,x,y,hp=1e5)=>({side:'duck',kind,x,y,hp,max:hp,face:0});
for(const [k,rows] of Object.entries({popcorn:{8:0,9:1,10:2,15:2},microwave:{10:0,11:1,12:2,15:2},dryer:{12:0,13:1,15:1}})){
  for(const hq in rows)assert.equal(e.maxCount(k,+hq),rows[hq],k+' at house '+hq);
  for(let lv=1;lv<=15;lv++){const a=e.ART.turrets[k].stages.byLevel[lv];assert(fs.statSync(path.join(dir,'assets',a.file)).size>20000,a.file);}
  assert(e.bCost(k,1)>0&&e.bCost(k,15)<=e.HONEY_CAP[15],k+' is affordable');
  assert(bridge.includes('"'+e.B[k].name+'":'));const brief=new RegExp('\\n  '+k+": duckText\\('([^']+)'\\)").exec(game)[1];assert(bridge.includes('"'+brief+'":'),k+' brief');
}
for(const f of ['forge','studio'])for(const n of [2,3])assert(fs.existsSync(path.join(dir,'assets','nd_'+f+'_'+n+'.webp')));
// Popcorn hits a flock and leaves the ground alone.
let air=[duck('plane',45,41),duck('plane',45.6,41.4)],foot=duck('fork',45,41),s=e.scene('popcorn',[...air,foot]);s.run(3);
assert(air.every(t=>t.hp<t.max));assert.equal(foot.hp,foot.max);
// The beam keeps its target and climbs to six times the damage.
const a=duck('egret',45,41),near=duck('fork',46,41);s=e.scene('microwave',[a,near]);s.run(1);const early=a.max-a.hp;near.x=43;s.run(3);const before=a.hp;s.run(1);
assert.equal(near.hp,near.max);assert((before-a.hp)>=early*4,'heat builds up');a.dead=true;s.run(.5);assert(near.hp<near.max&&s.b.heat<1,'a new target starts cold');
// The dryer pushes a small duck further than a giant egret, and never into a building.
const small=duck('fork',44,41),big=duck('egret',44,41.2),flyer=duck('plane',44,41);s=e.scene('dryer',[small,big,flyer]);s.run(1);
assert(small.x>45.2&&big.x>44.3&&big.x<small.x-.5&&flyer.x===44&&flyer.hp===flyer.max);
const stuck=duck('fork',44,41);s=e.scene('dryer',[stuck]);s.R.buildings.push({id:2,k:'lab',x:45,y:40,lv:1,hp:9,max:9,cool:0,aim:0});s.run(1);assert(stuck.x<45.01);
console.log('PASS household towers: unlocks, art, flock burst, rising beam, push and translations');
