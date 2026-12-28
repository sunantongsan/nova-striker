const test=require('node:test'),assert=require('node:assert/strict'),r=require('./rules.js');
test('lab level thresholds, valid recipes, ranks and costs',()=>{
 assert.deepEqual([0,1,2,3,4,5,6,15].map(r.capacity),[0,2,2,3,3,4,4,4]);
 assert.equal(r.recipe('freeze','attack','x',1,3),null);
 assert.equal(r.recipe('heal','heal','x',1,6),null);
 assert.equal(r.recipe('heal','freeze','x',1,6),null);
 assert.equal(r.recipe('bad','','x',1,6),null);
 assert.equal(r.recipe('armor','speed','x',3,5),null);
 assert.deepEqual(r.recipe('armor','speed','<Scout>',3,6),{p:'armor',s:'speed',name:'Scout',rank:3});
 assert(r.price('armor','speed',3)>r.price('armor','',1));
 assert(r.stats('armor',3,false).armor<=.35);
 assert(r.stats('heal',3,true).heal<r.stats('heal',3,false).heal);
 assert.equal(r.stats('freeze',3,false).targets,2);
});
test('mortar hidden, rises before fire, exposure, reload, repeat, frozen, last building',()=>{
 let a=r.mortarStep({},0,.05,false,false,false);assert.equal(a.visible,false);
 a=r.mortarStep(a,.25,.05,true,false,false);assert.equal(a.phase,'rise');assert(!a.canFire);
 a=r.mortarStep(a,1,.05,true,false,true);assert.equal(a.phase,'open');assert(!a.canFire);
 a=r.mortarStep(a,1.1,.05,true,false,false);assert(a.canFire);a=r.mortarFired(a,1.1);
 assert.equal(a.phase,'fired');assert(a.visible);assert(!a.canFire);
 a=r.mortarStep(a,3.5,.05,true,false,false);assert(!a.visible);
 a=r.mortarStep(a,7.9,.05,true,false,false);assert(!a.visible);
 a=r.mortarStep(a,8.2,.05,true,false,false);assert.equal(a.phase,'rise');
 a=r.mortarStep(a,9,.05,true,false,false);assert(a.canFire);
 let b=r.mortarStep({},0,.05,false,true,false);assert(b.visible);
 b=r.mortarStep(b,1,.05,false,true,false);assert(b.canFire);
 assert.equal(r.mortarRange(1,20),12);assert.equal(r.mortarRange(20,20),20);
});
test('six bunkers share exactly 120 housing, existing roster retained, no duplicates',()=>{
 const ids=[];for(const [n,size] of [[2,20],[5,10],[4,5],[5,2]])for(let i=0;i<n;i++)ids.push({id:ids.length,size});
 const {bins,left}=r.distribute(ids,Array(6).fill(20),u=>u.size);
 assert.equal(left.length,0);assert.deepEqual(bins.map(b=>b.used),Array(6).fill(20));
 assert.equal(new Set(bins.flatMap(b=>b.units.map(u=>u.id))).size,ids.length);
 const a=r.distribute(ids,[20],u=>u.size);
 assert.equal(a.bins[0].units.length+a.left.length,ids.length);
 assert.equal(r.bunkerLimit(15),6);assert.equal(r.wallLimit(175),87);
});
