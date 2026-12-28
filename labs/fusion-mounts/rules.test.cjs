'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {slots,preview,duckForm,needs}=require('./rules.cjs');
test('levels gate all four sockets monotonically and cap at four',()=>{
 for(let hq=1;hq<=25;hq++){
  let forge=Math.max(0,hq-4);
  let expected=[5,8,11,14].filter(n=>hq>=n).length;
  assert.equal(slots({hq,forge,tower:hq}),expected);
 }
 assert.equal(slots({hq:15,forge:11,tower:7}),1);
 assert.equal(slots({hq:15,forge:3,tower:15}),1);
});
test('plain tower remains unmodified, four distinct additions retain its original attack',()=>{
 const b=Object.freeze({id:235,k:'watergun',lv:14,x:4,y:8,up:null});
 const before=JSON.stringify(b),q=preview(b,[4,1,2,3],{hq:15,forge:11},2052000);
 assert.equal(q.ok,true);assert.equal(q.original,'watergun');assert.equal(q.normalDamagePct,100);assert.equal(q.supplementalDpsBudgetPct,35);
 assert.equal(q.weapons.length,4);assert.equal(q.max,4);assert.equal(JSON.stringify(b),before);
});
test('invalid, repeated, locked, unfinished and old custom tower installs rejected',()=>{
 const b={k:'slingshot',lv:14},l={hq:15,forge:11};
 for(const [base,guns,levels] of [[b,[4,4],l],[b,[4,1,2,3,5],l],[b,[999],l],[b,[29],{hq:8,forge:4}],[{...b,up:{}},[4],l],[{...b,kit:[0,0,4,0]},[4],l],[{...b,k:'hq'},[4],l],[{...b,lv:4},[4],l],[b,[46,4,1,2],l]]) assert.equal(preview(base,guns,levels,2052000).ok,false);
 assert.equal(preview(b,[46,4,1],l,2052000).ok,true);
});
test('all 26 existing tower weapon ids recognized, distinct combinations canonical',()=>{
 const b={k:'mortar',lv:15},l={hq:15,forge:11};
 assert.equal(Object.keys(needs).length,26);
 for (const id of Object.keys(needs).map(Number)) assert.equal(preview(b,[id],l,2052000).ok,true);
 assert.deepEqual(preview(b,[4,1,2],l,2052000),preview(b,[2,1,4],l,2052000));
});
test('more sockets increase economic investment; price not a queue or debit',()=>{
 const b={k:'slingshot',lv:15},l={hq:15,forge:11};
 let prev={honey:0,hours:0};
 for(let i=1;i<=4;i++){let q=preview(b,[4,1,2,3].slice(0,i),l,2052000);assert(q.honey>prev.honey&&q.hours>prev.hours);prev=q;}
});
test('actual blueprint ids retain exact shape key without mutation; 10 locomotion profiles',()=>{
 const a=Object.freeze([10,13,16,4,0,60,0]);
 const keys=new Set(),shapes=new Set();
 for(let i=60;i<=69;i++){
 const p=Object.freeze([10,13,16,4,0,i,0]),q=duckForm(p);
 keys.add(q.key);shapes.add(q.shape);assert.equal(q.domain,i>=65&&i<=67?'air':(i>=62&&i<=64||i>=68)?'water':'land');
 }
 assert.equal(keys.size,10);assert.equal(shapes.size,10);assert.deepEqual(a,[10,13,16,4,0,60,0]);
 assert.notEqual(duckForm(a).key,duckForm([11,13,16,4,0,60,0]).key);
 assert.notEqual(duckForm(a).key,duckForm([10,13,16,4,3,60,0]).key);
 assert.equal(duckForm([10,13,16,4]).domain,'land');
 assert.equal(duckForm([10,13,16,4,0,62,66]).domain,'air');
 assert.throws(()=>duckForm([10,13,16,4,0,66,62]));
});
