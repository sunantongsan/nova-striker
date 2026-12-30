'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
for (const path of ['features/duck-base/game.js','features/duck-base/native71/game.js']) {
  const source = fs.readFileSync(path,'utf8');
  new vm.Script(source,{filename:path});
  assert.ok(source.includes("mortar:        { name: duckText('ปืนใหญ่ขนมปัง')"),'Bread Cannon label missing: '+path);
  const strings=fs.readFileSync(path.replace(/game\.js$/,'bridge.js'),'utf8');
  const label=strings.match(/"ปืนใหญ่ขนมปัง":\s*(\[[^\n]+\])/);
  assert.ok(label,'Translated Bread Cannon label missing: '+path);
  const translations=JSON.parse(label[1]);assert.equal(translations.length,9);assert.equal(translations[0],'Bread Cannon');
  const cap = source.match(/mortar:\s*\{[^\n]*max:\s*(\[[^\]]+\])/);
  assert.ok(cap, path);
  assert.deepEqual(JSON.parse(cap[1]),[0,0,1,1,2,2,2,2]);
  // Execute the real expanded-map runtime quota modification and maxCount, not only the initial data.
  const bonus = source.split('\n').find(line => line.includes("Object.keys(B).forEach") && line.includes("kind === 'defense'") && line.includes("n + 2") && line.includes(".max.map"));
  const maxCount = source.match(/function maxCount\(k, hqLv\) \{[^\n]+\}/);
  assert.ok(bonus && maxCount, path);
  const B = {mortar:{kind:'defense',max:JSON.parse(cap[1])},other:{kind:'defense',max:[0,1,2]}};
  vm.runInNewContext(bonus,{B});
  const count = new Function('B',maxCount[0]+'; return maxCount;')(B);
  assert.deepEqual(Array.from({length:25},(_,i)=>count('mortar',i+1)),[0,0,1,1,...Array(21).fill(2)]);
  assert.deepEqual(Array.from(B.other.max),[0,3,4]);
  const match = source.match(/function trimMortarTowers\(d\) \{[\s\S]*?\n\}/);
  assert.ok(match,path);
  const trim = new Function(match[0]+'; return trimMortarTowers;')();
  for (let n = 0; n <= 5; n++) {
    const towers = Array.from({length:n},(_,i)=>({id:100+i,k:'mortar',lv:i+1,x:i,y:i}));
    const hq={id:1,k:'hq',lv:8,x:42,y:42};
    const other={id:2,k:'slingshot',lv:5,kit:[1,2],x:12,y:12};
    const d={buildings:[hq,...towers,other],field:{layouts:{0:{b:[...towers.map(b=>[b.id,b.x,b.y]),[1,42,42],[2,12,12]],g:[1,2]}}},res:{honey:123,gem:456},army:{fork:480},next:200};
    assert.equal(trim(d),n>2,path);
    assert.deepEqual(d.buildings.filter(b=>b.k==='mortar').map(b=>b.id),towers.slice(Math.max(0,n-2)).map(b=>b.id));
    assert.equal(d.buildings[0],hq); assert.equal(d.buildings.at(-1),other);
    assert.deepEqual(d.res,{honey:123,gem:456}); assert.deepEqual(d.army,{fork:480}); assert.equal(d.next,200);
    assert.deepEqual(d.field.layouts[0].g,[1,2]);
    assert.deepEqual(d.field.layouts[0].b.map(p=>p[0]),[...towers.slice(Math.max(0,n-2)).map(b=>b.id),1,2]);
    const migrated=JSON.stringify(d); assert.equal(trim(d),false); assert.equal(JSON.stringify(d),migrated);
  }
  const d={buildings:[{id:3,k:'mortar',lv:5},{id:1,k:'mortar',lv:5},{id:2,k:'mortar',lv:5}]};
  trim(d); assert.deepEqual(d.buildings.map(b=>b.id),[1,2]);
  console.log(path+': cap, save migration, preservation, idempotence PASS');
}
