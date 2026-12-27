const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/../features/duck-base/game.js','utf8');
const b={id:3,k:'slingshot',x:70,y:17,lv:8,powerLv:4,rangeLv:3,towerName:'Alpha',kit:[0,2,19,0]};
const sibling={...b,id:4,x:73},forge={k:'forge',lv:7};
const D={buildings:[b,sibling,forge],res:{honey:5000000},towerKits:{t1:{p:b.kit},t2:{p:[0,0,20,0]},t3:{p:[0,0,4,0]},t4:{p:[0,0,1,0]}}};
let saved;
const e={D,writeSave(){saved=JSON.stringify(D);return true},hud(){},baseChanged(){},hqLv:()=>15,toast(){},sfx(){},buzz(){},duckText:x=>x,RES:{honey:{name:'Honey'}}};
for(const n of ['HONEY_LIMIT','TOWER_GUNS','KIT_GUNS','TOWER_SLOTS']){
  const line=src.split('\n').find(l=>l.startsWith('var '+n));
  vm.runInNewContext(line,e);
}
vm.runInNewContext(src.split('\n').find(l=>l.startsWith('Object.assign(KIT_NEED')),e);
vm.runInNewContext(src.slice(src.indexOf('var HOUSE_GUNS='),src.indexOf('var KIT_REACH='))+'TOWER_GUNS=TOWER_GUNS.concat(HOUSE_GUNS);',e);
for(const n of ['kitMoves','kitExtra','jarFits','houseLevel','kitRules','kitRulesOk','kitGuns','kitLevel','kitPrice','towerKey','towerKits','towerMade','towerUsed','towerJob','freeTowerSlot','stationLevel','cleanTowerName','canPay','pay','towerRefit','towerChange','kitInstall','kitSave']){
  const i=src.indexOf('function '+n+'(');
  assert(i>=0,n);
  let end=src.indexOf('\n',i);
  if(!src.slice(i,end).split('//')[0].trim().endsWith('}'))end=src.indexOf('\n}',i)+2;
  vm.runInNewContext(src.slice(i,end),e);
}
assert(!e.freeTowerSlot());
const initial=D.res.honey,plan=[0,2,19,19],q=e.towerChange(b,plan);
assert.equal(q.research,246240);
assert.equal(q.fit,61560);
assert(!e.kitInstall(b,plan,q.total-1));
assert(e.kitInstall(b,plan,q.total));
assert.equal(D.res.honey,initial-q.total);
assert.deepEqual(JSON.parse(saved).buildings[0],{...sibling,id:3,x:70,kit:plan});
assert.deepEqual(sibling.kit,[0,2,19,0]);
assert.equal(e.towerChange(b,plan).total,0);
assert.equal(e.towerChange(b,[0,5,19,19]).total,0);
assert.equal(e.towerChange(b,[0,0,20,0]).research,0);
assert.equal(e.towerChange(b,[0,0,19,19,20]).research,172368);
const before=JSON.stringify(D);
e.writeSave=()=>false;
assert(!e.kitInstall(b,[0,0,20,0],e.towerChange(b,[0,0,20,0]).total,'changed'));
assert.equal(JSON.stringify(D),before);
D.res.honey=0;
assert(!e.kitInstall(b,[0,0,20,0],e.towerChange(b,[0,0,20,0]).total));
assert.equal(D.res.honey,0);
console.log('PASS full workshop, duplicate gun, retained upgrades, known plan, insufficient honey and rollback');
