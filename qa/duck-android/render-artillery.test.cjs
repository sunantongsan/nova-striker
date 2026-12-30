'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
function extract(file,from,to){const src=fs.readFileSync(path.join(root,file),'utf8');const i=src.indexOf(from),j=src.indexOf(to,i);assert.ok(i>=0&&j>i);return src.slice(i,j);}
test('hidden and rising artillery status ticks once, thaws, fires, hides without a mounted weapon',()=>{
 const R={aidClock:0,now:0,buildings:[{k:'hq'}],ducks:[{x:8,y:0,side:'duck'}],aidZones:[],tacMortarLog:{}};
 let statusCalls=0,shots=0;
 const B={mortar:{range:8,minRange:5,rate:7,splash:2,dmg:10}};
 const T=require('../../labs/tactics/rules.js');
 const box={R,B,T,TOASTER_LEVELS:20,local:()=>true,center:()=>({x:0,y:0}),mortarAmmo:()=> 'toast',flies:()=>false,turretTick:b=>{if(b.cool!==999){shots++;b.fire=R.aidClock;}},kitStatus:(b,dt)=>{statusCalls++;b.ice-=dt;}};
 vm.createContext(box);vm.runInContext(extract('labs/tactics/client.js',' const oldTurret=turretTick;',' // Tac effects'),box);
 const b={id:1,k:'mortar',lv:20,tacMortar:{phase:'hidden',next:0},ice:.5};
 const tick=(n,dt)=>{R.aidClock=n;R.now=n*1000;box.turretTick(b,dt);};
 tick(0,.25);tick(.25,.25);assert.equal(statusCalls,2);assert.equal(b.ice,0);assert.equal(b.tacMortar.phase,'hidden');
 tick(.5,.25);assert.equal(b.tacMortar.phase,'rise');tick(1.3,.25);assert.equal(shots,1);assert.equal(b.tacMortar.phase,'fired');
 tick(3.7,.25);assert.equal(b.tacMortar.phase,'hidden');assert.equal(B.mortar.range,8);assert.equal(B.mortar.dmg,10);assert.equal(R.tacMortarLog[1].rises,1);assert.equal(R.tacMortarLog[1].shots,1);assert.equal(R.tacMortarLog[1].hides,1);
});
test('compact fused pose preserves dimensions, caches exact frame and restores high-quality zoom/online',()=>{
 let paints=0,draws=[],alloc=[];
 const box={R:{bodyPerfCandidate:true,online:false},screen:'raid',cam:{s:34},shellFor:()=>1,modelReady:()=>true,oldBattle:()=>{},cache:new Map(),counts:{hits:0,poses:0,evictions:0},bytes:0,MAX_BYTES:24*1024*1024,silhouette:()=>({}),bounds:()=>({x:-30,y:-50,w:101,h:99}),document:{createElement:()=>{const c={getContext:()=>({setTransform(){}})};alloc.push(c);return c}},fusedPaint:()=>paints++,ctx:{drawImage:(...a)=>draws.push(a)},battleMaker:null};
 vm.createContext(box);vm.runInContext(extract('labs/fusion-mounts/fusion-client.js','  function poseRasterScale()','  // Different hull proportions'),box);
 const a=[1,2,3];box.battleMaker(a,7,2);box.battleMaker(a,7,2);assert.equal(paints,1);assert.equal(alloc[0].width,51);assert.equal(alloc[0].height,50);assert.deepEqual(draws[0].slice(1),[-60,-100,202,198]);
 box.cam.s=55;box.battleMaker(a,7,2);assert.equal(alloc[1].width,101);assert.equal(alloc[1].height,99);
 box.cam.s=34;box.R.online=true;box.battleMaker(a,7,2);assert.equal(paints,2);assert.equal(box.counts.compactPoses,1);
});
