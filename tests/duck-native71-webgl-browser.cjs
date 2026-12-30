const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]);const mime={'.html':'text/html','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.ogg':'audio/ogg','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://127.0.0.1').pathname);if(!p.startsWith(root+'/')){res.writeHead(403).end();return;}fs.readFile(p,(e,b)=>{if(e)res.writeHead(404).end();else res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(b)})});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let b;try{
 b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:844,height:390},deviceScaleFactor:1.5,hasTouch:true,isMobile:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 await p.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.duckReady===true,{},{timeout:60000});await p.waitForTimeout(2000);
 // Simulate an existing save containing four guns; reload the actual game twice.
 const q=await b.newPage({viewport:{width:844,height:390},deviceScaleFactor:1.5,hasTouch:true,isMobile:true});
 q.on('pageerror',e=>errs.push(String(e)));await q.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());await q.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});await q.waitForFunction(()=>window.duckReady===true,{},{timeout:60000});
 await q.evaluate(()=>{D.name='';D.res.coin=500;const mk=(id,lv,ammo)=>({id,k:'mortar',lv,x:MAIN.x+3,y:MAIN.y+3,mortarAmmo:ammo});D.buildings.push(mk(100002,4,'toast'),mk(100003,8,'durian'),mk(100004,8,'watermelon'),mk(100005,2,'toast'));D.next=100006;writeSave();});
 await q.reload({waitUntil:'domcontentloaded'});await q.waitForFunction(()=>window.duckReady===true&&artilleryCompensationChecked,{},{timeout:60000});
 const refund=await q.evaluate(()=>{const d=loadSave();return {coin:d.res.coin,guns:d.buildings.filter(b=>b.k==='mortar').map(b=>[b.id,b.lv,b.mortarAmmo]),receipt:d.artilleryRefund,notices:d.diamondNotices}});
 assert.equal(refund.coin,650);assert.deepEqual(refund.guns,[[100003,8,'durian'],[100004,8,'watermelon']]);assert.equal(refund.receipt.total,150);assert.equal(refund.notices.find(n=>n.key==='artillery-cap-compensation-v2').amount,150);assert.deepEqual(refund.receipt.records.map(r=>[r.level,r.amount]),[[4,100],[2,50]]);
 await q.reload({waitUntil:'domcontentloaded'});await q.waitForFunction(()=>window.duckReady===true&&artilleryCompensationChecked,{},{timeout:60000});
 assert.equal(await q.evaluate(()=>loadSave().res.coin),650);console.log('PASS actual persisted level-based refund 150 diamonds, two highest guns and no duplicate on restart');
 await q.evaluate(()=>{D.name='QA';document.documentElement.lang='th';showDiamondNotice()});
 await q.locator('.diamond-notice-card').waitFor({state:'visible'});assert.match(await q.locator('.diamond-notice-card').textContent(),/ชดเชยจากการอัปเดตเกม/);assert.match(await q.locator('.diamond-notice-card').textContent(),/สูงสุด 2 ป้อม/);assert.match(await q.locator('.diamond-notice-card').textContent(),/150/);
 await q.waitForTimeout(2400);assert(await q.locator('.diamond-notice-card').isVisible());await q.screenshot({path:'native71-webgl-compensation.png'});await q.getByRole('button',{name:'รับทราบ',exact:true}).click();assert.equal(await q.locator('.diamond-notice-card').count(),0);assert.equal(await q.evaluate(()=>loadSave().res.coin),650);assert(!await q.evaluate(()=>loadSave().diamondNotices.some(n=>n.key==='artillery-cap-compensation-v2')));
 await q.close();
 // Isolated 212 receipt that has already paid 100 diamonds for two unknown-level guns.
 const r=await b.newPage({viewport:{width:844,height:390},deviceScaleFactor:1.5,hasTouch:true,isMobile:true});
 r.on('pageerror',e=>errs.push(String(e)));await r.route('**/*',z=>z.request().url().startsWith(origin+'/')?z.continue():z.abort());await r.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});await r.waitForFunction(()=>window.duckReady===true&&artilleryCompensationChecked,{},{timeout:60000});
 await r.evaluate(()=>{D.name='';D.res.coin=600;D.artilleryRefund={version:1,ids:[100002,100005],total:100};D.diamondNotices=[];writeSave()});
 await r.reload({waitUntil:'domcontentloaded'});await r.waitForFunction(()=>window.duckReady===true&&artilleryCompensationChecked,{},{timeout:60000});
 const topup=await r.evaluate(()=>{const d=loadSave();return{coin:d.res.coin,receipt:d.artilleryRefund,notice:d.diamondNotices.find(n=>n.key==='artillery-cap-compensation-v2')}});
 assert.equal(topup.coin,1100);assert.equal(topup.receipt.total,600);assert.equal(topup.notice.amount,500);assert.equal(topup.notice.legacyCount,2);
 await r.reload({waitUntil:'domcontentloaded'});await r.waitForFunction(()=>window.duckReady===true&&artilleryCompensationChecked,{},{timeout:60000});assert.equal(await r.evaluate(()=>loadSave().res.coin),1100);
 await r.evaluate(()=>{D.name='QA';document.documentElement.lang='th';showDiamondNotice()});await r.locator('.diamond-notice-card').waitFor({state:'visible'});assert.match(await r.locator('.diamond-notice-card').textContent(),/250 เพชรต่อป้อม/);assert.match(await r.locator('.diamond-notice-card').textContent(),/300 เพชรต่อป้อม/);await r.screenshot({path:'native71-webgl-compensation-topup.png'});await r.getByRole('button',{name:'รับทราบ',exact:true}).click();assert.equal(await r.evaluate(()=>loadSave().res.coin),1100);await r.close();
 console.log('PASS actual legacy 500 top-up, two restart checks, persistent Thai update explanation and acknowledgement');
 const limit=await p.evaluate(()=>{const list=[{k:'mortar',id:4,lv:1},{k:'mortar',id:5,lv:6},{k:'hq',id:3,lv:15},{k:'mortar',id:1,lv:6},{k:'mortar',id:2,lv:6}],before=JSON.stringify(list);
 return{cap:Array.from({length:25},(_,i)=>maxCount('mortar',i+1)),ids:artilleryActiveLayout(list).map(b=>b.id),unchanged:before===JSON.stringify(list),reach:artillerySpec({lv:20,mortarAmmo:'toast'},2).range,old:artillerySpec({lv:20,mortarAmmo:'toast'},1).range,map:MAP}});
 assert(Math.max(...limit.cap)===2);assert.equal(limit.cap[24],2);assert.deepEqual(limit.ids,[3,1,2]);assert(limit.unchanged);assert.equal(limit.reach,limit.map*.6);assert.equal(limit.old,20);console.log('PASS actual client cap and map-scaled range',limit);
 // Use actual game menus and persistent save, with only a synthetic test building and honey.
 const initial=await p.evaluate(()=>{D.tut=999;D.starterDuck={skip:1,taught:1};if(typeof starterClose==='function')starterClose();D.name=D.name||'QA';D.res.honey=1000000;const home={id:999999,k:'mortar',lv:3,x:MAIN.x+3,y:MAIN.y+3};D.buildings.push(home);selectBuilding(home);return {price:artilleryQuote(home,'durian').price,honey:D.res.honey,lv:home.lv,name:buildingName(home)}});
 assert.match(initial.name,/Bread Artillery|ปืนใหญ่ขนมปัง/);
 await p.locator('#panel .artillery-status').click();await p.waitForTimeout(350);await p.screenshot({path:'native71-webgl-ammo-menu.png'});
 await p.locator('#sheet .sheet-body button').nth(1).click();
 const queued=await p.evaluate(()=>{const home=D.buildings.find(b=>b.id===999999),saved=loadSave().buildings.find(b=>b.id===home.id);return{honey:D.res.honey,job:home.mortarJob,active:artilleryKind(home),saved:saved.mortarJob,lv:home.lv,repeated:artilleryStart(home,'watermelon')}});
 assert.equal(queued.honey,initial.honey-initial.price);assert.equal(queued.active,'toast');assert.equal(queued.lv,3);assert.equal(queued.job.kind,'durian');assert.deepEqual(queued.job,queued.saved);assert(!queued.repeated);
 await p.waitForTimeout(300);await p.screenshot({path:'native71-webgl-ammo-production.png'});
 const complete=await p.evaluate(()=>{const home=D.buildings.find(b=>b.id===999999),until=home.mortarJob.until;const early=artilleryFinish(home,until-1),done=artilleryFinish(home,until),saved=loadSave().buildings.find(b=>b.id===home.id);const profile=artillerySpec(home);const snap=snapshotBase().layout.find(b=>b.id===home.id);return{early,done,active:artilleryKind(home),saved:saved.mortarAmmo,lv:home.lv,damage:profile.dmg,snapshot:snap.mortarAmmo}});
 assert.deepEqual(complete,{early:false,done:true,active:'durian',saved:'durian',lv:3,damage:75,snapshot:'durian'});await p.waitForTimeout(1100);await p.screenshot({path:'native71-webgl-ammo-ready.png'});
 await p.evaluate(()=>{closeSheet();selectBuilding(null);D.buildings=D.buildings.filter(b=>b.id!==999999);});
 const start=await p.evaluate(()=>{const original=DuckSpriteBatch.create;DuckSpriteBatch.create=function(c){const x=original(c);window.probeGPU=x;window.softwareGPU=x.stats.software;x.stats.software=false;return x};D.tut=999;D.starterDuck={skip:1,taught:1};if(typeof starterClose==='function')starterClose();D.army.fork=480;enterRaid(15);const mortars=R.buildings.filter(b=>b.k==='mortar');if(mortars.length>2)throw Error('local raid artillery cap');mortars.forEach((b,i)=>b.mortarAmmo=['toast','durian','watermelon'][i%3]);centerCamera(25);return {count:R.army.fork,cam:[cam.x,cam.y,cam.s]}});assert.equal(start.count,480);
 await p.waitForFunction(()=>window.probeGPU&&(window.probeGPU.stats.frames>3||window.probeGPU.failed),{},{timeout:20000});
 const phases=await p.evaluate(()=>{const towers=R.buildings.filter(b=>breadArtillery(b));if(!towers.length)throw Error('no mortar in actual cat base');const b=towers[0],before=JSON.stringify(b),t=R.now||battleClock();const phases=[breadExposure(b,R,t),breadExposure({...b,press:.24},R,t),breadExposure({...b,press:.38},R,t),breadExposure({...b,fire:t},R,t+100),breadExposure({...b,fire:t},R,t+510),breadExposure({...b,fire:t},R,t+760),breadExposure(b,null,t),breadLid({...b,press:.05},R,t),breadLid({...b,fire:t},R,t+880)];if(JSON.stringify(b)!==before)throw Error('tower mutated');return phases.map(x=>Math.round(x*100)/100)});assert.deepEqual(phases,[0,.5,1,1,.5,0,0,.5,.5]);await p.screenshot({path:'native71-webgl-bread-hidden.png'});
 // Exercise the actual Canvas2D tower painter with genuine game art in each owner/attacker state.
 await p.waitForFunction(()=>{const b=R.buildings.find(b=>breadArtillery(b));return b&&ready(img(levelArt(b.lv,ART.turrets.mortar.stages).file));},{},{timeout:20000});
 const hatchProof=await p.evaluate(()=>{
   const old=[ctx,cam,view,R,screen],base=R.buildings.find(b=>breadArtillery(b)),t=10000;
   const contact=document.createElement('canvas');contact.width=960;contact.height=360;const cg=contact.getContext('2d');
   const cases=[
     ['Owner home',null,{},0,true,0],
     ['Enemy idle',{}, {},0,false,0],
     ['Open lid',{drill:true},{press:.05},0,true,.5],
     ['Rise',{drill:true},{press:.24},0,true,1],
     ['Fire',{replay:true},{fire:t},100,true,1],
     ['Retract',{replay:true},{fire:t},510,true,1],
     ['Close lid',{drill:true},{fire:t},880,true,.5],
     ['Owner concealed',{replay:true},{fire:t},1100,true,0]
   ],records=[];
   try{for(let i=0;i<cases.length;i++){
     const [name,mode,state,age,expectedHatch,expectedLid]=cases[i];
     const cv=document.createElement('canvas');cv.width=240;cv.height=180;const g=cv.getContext('2d'),calls=[];
     g.fillStyle='#698e55';g.fillRect(0,0,240,180);
     ctx=new Proxy(g,{get(o,k){if(k==='drawImage')return (...args)=>{calls.push(args);return o.drawImage(...args);};const v=Reflect.get(o,k,o);return typeof v==='function'?v.bind(o):v;},set(o,k,v){return Reflect.set(o,k,v,o);}});
     cam=Object.assign({},old[1],{s:46,x:0,y:0});view=Object.assign({},old[2],{w:240,h:180,dpr:1});
     const b=Object.assign({},base,{fire:0,press:0,cool:0,hp:base.max,dead:false},state);
     screen=mode?'raid':'home';R=mode?Object.assign({},old[3],mode,{now:t+age,over:false}):null;
     const c=center(b),p=toScreen(c.x,c.y);cam.x+=120-p.x;cam.y+=122-p.y;
     drawBuilding(b,mode?R:D);
     const hatch=calls.some(a=>a[0]===breadHatchFrame(expectedLid)),gun=calls.find(a=>a[0]===img(levelArt(b.lv,ART.turrets.mortar.stages).file)&&a.length===9);
     records.push({name,hatch,expectedHatch,height:gun?gun[4]:0});
     const x=i%4*240,y=Math.floor(i/4)*180;cg.drawImage(cv,x,y);cg.font='bold 14px sans-serif';cg.fillStyle='white';cg.fillText(name,x+10,y+20);
   }}finally{[ctx,cam,view,R,screen]=old;}
   return {records,png:contact.toDataURL('image/png').split(',')[1]};
 });
 for(const r of hatchProof.records)assert.equal(r.hatch,r.expectedHatch,r.name);
 assert.deepEqual(hatchProof.records.map(r=>r.height),[0,0,0,96,192,96,0,0]);fs.writeFileSync('native71-webgl-bread-hatch-cycle.png',Buffer.from(hatchProof.png,'base64'));
 console.log('PASS actual mortar painter, owner home and replay/drill cycles, enemy concealment, real sprite crop and cached hatch');
 const pre=await p.evaluate(()=>({stats:window.probeGPU.stats,failed:window.probeGPU.failed,connected:window.probeGPU.layer.isConnected}));console.log('pre',pre);assert(!pre.failed&&pre.connected);
 const deployCount=await p.evaluate(()=>{const cells=[];R.pick='fork';for(let y=.5;y<MAP;y++)for(let x=.5;x<MAP;x++)if(canDeploy(x,y)&&!onWater(x,y))cells.push([x,y]);if(!cells.length)throw Error('no landing');let n=0;for(let i=0;i<480;i++)if(deploy(...cells[i%cells.length]))n++;return n});assert.equal(deployCount,480);
 await p.waitForFunction(()=>R.buildings.some(b=>breadArtillery(b)&&b.fire>0),{},{timeout:45000});await p.screenshot({path:'native71-webgl-bread-firing.png'});await p.waitForTimeout(1200);const after=await p.evaluate(()=>({cam:[cam.x,cam.y,cam.s],deployed:R.deployed,gpu:window.probeGPU.stats,failed:window.probeGPU.failed,err:window.duckError||null}));console.log('after',after);assert.equal(after.deployed,480);assert.deepEqual(after.cam,start.cam);assert(!after.failed);assert(after.gpu.sprites>0);assert(!after.err);assert.equal(await p.locator('#starter-duck').count(),0);await p.screenshot({path:'native71-webgl-raid.png'});
 const pan=await p.evaluate(()=>{cam.x+=40;drawMovingCamera(performance.now(),0,R);return{cam:[cam.x,cam.y,cam.s],visible:window.probeGPU.layer.style.display}});assert.equal(pan.visible,'none');assert.equal(pan.cam[0],start.cam[0]+40);
 await p.waitForTimeout(1000);const back=await p.evaluate(()=>({cam:[cam.x,cam.y,cam.s],visible:window.probeGPU.layer.style.display,failed:window.probeGPU.failed}));assert.deepEqual(back.cam,pan.cam);assert(!back.failed);await p.screenshot({path:'native71-webgl-pan.png'});
 const fallback=await p.evaluate(()=>{window.probeGPU.fail('intentional test fallback');drawScene(0);return{disconnected:!window.probeGPU.layer.isConnected,cam:[cam.x,cam.y,cam.s],deployed:R.deployed}});assert(fallback.disconnected);assert.deepEqual(fallback.cam,pan.cam);assert.equal(fallback.deployed,480);assert.deepEqual(errs,[]);console.log('PASS production source 480 actual deployments, no automatic camera, manual snapshot and fallback; software browser only, not phone FPS.');
 }finally{if(b)await b.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
