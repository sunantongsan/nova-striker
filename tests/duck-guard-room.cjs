// Guard squads leave a spot that a building takes, walk round obstacles to allowed open ground, and stay apart.
const fs=require('node:fs'),assert=require('node:assert/strict');
const s=fs.readFileSync(__dirname+'/../features/duck-base/game.js','utf8');
const cut=(a,b)=>{const i=s.indexOf(a);assert(i>0,a);return s.slice(i,s.indexOf(b,i));};
const e=new Function(`"use strict";var MAP=40,B={wall:{size:1},lab:{size:2},hq:{size:4}},U={fork:{art:'fork'},sling:{art:'sling'},giant:{art:'giant'},chef:{art:'chef'}},ART={troops:{fork:{},sling:{},giant:{},chef:{}}},IMG={};
var clock=0,now=()=>clock,saves=0,screen='home',OPENING=null,moving=null,layoutRevision=1,D,CUR={size:40,landing:-30,terrain:new Uint8Array(1600)},RAID_SERVER={},window={};
var img=()=>{},raidTroopFile=a=>'r',sfx=()=>{},writeSave=()=>{saves++;return true;},deferBaseSync=()=>{},terrainBlocks=(x,y)=>CUR.terrain[Math.floor(y)*40+Math.floor(x)]>0;
`+cut('var POST = {','function defaultPosts(')+cut('var guardRevision','function homeGuards(')+`
return{CUR,settleGuards,guardAt,guardGrid,guardCrowded,guardHit,postOpen,walks:GUARD_WALKS,set(d){D=d;layoutRevision++;},state:v=>{moving=v;},pass(ms){clock+=ms;},get saves(){return saves;}};`)();
const clear=d=>{const g=e.guardGrid();return d.guards.every(x=>!e.guardCrowded(x,g)&&e.postOpen(e.CUR,x.x,x.y));};
// Nothing in the way: nobody moves, nothing is saved.
let d={guards:[{k:'fork',x:20,y:20}],buildings:[{k:'hq',x:5,y:5}]};e.set(d);e.settleGuards();assert.deepEqual(d.guards[0],{k:'fork',x:20,y:20});assert.equal(e.saves,0);
// A building lands on the squad, with a wall and a river beside it. While it is still being dragged they wait.
for(let y=0;y<40;y++)e.CUR.terrain[y*40+26]=1;
d.buildings.push({k:'lab',x:19,y:19},...Array.from({length:9},(_,i)=>({k:'wall',x:17,y:15+i})));e.set(d);e.state({});e.settleGuards();assert.equal(d.guards[0].x,20);e.state(null);e.settleGuards();
assert(clear(d));assert.equal(e.saves,1);assert(Math.hypot(d.guards[0].x-20,d.guards[0].y-20)<4,'close to the old post');assert.equal(e.walks.size,1);
const path=e.walks.get(d.guards[0]),grid=e.guardGrid();let out=false;
for(let i=0;i<400&&e.walks.size;i++){const p=e.guardAt(d.guards[0]);const inside=e.guardHit(grid,p.x,p.y,0);if(!inside)out=true;else assert(!out,'never walks back through a building');e.pass(16);}
assert.deepEqual({...e.guardAt(d.guards[0])},{x:d.guards[0].x,y:d.guards[0].y});assert.equal(e.walks.size,0);
e.settleGuards();assert.equal(e.saves,1,'settled squads stay');
// Every squad on one spot under a big house: all end up clear and apart.
d={guards:['fork','sling','giant','chef','fork'].map(k=>({k,x:12,y:22})),buildings:[{k:'hq',x:10,y:20}]};e.set(d);e.settleGuards();assert(clear(d));
d.guards.forEach((a,i)=>d.guards.slice(i+1).forEach(b=>assert(Math.hypot(a.x-b.x,a.y-b.y)>=2.39)));
// No room anywhere: they keep their post instead of vanishing.
d={guards:[{k:'fork',x:12,y:12}],buildings:[]};for(let y=0;y<40;y+=2)for(let x=0;x<40;x+=2)d.buildings.push({k:'lab',x,y});e.set(d);e.settleGuards();assert.deepEqual(d.guards[0],{k:'fork',x:12,y:12});
console.log('PASS guards make room');
