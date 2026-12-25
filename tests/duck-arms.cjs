// Troop workshops: three at houses 5/8/12, one paid and timed craft in each, then fitted gear that changes a raid.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'../features/duck-base'),game=fs.readFileSync(path.join(dir,'game.js'),'utf8');
const section=name=>{const a=game.indexOf('// ---- src/'+name+'.js ----\n');assert(a>0,name);return game.slice(a,game.indexOf('\n// ---- src/',a+10)+1);};
const e=new Function(`"use strict";
var stub=()=>new Proxy({},{get(t,k){if(!(k in t)){const a=Array.from({length:15},()=>({file:''}));a.byLevel=[null];t[k]={stages:a,rubble:{}};}return t[k];}});
var ART={buildings:stub(),turrets:stub(),walls:{},troops:{}},MAP=64,TEST=false,window={},renderFraction=null,duckText=v=>v,kitText=(a,b)=>b,armName=v=>v,clock=1e12,now=()=>clock,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
var noop=()=>{},sfx=noop,toast=noop,buzz=noop,burst=noop,crashFx=noop,muzzleFx=noop,meleeFx=noop,impactFx=noop,emitSmoke=noop,shake=noop,builtFx=noop,finishPlayerRaid=noop,heroCaption=noop,cancelCommandBox=noop,signalHqDefense=noop,canvas={},dirty=false,D,saveWorks=true,writeSave=()=>saveWorks,baseChanged=noop;
`+['02-data','03-home','04-battle','08-field'].map(section).join('')+`
homeTick=()=>finishCrafts(now());
return{B,U,SAUCES,WEAPONS,maxCount,canArm,armItem,armsFor,armedKind,craftQuote,craftFor,startCraft,craftCoins,rushCraft,fitArms,armsOwned,upgradeBuilding,finishCrafts,saves(v){saveWorks=v;},pass(ms){clock+=ms;finishCrafts(clock);},at:()=>clock,
base(hq,lv,honey=1e7){D={res:{honey,tin:0,coin:1000},builders:9,army:{},mods:{},buildings:[{id:1,k:'hq',x:30,y:30,lv:hq},{id:9,k:'barracks',x:20,y:20,lv:10},...lv.map((v,i)=>({id:2+i,k:'studio',x:10+i*4,y:10,lv:v}))]};return D;},
scene(sauce,kind='fork'){setField(0);var a={id:1,k:'slingshot',x:40,y:40,lv:1,hp:9999,max:9999,cool:0,aim:0,dead:false},n={id:2,k:'lab',x:42,y:40,lv:1,hp:9999,max:9999,cool:0,aim:0,dead:false},t={side:'duck',kind,sauce,x:41,y:44,hp:1e5,max:1e5,face:0,lv:1};
  R={buildings:[a,n],troops:[t],ducks:[t],cats:[],shots:[],fx:[],taken:{},aidZones:[],aidClock:1,now:1e6,tick:0,routeCache:new Map(),groundRevision:0};return{a,n,t,R,hit(v){damage(a,v,t);}};}};`)();

// Three workshops, opened one by one.
assert.deepEqual([4,5,7,8,11,12,15].map(h=>e.maxCount('studio',h)),[0,1,1,2,2,3,3]);

