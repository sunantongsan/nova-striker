const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../features/duck-base/native71'),src=fs.readFileSync(path.join(root,'game.js'),'utf8'),patch=require(path.join(root,'bread-artillery.cjs')),out=patch(src);
new vm.Script(out);
const a=out.indexOf('function breadArtillery('),b=out.indexOf('function drawBuilding(b, scene)',a),box={};
let frames=0;
box.document={createElement(){frames++;return {getContext(){return new Proxy({}, {get(_,k){return k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{};},set(){return true;}});}};}};
vm.runInNewContext(out.slice(a,b),box);const phase=box.breadExposure,lid=box.breadLid,visible=box.breadHatchVisible,tower={k:'mortar'},raid={};
function near(actual,expected){assert(Math.abs(actual-expected)<1e-6,actual+' != '+expected);}
for(const mode of [raid,{replay:true},{drill:true}]){
 assert.equal(phase(tower,mode,1000),0);
 near(lid({...tower,press:.05},mode,1000),.5);assert.equal(phase({...tower,press:.05},mode,1000),0);
 near(phase({...tower,press:.24},mode,1000),.5);assert.equal(lid({...tower,press:.24},mode,1000),1);
 near(phase({...tower,press:.38},mode,1000),1);
 assert.equal(phase({...tower,fire:1000},mode,1200),1);
 near(phase({...tower,fire:1000},mode,1510),.5);
 assert.equal(phase({...tower,fire:1000},mode,1760),0);assert.equal(lid({...tower,fire:1000},mode,1760),1);
 near(lid({...tower,fire:1000},mode,1880),.5);assert.equal(lid({...tower,fire:1000},mode,2000),0);
 assert.equal(phase({...tower,fire:1000,press:.38,cool:5},mode,4000),0);
 near(phase({...tower,fire:1000,press:.38,cool:0},mode,8000),1);
}
assert.equal(phase(tower,null,1000),0);
assert(visible(tower,null,1000));assert(visible(tower,{drill:true},1000));assert(visible(tower,{replay:true},1000));
assert(!visible(tower,raid,1000));assert(visible({...tower,press:.05},raid,1000));assert(!visible({...tower,fire:1000},raid,2000));
assert.equal(phase({...tower,press:.38},{over:true},1000),0);assert.equal(phase({k:'mortar',kit:[1]},raid,1000),1);assert.equal(phase({k:'mortar',dead:true},raid,1000),1);
for(let i=0;i<1000;i++)box.breadHatchFrame(i/999);
assert.equal(frames,13);assert.equal(box.breadHatchFrame(0),box.breadHatchFrame(.001));
assert.throws(()=>patch(out),/anchor drift/);
// The authoritative combat functions stay byte-identical; no replay or save schema changes.
for(const [start,end] of [['function turretTick(', 'function carrotCanHit('],['function raidTick(', 'function endRaid('],['function startRaid(', 'function battleClock(']]){
 const extract=s=>s.slice(s.indexOf(start),s.indexOf(end,s.indexOf(start)));assert.equal(extract(src),extract(out),start);
}
assert(out.includes("toast: ['#ffcb74', 19.8]"));
console.log('PASS lid opens before rise, actual fire hold, retract then close, repeat, owner home/drill/replay, attacker concealment, 13 cached hatch frames, unchanged combat');
