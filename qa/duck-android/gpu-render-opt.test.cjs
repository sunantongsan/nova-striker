'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function slice(file,start,end){const s=fs.readFileSync(path.join(__dirname,file),'utf8');const i=s.indexOf(start),j=s.indexOf(end,i);assert.ok(i>=0&&j>i);return s.slice(i,j);}
test('tracked numeric transform avoids native matrix allocation without changing coordinates',()=>{
 const box={};vm.createContext(box);vm.runInContext(slice('sprite-batch.js','function trackedTransform(g)','function create(world,options)'),box);
 let reads=0,native={a:2,b:1,c:0,d:3,e:9,f:4};
 const m=box.trackedTransform({getTransform(){reads++;return native;}});
 m.set([.75,0,0,.75,10,20]);assert.equal(m.get().a,.75);assert.equal(m.get().e,10);assert.equal(reads,0);
 m.invalidate();assert.equal(m.get(),native);assert.equal(m.get(),native);assert.equal(reads,1);
 native={a:1,b:0,c:0,d:1,e:21,f:22};m.set([{a:1}]);assert.equal(m.get(),native);assert.equal(reads,2);
 assert.equal(m.stats().hits,3);assert.equal(m.stats().reads,2);
});
test('overview raster remains stable across troop count changes and restores detail above zoom hysteresis',()=>{
 const R={bodyPerfCandidate:true,online:false,over:false},r={raid:R,mapMode:'webgl',raster:{}},box={R,cam:{s:34},screen:'raid',rasterReduced:false,window:{devicePixelRatio:1.5},canvas:{clientWidth:480,clientHeight:850,width:720,height:1275,style:{}},view:{},dirty:false,cameraFrame:null};
 vm.createContext(box);vm.runInContext(slice('stress-480.js',' function fixedOverview(r)',' fit=function()'),box);
 assert.equal(box.fixedOverview(r),true);box.fitOverview(r);assert.equal(box.canvas.width,360);assert.equal(box.canvas.height,638);assert.equal(r.raster.resizes,1);
 box.fitOverview(r);assert.equal(r.raster.resizes,1);box.rasterReduced=true;box.cam.s=44;assert.equal(box.fixedOverview(r),true);box.cam.s=49;assert.equal(box.fixedOverview(r),false);R.online=true;box.cam.s=34;assert.equal(box.fixedOverview(r),false);
});
