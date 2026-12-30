'use strict';
const assert=require('node:assert/strict'),{helper}=require('./target-scan-opt.cjs');
const api=new Function('R',helper+';return {buildRaidTargetIndex,selectNearbyRaidTargets,nearestRaidCat,nearbyRaidDucks};')({});
let seed=123456;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function closest(a,x,y,r,min,air){let b=null,best=Infinity;for(const u of a){if(u.dead||u.hidden||u.air!==air)continue;const d=(u.x-x)**2+(u.y-y)**2;if(d<=r*r&&d>=min*min&&d<best){best=d;b=u;}}return b;}
let prior=0,next=0,checked=0;
for(let scenario=0;scenario<3;scenario++){
 const units=Array.from({length:480},(_,id)=>({id,x:scenario===0?rand()*90:scenario===1?30+rand()*30:44+rand()*2,y:scenario===0?rand()*90:scenario===1?30+rand()*30:44+rand()*2,air:id%2===0,dead:id%17===0,hidden:id%23===0}));
 const index=api.buildRaidTargetIndex(units);
 for(let t=0;t<36;t++)for(let q=0;q<10;q++){
   const x=rand()*90,y=rand()*90,r=5+rand()*15,min=q%3,air=q%2===0,c=api.selectNearbyRaidTargets(index,units,x,y,r);
   assert.equal(closest(c,x,y,r,min,air),closest(units,x,y,r,min,air));
   const real=units.filter(u=>(u.x-x)**2+(u.y-y)**2<=r*r),set=new Set(c);assert(real.every(u=>set.has(u)));
   assert(c.every((u,i)=>!i||c[i-1].id<u.id));prior+=units.length;next+=c.length;checked++;
 }
}
const cats=[{side:'cat',x:3,y:0},{side:'cat',x:1,y:0},{side:'cat',x:.2,y:0,dead:true}];
assert.equal(api.nearestRaidCat({x:0,y:0},cats,4),cats[1]);assert.equal(api.nearestRaidCat({x:0,y:0},cats,.5),null);
let units=Array.from({length:480},(_,id)=>({id,x:30+id%10,y:50}));const R={online:null,bodyPerfFastTarget:true,targetScanActive:true,ducks:units,guardRouteMetrics:{}};
const live=new Function('R',helper+';return {nearbyRaidDucks};')(R);
assert.equal(live.nearbyRaidDucks(units,0,0,3).length,0);
units[20].x=1;units[20].y=1;R.raidTargetIndex=null;assert(live.nearbyRaidDucks(units,0,0,3).includes(units[20]));
R.online={};assert.equal(live.nearbyRaidDucks(units,0,0,3),units);
assert(next<prior*.6);
console.log(JSON.stringify({checks:checked,fullCandidates:prior,regionalCandidates:next,reduction:1-next/prior,exactNearest:true,stableOrder:true,onlineUnchanged:true}));
