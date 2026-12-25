const {chromium}=require('playwright'),server=require('./server.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/?benchmark=1',results=[],errors=[];
 const b=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.waitForFunction(()=>window.duckLab,{},{timeout:30000});
 for(const [mode,fx] of [['live','full'],['atlas','full'],['original','full'],['live','lite']]){
   const r=await p.evaluate(async({mode,fx})=>{const e=document.getElementById('lab-fx');e.value=fx;e.dispatchEvent(new Event('change'));return duckLab.run(300,mode,'static',24)},{mode,fx});
   const c=r.combat;assert.equal(c.firstDuckShooters,300,'all ducks shoot on tick one');assert.equal(c.firstTowerShooters,149,'all towers shoot on tick one');assert.equal(c.firstShots,2886,'actual simulated projectiles');assert.ok(c.duckHits>0&&c.towerHits>0,'both sides deal damage');
   assert.equal(r.activeMin,300,'population preserved');console.log('COMBAT',JSON.stringify({mode,fx,fps:r.fps,p95:r.frameP95,simP95:r.simP95,drawP95:r.drawP95,visible:r.visibleMean,combat:c}));
   results.push(r);fs.writeFileSync('results/combat.json',JSON.stringify({results,errors},null,2));
   if(mode==='live'&&fx==='full')await p.screenshot({path:'results/lab3-battle.png'});
 }
 assert.deepEqual(errors,[]);console.log('PASS actual volleys and hits in all four conditions');
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
