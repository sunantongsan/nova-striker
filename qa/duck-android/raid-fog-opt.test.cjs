'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {helper}=require('./raid-fog-opt.cjs');
const {makeRaidFog,revealRaidFog,raidFogSeen}=new Function(helper+';return {makeRaidFog,revealRaidFog,raidFogSeen};')();
test('unexplored chunks hidden, duplicates and dead units do not reveal',()=>{
 const f=makeRaidFog(90),units=[{x:0,y:0},{x:1,y:1},{x:89,y:89,dead:true},{x:80,y:80,gone:true}];
 const original=JSON.stringify(units);revealRaidFog(f,units);
 assert.equal(JSON.stringify(units),original);
 assert.equal(f.count,4);assert.equal(raidFogSeen(f,0,0,0),true);assert.equal(raidFogSeen(f,89,89,0),false);
 assert.equal(raidFogSeen(f,9.5,9.5,2),true);assert.equal(raidFogSeen(f,10,10,1),false);
});
test('exploration retained, separate battle reset, partial edge',()=>{
 const f=makeRaidFog(91);revealRaidFog(f,[{x:0,y:0}]);f.path={};
 revealRaidFog(f,[{x:90.5,y:90.5}]);assert.equal(f.count,8);assert.equal(f.path,null);
 assert.equal(raidFogSeen(f,0,0,0),true);assert.equal(raidFogSeen(f,90.5,90.5,0),true);
 const other=makeRaidFog(91);assert.equal(raidFogSeen(other,0,0,0),false);
 const before=f.count;revealRaidFog(f,[{x:NaN,y:0},{x:-1,y:-1}]);assert.equal(f.count,before);
});
test('all troop positions visible after reveal on 90x90 field',()=>{
 const f=makeRaidFog(90),units=Array.from({length:480},(_,i)=>({x:(i*13)%90+.2,y:(i*29)%90+.2}));revealRaidFog(f,units);
 for(const t of units)assert.equal(raidFogSeen(f,t.x,t.y,0),true);
 assert(f.count<=f.seen.length);
});
