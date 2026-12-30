'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {patch}=require('./guard-path-opt.cjs');
const source=fs.readFileSync(process.env.DUCK_PATH_SOURCE||path.resolve(__dirname,'../../features/duck-base/native71/game.js'),'utf8');
function extract(s){const a=s.indexOf('function searchPath('),b=s.indexOf('// Orders carry a bit mask',a);assert(a>=0&&b>a);return s.slice(a,b);}
const original=extract(source).replace('done[c] = 1;','done[c] = 1; R.guardRouteMetrics.expanded++;');
const candidate=extract(patch(source));
const MAP=90,NDX=[1,-1,0,0,1,1,-1,-1],NDY=[0,0,1,-1,1,-1,1,-1];
function engine(code,g,online,fast){
 const R={online,bodyPerfFastPath:fast,buildings:[{k:'hq'},{k:'wall',max:100}],guardRouteMetrics:{expanded:0}};
 const fn=new Function('MAP','grid','R','NDX','NDY','rectDist','wallBand','AID_RADIUS','var PATHBUF=null;'+code+';return searchPath;')(MAP,()=>g,R,NDX,NDY,()=>0,()=>1,4);
 return {R,fn};
}
function cost(p,sx,sy,g,target,reach){
 if(p===null)return Infinity;
 let x=sx,y=sy,c=0;
 for(const q of p){const nx=Math.floor(q.x),ny=Math.floor(q.y),dx=Math.abs(nx-x),dy=Math.abs(ny-y);assert(dx<=1&&dy<=1&&(dx||dy));assert.notEqual(g[ny*MAP+nx],1);
  if(dx&&dy){assert.notEqual(g[y*MAP+nx],1);assert.notEqual(g[ny*MAP+x],1);}
  c+=dx&&dy?1.414:1;x=nx;y=ny;
 }
 assert(Math.hypot(x+.5-target.x,y+.5-target.y)<=reach+.4500001);
 return c;
}
let rng=71431;function random(){rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;}
let allD=0,allA=0,reachD=0,reachA=0,baseMs=0,fastMs=0;
for(let map=0;map<6;map++){
 const g=new Int32Array(MAP*MAP);
 for(let y=2;y<MAP-2;y++)for(let x=2;x<MAP-2;x++){
  if(map===1&&x===45&&!(y>=35&&y<=38))g[y*MAP+x]=1;
  if(map===2&&x>=40&&x<=49&&y>=40&&y<=49)g[y*MAP+x]=1;
  if(map>=3&&random()<.14)g[y*MAP+x]=random()<.12?2:1;
 }
 const a=engine(original,g,null,false),b=engine(candidate,g,null,true),net=engine(candidate,g,{},true);
 for(let q=0;q<24;q++){
  const sx=3+(random()*15|0),sy=3+(random()*75|0),target=q===0&&map===2?{x:45.5,y:45.5}:{x:70+random()*15,y:3+random()*80},range=q===0&&map===2?1:1+(q%3),dc=a.R.guardRouteMetrics.expanded,ac=b.R.guardRouteMetrics.expanded;
  const t=performance.now();const x=a.fn(sx,sy,target,range,true);baseMs+=performance.now()-t;
  const u=performance.now();const y=b.fn(sx,sy,target,range,true);fastMs+=performance.now()-u;
  const dx=a.R.guardRouteMetrics.expanded-dc,dy=b.R.guardRouteMetrics.expanded-ac;allD+=dx;allA+=dy;
  const ca=cost(x,sx,sy,g,target,range),cb=cost(y,sx,sy,g,target,range);
  if(ca===Infinity)assert.equal(cb,Infinity);else{assert(Math.abs(ca-cb)<.005,'A* shortest-cost mismatch '+ca+' '+cb);reachD+=dx;reachA+=dy;}
  assert.deepEqual(net.fn(sx,sy,target,range,true),x,'Online route changed');
 }
}
assert(reachA<reachD*.6,'A* did not sufficiently reduce visited nodes');
assert.equal(allA>0,true);
console.log(JSON.stringify({cases:144,onlineParity:true,shortestCostParity:true,dijkstraNodes:allD,aStarNodes:allA,reachableDijkstraNodes:reachD,reachableAStarNodes:reachA,baseMs,fastMs}));
