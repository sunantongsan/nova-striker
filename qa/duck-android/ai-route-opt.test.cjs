'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const box={};vm.createContext(box);vm.runInContext(require('./ai-route-opt.cjs').helper,box);
test('nearest guard preserves eligibility and input-order tie',()=>{
 const t={x:0,y:0},ducks=[{x:4,y:0},{x:2,y:0,air:true},{x:3,y:0},{x:-3,y:0},{x:0,y:0,dead:true},{x:6,y:0}],sees=(t,d)=>!d.dead&&!d.air,m={};
 assert.equal(box.nearestGuardTarget(t,ducks,sees,m),ducks[2]);assert.ok(m.guardEligibility<m.guardCandidates);assert.equal(box.nearestGuardTarget(t,ducks,()=>false,{}),null);
});
test('building target parity across preferences, walls, dead, ties, and focus',()=>{
 const defs={wall:{kind:'wall'},anti:{kind:'defense',air:true},tower:{kind:'defense'},store:{kind:'store'},make:{kind:'make'},hq:{kind:'hq'}};
 const dist=(x,y,b)=>Math.hypot(x-b.x,y-b.y),prefs=['defense','airdef','wall','resource','any'];
 let seed=8473;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%1000)/1000;
 function reference(t,all,pref){
  if(t.focus&&!t.focus.dead)return t.focus;
  const list=all.filter(b=>!b.dead&&b.k!=='wall');let want=list;
  const preferred=pref==='defense'?list.filter(b=>defs[b.k].kind==='defense'):pref==='resource'?list.filter(b=>/store|make/.test(defs[b.k].kind)):pref==='wall'?all.filter(b=>!b.dead&&b.k==='wall'):pref==='airdef'?(list.some(b=>defs[b.k].kind==='defense'&&defs[b.k].air)?list.filter(b=>defs[b.k].kind==='defense'&&defs[b.k].air):list.filter(b=>defs[b.k].kind==='defense')):[];
  if(preferred.length)want=preferred;let best=null,bd=1e9;for(const b of want){const dd=dist(t.x,t.y,b);if(dd<bd){best=b;bd=dd;}}return best;
 }
 for(let i=0;i<200;i++){const all=Array.from({length:i%37},()=>({k:Object.keys(defs)[Math.floor(rng()*6)],x:Math.floor(rng()*8),y:Math.floor(rng()*8),dead:rng()<.25}));const t={x:3,y:3,focus:i%4===0?all[0]:null};for(const p of prefs)assert.equal(box.singlePassBuildingTarget(t,all,defs,dist,p),reference(t,all,p));}
});
test('exact guard route reuse, independent cursors, budget and invalidation',()=>{
 let calls=0;const raid={groundRevision:1,guardPathBudget:1,guardRouteMetrics:{searched:0,deferred:0}},g={},foe={x:8,y:8};const compute=()=>{calls++;return [{x:2,y:2},{x:3,y:3}];};
 const a=box.cachedGuardRoute(raid,g,1,1,foe,2,compute);a.shift();
 const b=box.cachedGuardRoute(raid,g,1,1,foe,2,compute);assert.equal(b.length,2);assert.equal(calls,1);assert.equal(raid.guardPathBudget,0);
 assert.equal(box.cachedGuardRoute(raid,g,1,1,{x:8.01,y:8},2,compute),undefined);
 assert.equal(box.cachedGuardRoute(raid,g,1,1,foe,3,compute),undefined);
 raid.guardPathBudget=1;raid.groundRevision++;box.cachedGuardRoute(raid,g,1,1,foe,2,compute);assert.equal(calls,2);
 raid.guardPathBudget=1;box.cachedGuardRoute(raid,{},1,1,foe,2,compute);assert.equal(calls,3);
 raid.guardPathBudget=1;const empty=()=>null;assert.equal(box.cachedGuardRoute(raid,g,1,1,foe,2,empty),null);assert.equal(box.cachedGuardRoute(raid,g,1,1,foe,2,compute),null);
 assert.equal(raid.guardRouteMetrics.guardRouteHits,2);
});
