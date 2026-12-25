// Towers are researched first (honey, time, gems or an ad), then built from the Build menu: 4 designs, 3 of each, 9 in all.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'../features/duck-base'),game=fs.readFileSync(path.join(dir,'game.js'),'utf8');
const section=name=>{const a=game.indexOf('// ---- src/'+name+'.js ----\n');assert(a>0,name);return game.slice(a,game.indexOf('\n// ---- src/',a+10)+1);};
const fn=n=>{const a=game.indexOf('\nfunction '+n+'(');assert(a>0,n);return game.slice(a,game.indexOf('\n}\n',a)+3);};
const e=new Function(`"use strict";
var stub=()=>new Proxy({},{get(t,k){if(!(k in t)){const a=Array.from({length:15},()=>({file:''}));a.byLevel=[null];t[k]={stages:a,rubble:{}};}return t[k];}});
var ART={buildings:stub(),turrets:stub(),walls:{},troops:{}},MAP=64,TEST=false,window={},duckText=v=>v,kitText=(a,b)=>b,clock=1e12,now=()=>clock,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),saves=true,said=[],video;
var noop=()=>{},sfx=noop,toast=v=>said.push(v),buzz=noop,hud=noop,builtFx=noop,giveAllianceNest=noop,giveHoneyJars=noop,updateTankMarker=noop,baseChanged=noop,writeSave=()=>saves,dirty=false,D,RES={honey:{name:'honey'}},showBuildNews=noop,showRewardedVideo=f=>f(true);
`+['02-data','03-home','04-battle','08-field'].map(section).join('')+game.slice(game.indexOf('function kitSave('),game.indexOf('Object.keys(U).filter(isMaker).forEach',game.indexOf('function kitInstall(')))+fn('buildAvailability')+'var newsAt=0,newsNow;'+fn('buildNews')+fn('seeBuildNews')+`
return{towerKits,towerUsed,towerMade,towerJob,freeTowerSlot,startTower,dropTower,paintTower,towerBlock,towerResearch,towerRefit,towerChange,towerBuildQuote,kitCap,kitCount,kitInstall,placeBuilding,craftCoins,rushCraft,craftVideo,upgradeBuilding,buildNews,seeBuildNews,maxCount,said,
base(forge,hq=15){clock+=1e9;D={res:{honey:5e7,tin:0,coin:1e6},builders:7,queue:[],army:{},mods:{},tut:'done',next:100,buildings:[{id:1,k:'hq',lv:hq,x:30,y:30},{id:2,k:'forge',lv:forge,x:1,y:1}]};return D;},pass(ms){clock+=ms;finishCrafts(clock);},save(v){saves=v;}};`)();
let D=e.base(1),forge=D.buildings[1];const one=[0,0,19,0],four=[1,2,19,1,24,28];
// Pay, wait, then it is in the Build menu. Not before.
const q=e.towerResearch(one,1);assert(!e.placeBuilding('slingshot',10,10,one,'x'),'not researched yet');
e.save(false);assert(!e.startTower(forge,one,'ปู่'));assert.equal(D.res.honey,5e7);assert(!forge.craft);e.save(true);
assert(e.startTower(forge,one,'ปู่'));assert.equal(D.res.honey,5e7-q.price);assert.equal(forge.craft.until-forge.craft.start,q.ms);
assert(!e.placeBuilding('slingshot',10,10,one,'x'),'still in research');assert(!e.upgradeBuilding(forge));assert(!e.startTower(forge,[0,0,4,0]),'one at a time');
e.pass(q.ms-1);assert(forge.craft);e.pass(1);assert(!forge.craft);assert.deepEqual(e.towerKits().t1,{p:one,n:'ปู่',fresh:1});assert(e.said.some(t=>/ready in the Build menu/.test(t)));
assert(!e.startTower(forge,[0,5,19,0]),'paint alone is not a new design');assert.equal(e.freeTowerSlot(),undefined,'a level 1 workshop keeps one design');
// Dearer designs take longer, and a better workshop is quicker. Building costs far less than research.
assert(e.towerResearch(four,7).price>q.price&&e.towerResearch(four,1).ms>e.towerResearch(one,1).ms&&e.towerResearch(four,9).ms<e.towerResearch(four,1).ms);
assert(e.towerBuildQuote(four).amount<e.towerResearch(four,7).price*.3);
// Three of a design, and the glow in the menu goes out once it has been looked at.
let news=e.buildNews(true);assert(news.fresh.t1&&news.n>0);e.seeBuildNews('t1');assert(!e.buildNews(true).fresh.t1);assert.equal(e.towerKits().t1.fresh,undefined);
forge.lv=8;for(let i=0;i<3;i++){const had=D.res.honey;assert(e.placeBuilding('slingshot',5+i*3,10,one,'ปู่'));assert.equal(had-D.res.honey,e.towerBuildQuote(one).amount);}
assert(!e.placeBuilding('slingshot',20,10,one,'ปู่'),'three at most');assert.equal(e.towerBlock('t1'),'3 of 3 built');
// Gems and an advert both shorten research.
D.builders=20;assert(e.startTower(forge,four,''));const gems=e.craftCoins(forge,1e15)||e.craftCoins(forge,forge.craft.start);assert(gems>0);
const before=forge.craft.until;e.craftVideo(forge,forge.craft,()=>{});assert(forge.craft.until<before&&forge.craft.boostUntil>0);
const purse=D.res.coin,price=e.craftCoins(forge,forge.craft.start);assert(e.rushCraft(forge));assert(D.res.coin<purse);e.pass(1);assert(e.towerKits().t2);
// Refit (base 172): pay only added components, plus research if the design is new; old quotes must be rejected.
const tower=D.buildings.find(b=>b.kit);tower.lv=3;delete tower.up;const had=D.res.honey;
const unknown=[0,0,4,4],unknownQuote=e.towerChange(tower,unknown);assert(unknownQuote.research>0);assert(!e.kitInstall(tower,unknown,e.towerRefit(unknown),''),'reject stale full-install quote');const quote=e.towerChange(tower,four);assert.equal(quote.research,0);assert(quote.fit>0);assert(e.kitInstall(tower,four,quote.total,''));assert.equal(had-D.res.honey,quote.total);assert.equal(e.towerMade(one),2);
assert(e.paintTower('t2',5));assert.equal(tower.kit[1],5);
// Four designs at most, nine towers at most; deleting a design leaves its towers standing.
for(const k of [[0,0,4,0],[0,0,20,0]]){assert(e.startTower(forge,k,''));e.pass(1e9);}assert.equal(e.freeTowerSlot(),undefined);assert(!e.startTower(forge,[0,0,1,0],''));
assert.equal(e.kitCap(8),9);let x=4;for(const k of [one,four,four,[0,0,4,0],[0,0,4,0],[0,0,4,0]])assert(e.placeBuilding('slingshot',x+=3,20,k,''),String(k));
assert.equal(e.kitCount(),9);assert(!e.placeBuilding('slingshot',50,50,[0,0,20,0],''),'nine in all');
assert(e.dropTower('t3'));assert.equal(e.kitCount(),9);assert.equal(e.freeTowerSlot(),'t3');
// Towers from before research: researched for free, most built first, all still standing.
D=e.base(3);for(const [i,k] of [[0,0,4,0],[1,1,3,8],[1,4,3,8],[0,2,1,0],[0,0,2,0],[1,0,5,5]].entries())D.buildings.push({id:10+i,k:'slingshot',lv:2,kit:k,towerName:'n'+i});
assert.deepEqual(Object.values(e.towerKits()).map(d=>d.p),[[1,1,3,8],[0,0,4,0],[0,2,1,0],[0,0,2,0]]);assert.equal(D.buildings.filter(b=>b.kit).length,6);assert(!Object.values(e.towerKits()).some(d=>d.fresh));
// New buildings light up when the house opens them, not on the first visit, and stop once seen or built.
D=e.base(5,4);assert.deepEqual(e.buildNews(true).fresh,{});D.buildings[0].lv=8;news=e.buildNews(true).fresh;const keys=Object.keys(news);assert(keys.length>2);e.seeBuildNews(keys[0]);assert(!e.buildNews(true).fresh[keys[0]]);assert(e.buildNews(true).fresh[keys[1]]);
D.tut=2;assert.deepEqual(e.buildNews(true),{n:0,fresh:{}},'quiet during the tutorial');
console.log('PASS tower research: pay, wait, gems, adverts, 4 designs x 3, 9 in all, old towers kept, build-menu news');
