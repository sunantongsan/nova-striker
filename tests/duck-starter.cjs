// Starter ducks: shared rules in both bundles, level-0 parts, prices, art frames and removed test wording.
const fs=require('fs'),assert=require('assert'),root=__dirname+'/../features/duck-base/';
const rules=fs.readFileSync(__dirname+'/../tools/duck-starter/rules.js','utf8').trim();
for(const f of ['game.js','native71/game.js']){
  const s=fs.readFileSync(root+f,'utf8');
  assert.equal(s.split(rules).length,2,f+' carries the shared rules once');
  for(const m of ['0672-starter-looks','068-starter-duck'])assert.equal(s.split('// ---- src/'+m+'.js ----').length,2,f+' '+m);
  assert(!s.includes('map(function(i){return KIT_NEED[i]||1;})'));
  const frames=JSON.parse(s.match(/Object\.assign\(MAKER_FRAMES,(\{.*?\})\);/)[1]);
  for(const id of [90,91,92])assert.equal(frames[id].length,168*6);
  // The design rules on their own.
  const a=s.indexOf('var KIT_GUNS='),b=s.indexOf('U.maker=Object.assign');
  const api=new Function('kitText','duckText','HONEY_LIMIT','HONEY_SLOT','U','R','center','damage',s.slice(a,b).replace(/function kitImpact|function kitShotSetup/g,'function _x')+
    '\nfunction kitShotSetup(){} function kitImpact(){}\nvar AIR_LEVEL={},WEAPONS={fork:{rocket:{unit:"fork_rocket"}}},attack=function(t){return R.makers[t.kind]||null;};function canArm(k){return !U[k].hidden;}\n'+rules+
    '\n[2000,8000,25000,60000,130000,250000].forEach(function(v,i){DESIGN_PRICE[i]=v;});return {U,R,WEAPONS,attack:function(t,u){return attack(t,null,u)},kitLevel,designQuote,kitPrice,kitStats};')(x=>x,x=>x,Array(16).fill(1000),Array(16).fill(24),{fork:{dmg:9,rate:1,range:.5,hit:'stab',space:1,hp:45},sling:{dmg:8,rate:1,range:3.5,hit:'shot',space:1,hp:22}},{makers:{}},x=>x,()=>{});
  // Ordinary troops with the same weapons keep their body and never leave the borrowed shot behind.
  for(const k of ['fork','sling'])for(const [i,gun] of [['seed',90],['sticks',91],['bigfork',92]]){
    const w=api.WEAPONS[k][i],u=api.U[w.unit];assert.equal(u.gun,gun);assert(u.hidden&&u.range>=4&&u.dmg>0&&u.hp===api.U[k].hp&&w.price>0);
    assert.equal(api.attack({side:'duck',kind:w.unit},u).p[3],gun);assert.deepEqual(api.R.makers,{});
  }
  assert(api.WEAPONS.fork.rocket,'the rocket fork stays');assert.equal(s.split('drawHeldGun(').length,4,f+' draws held weapons');
  for(const g of [90,91,92])for(const hat of [33,14,13])for(const suit of [30,11,10]){
    assert.equal(api.kitLevel([suit,hat,16,g],false),0);assert(api.kitPrice([suit,hat,16,g],false,1,0)>0);assert.equal(api.designQuote([suit,hat,16,g],1).price,5000);
  }
  for(const g of [27,20,4,1])assert(api.kitLevel([30,33,16,g],false)>0);
  assert.equal(api.kitLevel([0,1,90,0],true),99,'towers cannot mount starter guns');
}
for(const f of ['index.html','bridge.js','native71/index.html','native71/bridge.js'])assert(!/รุ่นทดสอบเก็บฐาน|รุ่นทดสอบใช้หน่วย/.test(fs.readFileSync(root+f,'utf8')));
for(const d of ['assets/','native71/assets/'])for(const a of ['maker_90.webp','kit_starter.webp'])assert(fs.statSync(root+d+a).size>5000);
console.log('starter duck ok');
