'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const icons=require('../features/duck-base/clan-island/workshop-icons.js');
test('all 67 legacy and native71 equipment IDs have distinct in-bounds atlas cells and cached single draw',()=>{
  const cells=new Set();
  for(const id of [...Array.from({length:39},(_,i)=>i),40,41,42,43,44,45,46,47,48,50,51,52,53,54,55,56,57,58,60,61,62,63,64,65,66,67,68,69]){
    const r=icons.region(id);assert(r.x>=0&&r.x+r.w<=r.width&&r.y>=0&&r.y+r.h<=r.height);
    cells.add(JSON.stringify(r));let calls=[];
    const im={complete:true,naturalWidth:r.width,naturalHeight:r.height,dec:true};
    assert.equal(icons.draw({drawImage:(...args)=>calls.push(args)},id,n=>{assert.equal(n,r.file);return im;},()=>true,{x:2,y:2,w:146,h:112}),'drawn');
    assert.deepEqual(calls,[[im,r.x,r.y,160,160,19,2,112,112]]);
  }
  assert.equal(cells.size,67);for(const bad of [-1,39,49,59,70,NaN,1.2,null,'1'])assert.equal(icons.region(bad),null);
});
test('missing, malformed and pending assets never break gameplay or loop on a failed load',()=>{
  const g={drawImage(){throw Error('should not draw');}},rect={x:0,y:0,w:150,h:116};
  assert.equal(icons.draw(g,19,()=>({complete:false}),()=>false,rect),'wait');
  assert.equal(icons.draw(g,19,()=>({complete:true,naturalWidth:0,naturalHeight:0}),()=>false,rect),'fallback');
  assert.equal(icons.draw(g,19,()=>({complete:true,naturalWidth:800,naturalHeight:640,dec:false}),()=>false,rect),'wait');
  assert.equal(icons.draw(g,19,()=>{throw Error('missing');},()=>false,rect),'fallback');
});
test('hook changes only the workshop icon cut; core inventory/replay and both base variants are untouched',()=>{
  for(const variant of ['', 'native71']){
    const file=path.join(__dirname,'../features/duck-base',variant,'game.js');if(!fs.existsSync(file))continue;
    const original=fs.readFileSync(file,'utf8'),out=icons.inject(original);
    assert.equal(out.replace(/      if\(window\.DuckWorkshopIcons\)\{\n[\s\S]*?\n      \}\n/,'') ,original);
    assert.doesNotThrow(()=>new Function(out));
    assert.throws(()=>icons.inject('wrong version'),/Unsupported/);
  }
});
test('compressed sprite atlases are valid alpha WebP headers with expected dimensions and bounded download size',()=>{
  let total=0;
  for(const id of [0,19,40]){
    const r=icons.region(id),file=path.join(__dirname,'../features/duck-base/clan-island',r.file),buf=fs.readFileSync(file);
    assert.equal(buf.toString('ascii',0,4),'RIFF');assert.equal(buf.toString('ascii',8,12),'WEBP');
    assert.equal(buf.toString('ascii',12,16),'VP8X');
    assert.equal(buf[20]&16,16);
    assert.equal(buf.readUIntLE(24,3)+1,r.width);assert.equal(buf.readUIntLE(27,3)+1,r.height);
    assert.equal(buf.readUInt32LE(4)+8,buf.length);total+=buf.length;
  }
  assert(total<1250000,'new texture download budget');
});
