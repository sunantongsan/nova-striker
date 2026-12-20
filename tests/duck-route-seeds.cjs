// The restricted search for destination tiles must produce the identical
// next hop for every tile, including ties around wall corners.
const assert = require('node:assert/strict');
const src = require('node:fs').readFileSync(__dirname+'/../features/duck-base/game.js','utf8');
function part(start,end) {
  const i=src.indexOf(start), j=src.indexOf(end,i);
  assert(i>=0 && j>i);
  return src.slice(i,j);
}
const engine = new Function(`
  'use strict';
  var MAP=32, TERRAIN=new Uint8Array(MAP*MAP), B={wall:{size:1},hq:{size:3},camp:{size:2}};
  var R={buildings:[],routeCache:new Map(),fieldBudget:500},findPath;
  var clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  for(var i=0;i<MAP;i++){
    TERRAIN[MAP*9+i]=i%5===0?0:1;
    R.buildings.push({k:'wall',x:15,y:i,hp:35+i,max:100});
  }
  ${part('function rectDist(', '\n')}
  ${part('function grid()','function findPath(')}
  ${part('var NDX =','function searchPath(')}
  ${part('var SOLID = null;', 'function openGround(')}
  return {R, makeField, findPath, fieldToPoint, rectDist};
`)();
let checked=0;
for(const [x,y] of [[0,0],[29,29],[7,13],[15,2],[1,28],[12,8]]) {
  for (const k of ['hq','camp','wall']) for(const range of [0,.05,1.05,4.75,9]) for(const cola of [false,true]) {
    const goal={id:++checked,x,y,k};
    engine.R.routeCache.clear();
    engine.findPath({x:4,y:3,cola},goal,range);
    const result=engine.R.routeCache.values().next().value;
    assert.deepEqual(result,engine.makeField((a,b)=>engine.rectDist(a,b,goal)<=range+.45,cola));
  }
  assert.deepEqual(engine.fieldToPoint(x+.1,y+.8),engine.makeField((a,b)=>Math.floor(a)===x&&Math.floor(b)===y));
}
console.log('PASS bounded raid goals match full-map routing:',checked,'building and 6 point fields');
