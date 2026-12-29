// Native 71: three troop branches and a defense hub reuse the existing editors.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/../features/duck-base/native71/game.js','utf8');
const forge={id:1,k:'forge',lv:11},studio={id:2,k:'studio',lv:11},lower={id:3,k:'studio',lv:2},tower={id:4,k:'slingshot',lv:15,powerLv:9,rangeLv:6,kit:[1,2,3,4,19,46],towerName:'old'},up={id:5,k:'slingshot',lv:5,kit:[0,0,4,0],up:{to:6}},normal={id:6,k:'slingshot',lv:2};
const designs={maker:[10,13,16,4],maker2:[10,13,16,4,0,62,0],maker3:[10,13,16,4,0,65,0]};
const D={buildings:[forge,studio,lower,tower,up,normal],tut:'done',res:{honey:123456,coin:2027},army:{maker:480},loot:{first:1,bag:{scope:1}},makers:designs};
const calls=[];let current;const dock={hidden:true};
function el(tag,cls){return {tag,className:cls||'',textContent:'',children:[],classList:{add(){}},append(...args){this.children.push(...args)},insertBefore(n,ref){this.children.splice(this.children.indexOf(ref),0,n)}};}
const e={D,screen:'home',kitText:(th,en)=>en,h:el,$:id=>dock,sfx(){},toast:t=>calls.push(['toast',t]),closeSheet(){},
 makerKeys:()=>Object.keys(designs),designOf:k=>designs[k],kitFull:()=>false,buildingName:b=>b.towerName||'tower',
 openSheet(title,build){current=el('body');current.title=title;build(current);},kitLab:(...a)=>calls.push(['kitLab',...a]),armsMenu:b=>calls.push(['armsMenu',b]),workMenu:b=>calls.push(['workMenu',b]),lootOpen:k=>calls.push(['lootOpen',k]),buildMenu:()=>calls.push(['buildMenu']),cam:{s:1},center:b=>b,centerCamera(){},selectBuilding:b=>calls.push(['selectBuilding',b])};
vm.runInNewContext(src.slice(src.indexOf('var KIT_GUNS='),src.indexOf('U.maker=Object.assign')),e);
vm.runInNewContext(src.slice(src.indexOf('var ASSEMBLY_TROOPS='),src.indexOf('popTick = (function (raw)',src.indexOf('var ASSEMBLY_TROOPS='))),e);
assert.equal(e.assemblyWorkshop('studio'),studio);
assert.equal(e.assemblyExisting('land'),'maker');
assert.equal(e.assemblyExisting('water'),'maker2');
assert.equal(e.assemblyExisting('air'),'maker3');
assert.equal(e.assemblyMovement('water',1),undefined);
assert.equal(e.assemblyMovement('water',2),62);
assert.equal(e.assemblyMovement('air',3),undefined);
assert.equal(e.assemblyMovement('air',4),65);
for(const g of ['land','water','air']){
 const p=e.assemblyPreset(g,11);
 assert(e.kitLevel(p,false)<=11&&e.assemblySupports(p,g));
 const order=Array.from(e.assemblyMoveOrder(g));assert.equal(new Set(order).size,10);assert.equal(order.length,10);assert(e.ASSEMBLY_TROOPS[g].moves.includes(order[0]));
}
assert(e.assemblySupports([10,13,16,4,0,63,66],'water'));
assert(e.assemblySupports([10,13,16,4,0,63,66],'air'));
assert(e.assemblySupports([10,13,16,4,0,63,66],'land'));
const before=JSON.stringify(D);
function flatten(n){return [n,...n.children.flatMap(flatten)];}
function tile(cls){return flatten(current).find(n=>n.tag==='button'&&n.className.includes(cls));}
function aux(label){return flatten(current).find(n=>n.tag==='button'&&n.textContent===label);}
e.assemblyMenu();
assert.equal(current.title,'Assemble');
for(const branch of ['land','water','air']){tile('assembly-'+branch).onclick();assert.deepEqual(calls.pop(),['kitLab',studio,null,branch]);}
aux('Arm existing troops').onclick();assert.deepEqual(calls.pop(),['armsMenu',studio]);
aux('Army-wide gear').onclick();assert.deepEqual(calls.pop(),['workMenu',studio]);
aux('Fitted items').onclick();assert.deepEqual(calls.pop(),['lootOpen',undefined]);
tile('assembly-defense').onclick();assert.equal(current.title,'Assemble defenses');
const tiles=flatten(current).filter(n=>n.tag==='button'&&n.className.includes('assembly-tile'));
assert.equal(tiles.length,4);
tiles[0].onclick();assert.deepEqual(calls.pop(),['kitLab',forge,null,'defense']);
tiles[1].onclick();assert.deepEqual(calls.pop(),['kitLab',forge,tower,'defense']);
tiles[2].onclick();assert.equal(calls.pop()[0],'toast');
tiles[3].onclick();assert.deepEqual(calls.pop(),['kitLab',forge,normal,'defense']);
aux('Defense-wide gear').onclick();assert.deepEqual(calls.pop(),['workMenu',forge]);
aux('Tower items').onclick();assert.deepEqual(calls.pop(),['lootOpen','slingshot']);
aux('‹ Back').onclick();assert.equal(current.title,'Assemble');
assert.equal(JSON.stringify(D),before,'the hub does not modify old player data');
e.lootButton();assert(!dock.hidden);
delete D.loot;e.lootButton();assert(!dock.hidden,'no need to earn loot to unlock the workshop shortcut');
D.tut=1;e.lootButton();assert(dock.hidden);D.hasReturnedFromRaid=true;e.lootButton();assert(!dock.hidden);
studio.lv=1;lower.lv=1;e.assemblyMenu();tile('assembly-air').onclick();assert.deepEqual(calls.pop(),['selectBuilding',studio]);assert.deepEqual(calls.pop(),['toast','Requires workshop Lv.4']);
e.D={buildings:[],tut:'done'};e.assemblyMenu();tile('assembly-land').onclick();assert.deepEqual(calls.pop(),['buildMenu']);
const prev=current;const stale=tile('assembly-air');e.D=D;stale.onclick();assert.equal(current,prev,'stale owner cannot open another account editor');
assert(src.includes('if(branch){slot=tab=5;}'));
assert(src.includes('assemblyMoveOrder(branch)'));
assert(src.includes("kitText('ประกอบ','Assemble')"));
console.log('PASS assembly hub: land/water/air presets, hybrid selection, direct factory routing, existing defenses, unlocks, old item inventory and unchanged account data');
