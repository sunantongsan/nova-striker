const {chromium}=require('playwright'),server=require('./server.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/?benchmark=1',results=[],errors=[],actual=[];
 const b=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.waitForFunction(()=>window.duckLab,{},{timeout:30000});
 // Run native engine without graphics to validate whole battle (not decorative simulation).
 for(const count of [100,200,300]){
   const a=await p.evaluate(count=>{const fixture=duckLab.setup(count,'original','static');const start=duckLab.available().combat;const s=duckLab.advanceOnly(count===300?1600:400);return {fixture,start,...s} },count);
   assert.equal(a.start.launched,count);
   assert.equal(a.start.duckShots,0);
   assert.equal(a.start.towerShots,0);
   assert.ok(a.combat.moved>=count*.85, 'actual marching');
   assert.ok(a.combat.duckHits>0 && a.combat.towerHits>0, 'both sides actually damage');
   assert.ok(a.combat.towersLost>0 && a.combat.ducksLost>0, 'real destruction and casualties');
   assert.ok(a.combat.turned>0 && a.combat.retarget>0,'turret aims, units retarget');
   if(count===300){assert.equal(a.combat.towerShooters,149);assert.equal(a.combat.towersLost,149);assert.ok(a.combat.over&&a.combat.hqDead)}
   actual.push(a);console.log('ASSAULT',count,JSON.stringify(a.combat));
 }
 // Each renderer draws the same simulated attack sequence starting at t=2s.
 for(const [mode,fx] of [['live','full'],['atlas','full'],['original','full'],['live','lite']]){
   const r=await p.evaluate(async({mode,fx})=>{const e=document.getElementById('lab-fx');e.value=fx;e.dispatchEvent(new Event('change'));return duckLab.run(300,mode,'static',36)},{mode,fx});
   const c=r.combat;assert.ok(c.moved>0&&c.duckShooters>0&&c.towerShooters>0&&c.duckHits>0&&c.towerHits>0,'real battle in rendered sample');
   assert.ok(c.peakShots>0&&c.towersLost>0);console.log('RENDER',JSON.stringify({mode,fx,fps:r.fps,p95:r.frameP95,simP95:r.simP95,drawP95:r.drawP95,visible:r.visibleMean,mesh:r.modelTrisMax,combat:c}));
   results.push(r);fs.writeFileSync('results/combat.json',JSON.stringify({actual,results,errors},null,2));
   if(mode==='live'&&fx==='full')await p.screenshot({path:'results/lab4-battle.png'});
 }
 assert.deepEqual(errors,[]);console.log('PASS actual movement, attack, destruction and renderer comparison');
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
