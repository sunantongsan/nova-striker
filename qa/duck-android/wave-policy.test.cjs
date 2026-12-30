'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'stress-480.js'),'utf8'),box={};
vm.createContext(box);vm.runInContext(src.slice(src.indexOf(' function wavePolicy('),src.indexOf('function deployAll(){')),box);
test('normal and heavy policies keep reserves without changing total roster',()=>{
  const normal=box.wavePolicy('normal'),heavy=box.wavePolicy('heavy');
  assert.equal(normal.initial,120);assert.equal(normal.limit,150);
  assert.equal(heavy.initial,180);assert.equal(heavy.limit,280);
  assert.equal(box.nextWave(normal,120,[60,180],false,0).count,30);
  assert.equal(box.nextWave(normal,120,[60,180],false,0).index,1);
  assert.equal(box.nextWave(heavy,180,[0,180],false,0).count,80);
  assert.equal(box.nextWave(normal,150,[60,180],false,0),null);
  assert.equal(box.nextWave(normal,100,[60,120],false,2),null);
  assert.equal(box.nextWave(normal,70,[60,120],false,2).count,80);
  assert.equal(box.nextWave(normal,70,[60,120],false,2).ally,true);
});
test('repeated attrition permits full 360 own plus 80 clan reserve without exceeding scenario concurrency',()=>{
  for(const tier of ['normal','heavy']){
    const p=box.wavePolicy(tier),q=[180-p.initial,180];let used=false,alive=p.initial,total=alive,turn=0;
    for(let i=0;i<80&&total<440;i++){
      alive=Math.max(0,alive-40);const a=box.nextWave(p,alive,q,used,turn);
      if(!a)continue;
      if(a.ally){assert.equal(used,false);used=true;}else q[a.index]-=a.count;
      alive+=a.count;total+=a.count;turn++;assert.ok(alive<=p.limit);assert.ok(total<=440);
    }
    assert.equal(total,440);assert.equal(q[0]+q[1],0);assert.ok(used);
  }
});