// Pay, wait, one at a time in each workshop.
let D=e.base(12,[5,2,1]);const [one,two,three]=D.buildings.slice(2);
const quote=e.craftQuote('fork','chili',5);
assert(e.startCraft(one,'fork','chili'));assert.equal(D.res.honey,1e7-quote.price);assert.equal(one.craft.until-e.at(),quote.ms);
assert(!e.startCraft(two,'fork','chili'),'the same piece is not paid for twice');
assert(e.startCraft(one,'sling','honey'));assert(two.craft&&!three.craft,'a busy workshop hands the job to the next free one');
assert(e.startCraft(one,'giant','ice'));const paid=D.res.honey;assert(!e.startCraft(one,'chef','soda'));assert.equal(D.res.honey,paid,'all busy: nothing is charged');
assert(!e.upgradeBuilding(one),'no upgrade while crafting');
assert(!e.armsOwned('fork','chili'));assert(!e.fitArms('fork','s','chili'),'not ready yet');
e.pass(quote.ms);assert(e.armsOwned('fork','chili')&&!one.craft);assert(e.startCraft(one,'fork','rocket'),'free again');
// A closed app settles every job that ended meanwhile.
e.pass(864e5);assert(e.armsOwned('sling','honey')&&e.armsOwned('giant','ice')&&e.armsOwned('fork','rocket'));assert(!D.buildings.some(b=>b.craft));
// Fit, combine and take off again for free.
const honey=D.res.honey;assert(e.fitArms('fork','s','chili')&&e.fitArms('fork','w','rocket'));assert.equal(e.armedKind('fork',D.arms.set),'fork_rocket');
assert(!e.fitArms('fork','w','chili')&&!e.fitArms('fork','s','rocket')&&!e.fitArms('fork','x','chili'));
D.playerAttack={};assert(!e.fitArms('fork','w',null),'locked while a raid is settled');delete D.playerAttack;
assert(e.fitArms('fork','w',null)&&e.fitArms('fork','s',null));assert.equal(D.arms.set.fork,undefined);assert.equal(D.res.honey,honey);
// Diamonds finish a job; a failed save gives the honey back; locked levels and empty stores refuse.
assert(e.startCraft(one,'chef','soda'));const gems=e.craftCoins(one,e.at());assert(gems>0&&!e.rushCraft(one,gems-1));assert(e.rushCraft(one,gems));assert(e.armsOwned('chef','soda'));assert.equal(D.res.coin,1000-gems);
e.saves(false);const before=D.res.honey;assert(!e.startCraft(one,'chef','ice'));assert.equal(D.res.honey,before);assert(!one.craft);e.saves(true);
D=e.base(5,[1]);assert(!e.startCraft(D.buildings[2],'fork','honey'),'needs workshop level 2');
D=e.base(5,[1],10);assert(!e.startCraft(D.buildings[2],'fork','chili'),'not enough honey');assert.equal(D.res.honey,10);

// Only honest gear reaches a raid.
assert.deepEqual(e.armsFor({fork:5,sling:0},{fork:{w:'rocket',s:'garlic'},sling:{s:'chili'},giant:{w:'rocket'},nope:{s:'chili'}},1),{fork:{w:'rocket'},...(0?{}:{sling:{s:'chili'}})});
assert.deepEqual(e.armsFor({fork:5},JSON.parse('{"__proto__":{"s":"chili"},"fork":{"s":"constructor","w":"__proto__"}}'),10),{});
for(const k of ['maker','fork_rocket','hero'])assert(!e.U[k]||!e.canArm(k),k);

// What each seasoning does to a tower.
let s=e.scene();s.hit(100);const plain=s.a.max-s.a.hp;
for(const q in e.SAUCES){s=e.scene(q);s.hit(100);const lost=s.a.max-s.a.hp;assert(Math.abs(lost-plain*e.SAUCES[q].dmg)<plain*.02,q+' trades damage '+lost);
  if(q==='chili')assert(s.a.burning);if(q==='honey')assert(s.a.sticky>1);if(q==='garlic')assert(s.a.garlic>1);if(q==='soda')assert(s.n.hp<s.n.max);else assert.equal(s.n.hp,s.n.max);}
// Art for the rocket duck, full and raid size.
for(const f of ['u_fork_rocket','raid_u_fork_rocket','p_fork_rocket'])assert(fs.statSync(path.join(dir,'assets',f+'.webp')).size>5000,f);
assert(e.U.fork_rocket.hidden&&e.U.fork_rocket.range>e.U.fork.range&&e.U.fork_rocket.hp<e.U.fork.hp);
console.log('PASS three workshops, timed crafts, fitted gear and seasoning effects');
