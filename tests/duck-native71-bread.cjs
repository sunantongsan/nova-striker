const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../features/duck-base/native71'),src=fs.readFileSync(path.join(root,'game.js'),'utf8'),patch=require(path.join(root,'bread-artillery.cjs')),out=patch(src);
new vm.Script(out);
const a=out.indexOf('function breadArtillery('),b=out.indexOf('function drawBuilding(b, scene)',a), box={};
vm.runInNewContext(out.slice(a,b),box);const phase=box.breadExposure,tower={k:'mortar'}, raid={};
assert.equal(phase(tower,raid,1000),0);
assert.equal(phase({...tower,press:.15},raid,1000),.5);
assert.equal(phase({...tower,press:.3},raid,1000),1);
assert.equal(phase({...tower,fire:1000},raid,1300),1);
assert.equal(phase({...tower,fire:1000},raid,1590),.5);
assert.equal(phase({...tower,fire:1000},raid,1820),0);
assert.equal(phase({...tower,fire:1000,press:.3},raid,4000),1);
assert.equal(phase(tower,{replay:true},1000),1);assert.equal(phase(tower,{drill:true},1000),1);
assert.equal(phase(tower,null,1000),1);assert.equal(phase({k:'mortar',kit:[1]},raid,1000),1);
assert.equal(phase({k:'mortar',dead:true},raid,1000),1);
assert.throws(()=>patch(out),/anchor drift/);
// The authoritative combat functions stay byte-identical; no replay or save schema changes.
for(const [start,end] of [['function turretTick(', 'function carrotCanHit('],['function raidTick(', 'function endRaid('],['function startRaid(', 'function battleClock(']]){
 const extract=s=>s.slice(s.indexOf(start),s.indexOf(end,s.indexOf(start)));assert.equal(extract(src),extract(out),start);
}
assert(out.includes("toast: ['#ffcb74', 19.8]"));
console.log('PASS bread tower hidden / rises / fires / retracts / repeats / owner shown, existing combat unchanged');
