const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/../features/duck-base/';
const src=fs.readFileSync(root+'game.js','utf8');
let calls=[],created=0;
const ctx={drawImage(img){calls.push(img)}};
const env={ctx,img:file=>file,ready:()=>true,R:{},document:{createElement(){created++;return {getContext:()=>ctx}}}};
vm.runInNewContext(src.slice(src.indexOf('var MAKER_FRAMES='),src.indexOf('function kitBeam(')),env);
for(const [prefix,table,n] of [['maker',env.MAKER_FRAMES,168],['forge',env.FORGE_FRAMES,16]]){
  for(const [id,frames] of Object.entries(table)){
    const buf=fs.readFileSync(root+'assets/'+env.partImage(prefix==='forge',+id));
    assert.equal(buf.toString('ascii',8,12),'WEBP');
    assert.equal(frames.length,n*6);
    assert.ok(frames[4*6+2]>0);
    if(prefix==='forge'&&+id<10)for(let i=0;i<n;i++)assert.ok(frames[i*6+2]>0);
  }
}
const dirs=new Set();
for(let i=0;i<16;i++){
  const a=[i%2,i%6,2,8],angle=i*Math.PI/8;
  dirs.add(env.forgeGun(a,angle,0,0).dir);
  calls=[];env.paintForge(ctx,a,0,0,1,angle,0,false);
  assert.equal(calls[0],'forge_'+(10+a[0]*6+a[1])+'.webp');
  assert.deepEqual(calls.slice(1).sort(),['forge_2.webp','forge_8.webp']);
  calls=[];env.paintForge(ctx,a,0,0,1,angle,0,true);
  assert.deepEqual(calls,['forge_22.webp']);
}
assert.equal(dirs.size,16);
for(let i=0;i<168;i++)for(let j=0;j<3;j++)env.battleMaker([10,14,17,3],i,1);
assert.equal(created,168);
// Nineteen later parts share sheets; every pose sits inside its own sheet.
const later=Object.keys(env.MAKER_FRAMES).filter(id=>+id>=20);assert.equal(later.length,19);
for(const id of later){const b=fs.readFileSync(root+'assets/'+env.partImage(false,+id)),vp8x=b.toString('ascii',12,16)==='VP8X';assert(vp8x);
  const w=1+b.readUIntLE(24,3),h=1+b.readUIntLE(27,3),f=env.MAKER_FRAMES[id];for(let i=0;i<f.length;i+=6)assert(f[i]+f[i+2]<=w&&f[i+1]+f[i+3]<=h,id+' pose '+i/6);}
console.log('PASS modular art: 168 shared poses, 16 turret headings, dual weapons, rubble');
