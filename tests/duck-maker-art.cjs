const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/../features/duck-base/';
const src=fs.readFileSync(root+'game.js','utf8');
let calls=[],created=0;
const ctx={drawImage(img){calls.push(img)}};
const env={ctx,img:file=>file,ready:()=>true,R:{},document:{createElement(){created++;return {getContext:()=>ctx}}}};
vm.runInNewContext('var ISO=.75,ZUP=.661;'+src.slice(src.indexOf('function kitGuns('),src.indexOf('function kitForce('))+src.slice(src.indexOf('var FORGE_UNIT='),src.indexOf('// Each frame has a packed'))+src.slice(src.indexOf('var MAKER_FRAMES='),src.indexOf('function kitBeam(')),env);
for(const [prefix,table,n] of [['maker',env.MAKER_FRAMES,168],['forge',env.FORGE_FRAMES,16]]){
  for(const [id,frames] of Object.entries(table)){
    const buf=fs.readFileSync(root+'assets/'+env.partImage(prefix==='forge',prefix==='forge'?id:+id));
    assert.equal(buf.toString('ascii',8,12),'WEBP');
    assert.equal(frames.length,(id[0]==='x'?19:prefix==='forge'&&id[0]==='b'?13:n)*6);
    assert.ok(frames[4*6+2]>0);
    if(prefix==='forge'){const w=1+buf.readUIntLE(24,3),h=1+buf.readUIntLE(27,3);assert.equal(buf.toString('ascii',12,16),'VP8X');for(let i=0;i<frames.length;i+=6)assert.ok(frames[i+2]>0&&frames[i]+frames[i+2]<=w&&frames[i+1]+frames[i+3]<=h,id+' frame '+i/6);}
  }
}
const dirs=new Set(),painted=(a,angle,dead)=>{calls=[];env.paintForge(ctx,a,0,0,1,angle,1e9,dead);return calls;};
assert.equal(Object.keys(env.FORGE_FRAMES).length,30);
for(let i=0;i<16;i++){
  const angle=i*Math.PI/8,two=[i%2,i%6,2,8],four=[i%2,i%6,19,27,1,28];dirs.add(env.forgeGun(two,angle,0,0).dir);
  let got=painted(two,angle);assert.equal(got[0],'forge_b1.webp');assert.deepEqual(got.slice(1).sort(),['forge_2.webp','forge_8.webp']);
  got=painted(four,angle);assert.equal(got[0],'forge_b2.webp');assert.deepEqual(got.slice(1).sort(),['forge_1.webp','forge_19.webp','forge_27.webp','forge_28.webp']);
  assert.deepEqual(painted([0,1,4,0],angle),['forge_b1.webp','forge_4.webp']);assert.equal(painted([0,1,4,5,3],angle).length,4);
  assert.deepEqual(painted(four,angle,true),['forge_b2.webp']);
  // four guns, four places: two on each deck, the upper pair higher on the screen
  const at=[0,1,2,3].map(n=>env.forgeGun(four,angle,n,0));assert.equal(new Set(at.map(p=>p.x.toFixed(1)+','+p.y.toFixed(1))).size,4);
  assert.ok(Math.max(at[2].y,at[3].y)<Math.min(at[0].y,at[1].y));for(const p of at)assert.ok(Number.isFinite(p.mx)&&Number.isFinite(p.my));
}
assert.equal(dirs.size,16);
for(let i=0;i<168;i++)for(let j=0;j<3;j++)env.battleMaker([10,14,17,3],i,1);
assert.equal(created,168);
// Nineteen later parts share sheets; every pose sits inside its own sheet.
const later=Object.keys(env.MAKER_FRAMES).filter(id=>+id>=20);assert.equal(later.length,47);
for(const id of later){const b=fs.readFileSync(root+'assets/'+env.partImage(false,+id)),vp8x=b.toString('ascii',12,16)==='VP8X';assert(vp8x);
  const w=1+b.readUIntLE(24,3),h=1+b.readUIntLE(27,3),f=env.MAKER_FRAMES[id];for(let i=0;i<f.length;i+=6)assert(f[i]+f[i+2]<=w&&f[i+1]+f[i+3]<=h,id+' pose '+i/6);}
console.log('PASS modular art: 168 shared poses, 16 turret headings, dual weapons, rubble');
