// Regression: Lv.99 was an invalid-layout sentinel, not a real forge level.
// Test the shipped native-71 functions, including transaction rollback.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/../features/duck-base/native71/game.js','utf8');
const b={id:3,k:'slingshot',x:70,y:17,lv:15,powerLv:9,rangeLv:6,towerName:'Alpha',kit:[1,2,3,4,19,46]};
const sibling={...b,id:4,x:73,kit:[0,2,19,0]},forge={k:'forge',lv:11};
const ordinary=Array.from({length:7},(_,i)=>({id:10+i,k:'slingshot',lv:15,kit:[0,0,4,0]}));
const D={buildings:[b,sibling,...ordinary,forge,{k:'hq',lv:15}],res:{honey:51842576,coin:2027},towerKits:{t1:{p:b.kit},t2:{p:sibling.kit},t3:{p:[0,0,20,0]},t4:{p:[0,0,1,0]}},army:{fork:480},account:{id:'old-player'}};
let saved,success=true,saves=0;
const e={D,writeSave(){saves++;if(success)saved=JSON.stringify(D);return success;},hud(){},baseChanged(){},toast(){},sfx(){},buzz(){},duckText:x=>x,kitText:(a,b)=>b,RES:{honey:{name:'Honey'}}};
const line=prefix=>{const s=src.split('\n').find(l=>l.startsWith(prefix));assert(s,prefix);return s;};
vm.runInNewContext(line('var HONEY_LIMIT')+'\n'+line('var TOWER_SLOTS'),e);
vm.runInNewContext(src.slice(src.indexOf('var KIT_GUNS='),src.indexOf('U.maker=Object.assign')),e);
for(const name of ['stationLevel','hqLv','kitCount','kitFull','cleanTowerName','towerKey','towerKits','towerJob','towerUsed','towerMade','kitRulesOk','kitRules','canPay','pay','towerRefit','kitSave','towerChange','kitInstall','towerAvailability']){
 const i=src.indexOf('function '+name+'(');assert(i>=0,name);
 let end=src.indexOf('\n',i);
 if(!src.slice(i,end).split('//')[0].trim().endsWith('}'))end=src.indexOf('\n}',i)+2;
 vm.runInNewContext(src.slice(i,end),e);
}
assert(e.kitFull(),'all nine old tower slots occupied');
const old=b.kit.slice(),chosen=[1,2,3,23,19,46];
assert.equal(e.kitLevel(chosen,true),99,'new four-gun jar design is not allowed');
assert.equal(e.kitLevel(chosen,true,old),8,'existing jar tower can replace any gun');
assert.equal(e.kitLevel([...chosen,50,60],true,old),8,'extras preserve grandfathered sockets');
assert.equal(e.kitLevel(chosen,true,sibling.kit),99,'ordinary existing towers do not inherit legacy sockets');
assert.equal(e.kitLevel([1,2,46,23,19,46],true,old),99,'not two dragon jars');
assert.equal(e.kitLevel([1,2,3,0,19,46],true,old),99,'malformed socket order rejected');
assert.equal(e.kitLevel([1,2,3,23,46],true),8,'normal three guns with jar allowed');
assert.equal(e.kitLevel([1,2,3,23,19,48],true),9,'ordinary four guns allowed');
assert.equal(e.towerAvailability('t1').reason,'Invalid weapon layout');
const q=e.towerChange(b,chosen),before=JSON.parse(JSON.stringify(D));
assert(q.total>0&&q.fit>0&&q.research>0);
assert(!e.kitInstall(b,chosen,q.total-1));
assert.equal(saves,0);
assert(e.kitInstall(b,chosen,q.total));
const expected=structuredClone(before);expected.buildings[0].kit=chosen;expected.res.honey-=q.total;
assert.deepEqual(JSON.parse(saved),expected,'only the chosen weapon and quoted honey change, even at max level');
assert.equal(e.towerChange(b,chosen).total,0);
const beforeRollback=JSON.stringify(D);success=false;
const next=[1,2,3,23,29,46];assert(!e.kitInstall(b,next,e.towerChange(b,next).total,'new'));
assert.equal(JSON.stringify(D),beforeRollback,'failed save restores weapons, name, honey and all progress');
success=true;
forge.lv=7;assert(!e.kitInstall(b,next,e.towerChange(b,next).total));forge.lv=11;
b.up={to:15};assert(!e.kitInstall(b,next,e.towerChange(b,next).total));delete b.up;
const secondJar=[0,2,19,46];assert(!e.kitInstall(sibling,secondJar,e.towerChange(sibling,secondJar).total),'one jar tower per base');
const normal=[1,2,3,23,19,4];assert(e.kitInstall(b,normal,e.towerChange(b,normal).total));
assert(!e.kitInstall(b,chosen,e.towerChange(b,chosen).total),'no legacy exception once jar has been replaced');
assert.equal(b.lv,15);assert.equal(b.powerLv,9);assert.equal(b.rangeLv,6);
for(let lv=1;lv<=11;lv++)for(let i=0;i<250;i++){
 for(const previous of [null,old]){
  const guns=Array.from(e.mixTowerGuns(lv,previous));
  const a=[lv>1?1:0,0,...guns];if(guns.length<2)a.push(0);
  assert(e.kitLevel(a,true,previous)<=lv,JSON.stringify(a));
 }
}
assert(src.includes('if(need>factory.lv)return requireLevel(need);'));
assert(src.includes('if(l===99){'));
assert(src.includes('mixTowerGuns(factory.lv,refitting?target.kit:null)'));
console.log('PASS native71 refit: 5,500 valid random plans, 9/9 towers, max ranks, exact billing, legacy compatibility, limits, rollback and no save migration');
