const {chromium}=require('playwright'),server=require('./server.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
 const common=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'],errors=[];
 async function launch(disable){
  const b=await chromium.launch({headless:true,args:[...common,...(disable?['--disable-webgl']:[])]});
  const p=await b.newPage({viewport:{width:844,height:390},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.waitForFunction(()=>window.duckLab?.available().ready&&duckLab.available().combat?.ticks>0,{},{timeout:40000});
  const state=()=>p.evaluate(()=>duckLab.available());const touch=await p.context().newCDPSession(p);
  const send=(type,touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints});
  const initial=await state();assert.equal(initial.count,300);assert.equal(initial.mode,disable?'original':'live');assert.equal(initial.combat.firstDuckShooters,300);assert.equal(initial.combat.firstTowerShooters,149);assert.equal(initial.drawer,false);
  const open=async()=>{if(!(await state()).drawer){await p.tap('#lab-toggle');await p.waitForFunction(()=>duckLab.available().drawer);await p.waitForTimeout(200)}};
  await open();assert.equal(await p.getAttribute('#lab-toggle','aria-expanded'),'true');await p.selectOption('#lab-fx','lite');await p.selectOption('#lab-count','100');await p.waitForFunction(()=>duckLab.available().count===100&&duckLab.available().combat.ticks>0);
  await p.tap('#lab-toggle');await p.waitForFunction(()=>!duckLab.available().drawer);await p.waitForTimeout(200);
  const a=await state();const hit=await p.evaluate(()=>document.elementFromPoint(400,250).id);assert.equal(hit,'lab-map-input');
  await send('touchStart',[{x:300,y:260,id:1}]);await send('touchMove',[{x:410,y:290,id:1}]);await send('touchEnd',[]);
  const moved=await state();assert.ok(moved.x-a.x>90,'finger drag x');assert.ok(moved.y-a.y>20,'finger drag y');
  await send('touchStart',[{x:330,y:250,id:1},{x:430,y:250,id:2}]);await send('touchMove',[{x:290,y:250,id:1},{x:470,y:250,id:2}]);await send('touchEnd',[]);
  const zoom=await state();assert.ok(zoom.s>a.s*1.5,'pinch zoom');
  await open();await p.tap('#lab-center');await p.waitForFunction(s=>Math.abs(duckLab.available().s-s)<.01,a.s);assert.ok(Math.abs((await state()).x-a.x)<.01,'center button');
  await p.tap('#lab-zoom-in');assert.ok((await state()).s>a.s,'zoom button');
  await p.selectOption('#lab-count','200');await p.waitForFunction(()=>duckLab.available().count===200);
  await p.selectOption('#lab-mode','atlas');await p.waitForFunction(()=>duckLab.available().mode==='atlas',{},{timeout:20000});
  await p.selectOption('#lab-mode','live');
  if(disable){await p.waitForFunction(()=>document.getElementById('lab-mode').value==='original'&&document.getElementById('lab-message').textContent.includes('ใช้งานไม่ได้'),{},{timeout:22000});assert.equal((await state()).mode,'original')}
  else{await p.waitForFunction(()=>duckLab.available().mode==='live',{},{timeout:25000});await p.screenshot({path:'results/lab3-menu.png'})}
  await p.selectOption('#lab-pan','pan');await p.waitForFunction(()=>duckLab.available().pan==='pan');
  await send('touchStart',[{x:300,y:250,id:1}]);await send('touchMove',[{x:350,y:260,id:1}]);await send('touchEnd',[]);
  assert.equal((await state()).pan,'static','touch cancels automated camera');assert.equal((await state()).drawer,false,'touch closes menu');
  await open();await p.tap('#lab-start');await p.waitForFunction(()=>duckLab.available().ready);
  await p.tap('#lab-compare');await p.waitForFunction(()=>duckLab.available().comparing);await p.tap('#lab-compare');await p.waitForFunction(()=>!duckLab.available().comparing);
  await p.tap('#lab-start');await p.waitForFunction(()=>!duckLab.available().comparing);
  console.log('PASS',disable?'without WebGL (2.5D works, 3D fallback)':'WebGL live',JSON.stringify({drag:[moved.x-a.x,moved.y-a.y],pinch:zoom.s/a.s,controls:true,drawer:true,combat:initial.combat}));
  await b.close();
 }
 try{fs.mkdirSync('results',{recursive:true});await launch(false);await launch(true);assert.deepEqual(errors,[]);console.log('Touch and menu tests passed; no page errors')}
 finally{server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
