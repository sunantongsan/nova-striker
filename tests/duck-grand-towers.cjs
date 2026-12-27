// Custom towers with one to four weapons on two storeys, seventeen weapons, and the slingshot machine gun.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'../features/duck-base'),game=fs.readFileSync(path.join(dir,'game.js'),'utf8');
const section=name=>{const a=game.indexOf('// ---- src/'+name+'.js ----\n');assert(a>0,name);return game.slice(a,game.indexOf('\n// ---- src/',a+10)+1);};
const e=new Function(`"use strict";
var stub=()=>new Proxy({},{get(t,k){if(!(k in t)){const a=Array.from({length:15},()=>({file:''}));a.byLevel=[null];t[k]={stages:a,rubble:{}};}return t[k];}});
var ART={buildings:stub(),turrets:stub(),walls:{},troops:{}},MAP=64,TEST=false,window={},duckText=v=>v,kitText=(a,b)=>b,now=()=>1e12,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
var noop=()=>{},sfx=noop,toast=noop,muzzleFx=noop,signalHqDefense=noop,D;
`+['02-data','03-home','04-battle','08-field'].map(section).join('')+game.slice(game.indexOf('var KIT_NAMES='),game.indexOf('function kitPortrait('))+`
R=null;return{TOWER_GUNS,DUCK_GUNS,KIT_NEED,KIT_SHOTS,kitGuns,kitForce,kitLevel,kitStats,kitPrice,kitImpact,kitShotSetup,kitFlight,kitName,towerTip,turretTick,shotTick,U,setR(v){R=v;}};`)();
const four=[1,3,19,1,24,28];
assert.equal(e.TOWER_GUNS.length,26);assert.equal(new Set(e.TOWER_GUNS).size,26);for(const id of e.DUCK_GUNS)assert(e.TOWER_GUNS.includes(id));
for(const id of e.TOWER_GUNS){assert(e.kitName(id)&&e.towerTip(id));assert(e.kitForce(id,true)>0);assert.equal(e.kitLevel([0,0,id,0],true),e.KIT_NEED[id]);}
// Sockets open one workshop level at a time; the machine gun is there from the first.
assert.deepEqual([[0,0,19,0],[0,0,19,19],[0,0,19,19,19],[0,0,19,19,19,19]].map(a=>e.kitLevel(a,true)),[1,2,3,4]);
for(const bad of [[0,0,0,4],[0,0,4,0,4],[0,0,4,4,0],[0,0,4,4,4,0],[0,0,4,4,4,4,4],[0,0,4,4,30],[0,0,4,6],[2,0,4,0],[0,6,4,0],[0,0,4],[0,0,4,4,'4']])assert.equal(e.kitLevel(bad,true),99,JSON.stringify(bad));
assert.equal(e.kitLevel([10,13,16,4,1,1],false),99);
// Towers built before keep their numbers; every weapon added makes the tower stronger, tougher and dearer.
assert.deepEqual(e.kitStats([0,0,4,0],true,1),{power:1.12,delay:1.12,hp:1,range:9.1});assert.deepEqual(e.kitStats([1,0,4,2],true,1),{power:.76,delay:1.32,hp:1.32,range:10.5});
const rows=[[1,0,4,0],[1,0,4,4],[1,0,4,4,4],[1,0,4,4,4,4]].map(a=>({p:e.kitStats(a,true,5).power*e.kitGuns(a).length,h:e.kitStats(a,true,5).hp,c:e.kitPrice(a,true,12)}));
for(let i=1;i<4;i++){assert(rows[i].p>rows[i-1].p*1.1);assert(rows[i].h>=rows[i-1].h);assert(rows[i].c>rows[i-1].c);}
assert(rows[3].c<2*rows[1].c,'one full tower costs less than two with a pair each');assert.equal(e.kitPrice([0,5,4,0],true,12),e.kitPrice([0,0,4,0],true,12));
// A real volley: every socket fires, and the six stones of the machine gun leave one after another.
const duck=(x,y,id)=>({id,side:'duck',kind:'giant',x,y,hp:1e5,max:1e5}),tower=kit=>({id:1,k:'slingshot',x:10,y:10,lv:5,hp:1000,max:1000,cool:0,aim:0,kit,parts:e.kitStats(kit,true,5)});
function volley(kit,ducks,air,rank=1,lv=5){const b=tower(kit);b.lv=lv;b.parts=e.kitStats(kit,true,5,{powerLv:rank});const R={buildings:[b],troops:ducks,ducks,cats:[],shots:[],fx:[],aidZones:[],aidClock:1,now:1,tick:0};if(air)ducks.forEach(o=>o.kind='plane');e.setR(R);e.turretTick(b,.05);return R;}
const R=volley(four,[duck(14,11,1),duck(14.6,11.4,2)]);
assert.deepEqual([...new Set(R.shots.map(s=>s.kit))],[19,1,24,28]);assert.equal(R.shots.filter(s=>s.kit===19).length,6);
const burst=R.shots.filter(s=>s.kit===19).map(s=>s.t);assert.equal(burst[0],0);for(let i=1;i<6;i++)assert(Math.abs(burst[i-1]-burst[i]-.13)<1e-9);
const late=R.shots.find(s=>s.kit===19&&s.n===5);e.shotTick(late,.05);assert.equal(late.x,late.fx,'a stone waits in the barrel');assert.equal(e.kitFlight(late),0);
for(const s of R.shots)for(let t=0;t<200&&!e.shotTick(s,.05);t++);assert(R.troops.every(o=>o.hp<1e5&&Number.isFinite(o.hp)));
assert.equal(volley([0,0,19,0],[duck(14,11,1)],true).shots.length,0,'stones stay on the ground');assert(volley([0,0,29,0],[duck(14,11,1)],true).shots.length);assert(volley([0,0,19,19,19,3],[duck(14,11,1)],true).shots.length);
// What the toys do to ducks, and to the tower.
function hit(id,dead){const T=[duck(14,11,1),duck(14.5,11.3,2),duck(30,30,3)],from=tower([0,0,id,0]);from.hp=500;if(dead)T[0].dead=true;
  e.kitImpact({kit:id,n:0,fx:11,fy:11,dmg:100,target:T[0],from},{ducks:T,buildings:[],cats:[],fx:[],aidClock:1,now:1},(o,n)=>{o.hp-=n;});return{T,from};}
assert(hit(21).T[0].sticky>1);assert(hit(20).T[0].garlic>1);assert(hit(25).from.hp>500,'the vacuum mends its tower');assert(hit(28).T[0].cool>0);
const sweep=hit(19,true).T;assert(sweep[0].hp===1e5&&sweep[1].hp<1e5&&sweep[2].hp===1e5,'the burst moves on to the nearest duck');
const files=fs.readdirSync(path.join(dir,'assets')).filter(f=>f.startsWith('forge_'));assert.deepEqual(files.sort(),e.TOWER_GUNS.map(String).concat('b1','b2','x1','x2').map(n=>'forge_'+n+'.webp').sort());
console.log('PASS grand towers: 26 weapons, four sockets on two decks, machine-gun bursts, prices and effects');

for(const id of e.TOWER_GUNS){
 const shot=(r,lv)=>volley([0,0,id,0],[duck(id===46?17:14,11,1)],false,r,lv).shots[0].dmg;
 assert(shot(9,6)>shot(9,5));
 for(let r=7;r<=9;r++)assert(shot(r,5)>shot(r-1,5));
}
console.log('PASS actual damage by level and by ranks 7-9 on all 26 guns')
