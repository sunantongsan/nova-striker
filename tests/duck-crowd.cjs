const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/../features/duck-base/game.js','utf8');
let beams=0,bursts=0;
const ctx={};
const env={view:{w:844,h:390},cam:{s:31},toScreen:(x,y)=>({x,y}),crowdedRaid:true,
 ctx,kitBeam(){beams++},TOY_SIZE:{},kitBurst(){bursts++},KIT_COLOR:{3:'orange'}};
vm.runInNewContext(src.slice(src.indexOf('function drawShot(s)'),src.indexOf('  trailFx(s);'))+'}'+
 src.slice(src.indexOf('var kitFlashes ='),src.indexOf("  if (f.t === 'flamefan')"))+'}',env);
const shot=Object.freeze({kit:3,fx:10,fy:10,x:100,y:200});
env.drawShot({...shot,x:-900,fx:-800});assert.equal(beams,0);
env.drawShot(shot);env.drawShot({...shot,kit:2});assert.equal(beams,2);
function hit(x,id){
 const f={t:'kit',x,y:70,sx:20,sy:20,id,life:.36,max:.36};
 assert.equal(env.drawFx(f,.02),true);assert.ok(f.life<.36);
}
for(let i=0;i<90;i++)hit(45,2);
assert.equal(beams,92);assert.equal(bursts,1);
hit(45,3);hit(94,3);hit(-500,3);assert.equal(bursts,3);
vm.runInNewContext('kitFlashes.clear()',env);hit(45,2);assert.equal(bursts,4);
env.crowdedRaid=false;hit(45,2);assert.equal(bursts,5);
assert.ok(src.includes('kitFlashes.clear(); HOUSE_BIG = 0; R.fx ='));
console.log('PASS crowd volleys, same-frame burst overlap, lifetime, lightning, clipping and reset');
