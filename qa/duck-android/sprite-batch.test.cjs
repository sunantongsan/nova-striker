'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true, ...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox','--enable-webgl','--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:160,height:120}});
  await p.goto('data:text/html,<canvas id="world" width="160" height="120"></canvas>');
  await p.addScriptTag({content:fs.readFileSync(__dirname+'/sprite-batch.js','utf8')});
  const result=await p.evaluate(()=>{
   const world=document.querySelector('#world'),gpu=DuckSpriteBatch.create(world),c=gpu.proxy,source=document.createElement('canvas');
   source.width=16;source.height=16;const g=source.getContext('2d');g.fillStyle='#ff0000';g.fillRect(0,0,8,16);g.fillStyle='#0000ff';g.fillRect(8,0,8,16);
   gpu.begin();c.drawImage(source,0,0,8,16,4,4,40,40);c.globalAlpha=.5;c.drawImage(source,8,0,8,16,20,20,40,40);c.globalAlpha=1;
   c.save();c.translate(100,20);c.scale(-1,1);c.drawImage(source,0,0,16,16,0,0,32,32);c.restore();
   for(let i=0;i<50;i++)c.drawImage(source,0,0,8,16,120,70,4,4);
   gpu.end();
   function px(x,y){const a=new Uint8Array(4);gpu.gl.readPixels(x,120-y-1,1,1,gpu.gl.RGBA,gpu.gl.UNSIGNED_BYTE,a);return [...a];}
   const out={red:px(8,8),mixed:px(30,30),blue:px(50,50),flippedBlue:px(72,30),flippedRed:px(96,30),outside:px(1,1),stats:{...gpu.stats}};
   gpu.fail('test fallback');out.fallback=gpu.begin()===false;gpu.destroy();
   // Tiny test atlas: force five distinct downsampled sprites into four pages
   // in one frame, then reuse the evicted source. Old queued sprites must
   // retain their color, and generation checks must upload the right source.
   const tiny=DuckSpriteBatch.create(world,{pageSize:128}),t=tiny.proxy,colors=['#ff0000','#00ff00','#ffff00','#ff00ff','#0000ff'];
   const images=colors.map(color=>{const cv=document.createElement('canvas');cv.width=cv.height=96;const z=cv.getContext('2d');z.fillStyle=color;z.fillRect(0,0,96,96);return cv;});
   tiny.begin();for(let i=0;i<5;i++)t.drawImage(images[i],i%3*52,Math.floor(i/3)*52,48,48);
   t.drawImage(images[0],104,52,48,48);tiny.end();
   function tp(x,y){const a=new Uint8Array(4);tiny.gl.readPixels(x,120-y-1,1,1,tiny.gl.RGBA,tiny.gl.UNSIGNED_BYTE,a);return [...a];}
   out.recycle={first:tp(8,8),fourth:tp(8,60),fifth:tp(60,60),reused:tp(112,60),stats:{...tiny.stats}};
   tiny.destroy();return out;
  });
  assert.deepEqual(result.red,[255,0,0,255]);assert.deepEqual(result.outside,[0,0,0,0]);
  assert(Math.abs(result.mixed[0]-127)<=2&&Math.abs(result.mixed[2]-128)<=2&&result.mixed[3]===255);
  assert(Math.abs(result.blue[2]-128)<=2&&Math.abs(result.blue[3]-128)<=2);
  assert.deepEqual(result.flippedBlue,[0,0,255,255]);assert.deepEqual(result.flippedRed,[255,0,0,255]);
  assert.equal(result.stats.drawCalls,1);assert.equal(result.stats.sprites,53);assert(result.stats.hits>=50);assert(result.fallback);
  assert.deepEqual(result.recycle.first,[255,0,0,255]);assert.deepEqual(result.recycle.fourth,[255,0,255,255]);
  assert.deepEqual(result.recycle.fifth,[0,0,255,255]);assert.deepEqual(result.recycle.reused,[255,0,0,255]);
  assert(result.recycle.stats.recycles>=2&&result.recycle.stats.downsampled>=6&&!result.recycle.stats.fallbacks);
  assert.equal(result.recycle.stats.bytes,4*128*128*4);
  console.log('WEBGL SPRITE TEST PASS',JSON.stringify(result));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
