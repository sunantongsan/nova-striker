'use strict';
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const scene=fs.readFileSync('qa/duck-android/scene.js','utf8');
const dir=process.env.SHOTS||'/tmp/duck-shots';fs.mkdirSync(dir,{recursive:true});
let evaluate,screenshot,cleanup;
async function poll(fn,timeout=60000){let v,err;const deadline=Date.now()+timeout;while(Date.now()<deadline){try{v=await fn();if(v)return v;}catch(e){err=e;}await pause(1000);}throw Error('Poll timed out '+JSON.stringify(v)+' '+err);}
async function run(){
 if(process.argv[2]==='android'){
  const pkg='com.sunantongsan.duckclans.qa';
  const adb=(...a)=>cp.execFileSync('adb',a,{encoding:'utf8'}).trim();
  adb('shell','am','start','-n',pkg+'/.MainActivity');
  const pid=await poll(()=>adb('shell','pidof',pkg));
  adb('forward','tcp:9222','localabstract:webview_devtools_remote_'+pid);
  const target=await poll(async()=>{const list=await (await fetch('http://127.0.0.1:9222/json')).json();return list.find(a=>a.url.includes('127.0.0.1:8765'));});
  const socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j;});
  let id=0;const pending=new Map();
  socket.onmessage=e=>{const m=JSON.parse(e.data);const cb=pending.get(m.id);if(cb){pending.delete(m.id);cb(m);}else if(m.method==='Runtime.exceptionThrown')console.log('ANDROID JS ERROR',JSON.stringify(m.params.exceptionDetails));};
  socket.send(JSON.stringify({id:0,method:'Runtime.enable'}));
  evaluate=async expression=>{const n=++id;const p=new Promise(r=>pending.set(n,r));socket.send(JSON.stringify({id:n,method:'Runtime.evaluate',params:{expression,awaitPromise:true,returnByValue:true}}));const m=await p;if(m.error||m.result?.exceptionDetails)throw Error(JSON.stringify(m.error||m.result.exceptionDetails));return m.result.result.value;};
  screenshot=async n=>fs.writeFileSync(dir+'/'+n+'.png',cp.execFileSync('adb',['exec-out','screencap','-p'],{maxBuffer:20e6}));
  cleanup=()=>socket.close();
 }else{
  const {chromium}=require('playwright');
  const b=await chromium.launch({headless:true,args:['--no-sandbox']});
  const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1,hasTouch:true,locale:'th-TH'});
  p.on('pageerror',e=>console.log('PAGE ERROR',e.message));
  await p.route('**/*',r=>/^http:\/\/127\.0\.0\.1:876[56]\//.test(r.request().url())?r.continue():r.abort());
  await p.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
  evaluate=s=>p.evaluate(s);screenshot=n=>p.screenshot({path:dir+'/'+n+'.png'});cleanup=()=>b.close();
 }
 try{
  await poll(()=>evaluate('!!window.duckReady'),120000);
  await evaluate(scene);
  console.log('SETUP',await evaluate('QA.setup()'));
  for(const k of ['studio','forge']){
   assert.equal(await evaluate('QA.open('+JSON.stringify(k)+')'),true);
   const stats=await poll(async()=>{const s=await evaluate('QA.icons()');console.log('ART',k,s.cards,s.painted,s.viewportCoverage,s.cardArea,s.atlases);return s.cards>0&&s.painted===s.cards&&s.viewportCoverage>=.90&&s.cardArea>100&&Object.values(s.atlases).every(Boolean)?s:null;},45000);
   await pause(1000);await evaluate('QA.dismissNotice()');await pause(500);await screenshot('workshop-'+k); console.log('WORKSHOP',k,JSON.stringify(stats));
   if(k==='studio'){await evaluate("(()=>{const grid=document.querySelector('#ndlab .parts');const b=[...grid.querySelectorAll('[data-part]')].find(x=>+x.dataset.part>=40);if(b){b.scrollIntoView({block:'center'});b.click();}})()");await pause(1400);await evaluate('QA.dismissNotice()');await pause(500);await screenshot('workshop-household');}
  }
  if((process.argv[2]==='android'&&!process.argv.includes('--workshop-only')&&!process.argv.includes('--war-only'))||process.argv.includes('--combat')||process.argv.includes('--battle-only')){
   for(const [kind,count] of [['prop',36],['fork',360],['fan',12]]){
    const space=await evaluate('U['+JSON.stringify(kind)+'].space');assert.equal(space*count,360,'Army must use exactly 360 housing');console.log('ARMY',kind,JSON.stringify({count,space,housing:space*count}));
    const first=await evaluate('QA.fight('+JSON.stringify(kind)+','+count+')');assert.equal(first.deployed,count);
    await evaluate("(()=>{const r=window.qaBattle;window.qaFullFrames=[];let last=performance.now();function observe(t){window.qaFullFrames.push(t-last);last=t;if(!r.over)requestAnimationFrame(observe);}requestAnimationFrame(observe);})()");
    await screenshot('battle-'+kind+'-deploy');
    const changed=await poll(async()=>{const s=await evaluate('QA.status()');console.log('BATTLE',kind,JSON.stringify(s));return s.damage>0&&(s.living<count||s.shots>0||s.destroyed>0)?s:null;},90000);
    await screenshot('battle-'+kind+'-combat');
    let final=changed;
    assert(Number.isFinite(first.time)&&first.time>0&&first.time<=900,'Invalid battle timer');
    const deadline=Date.now()+Math.ceil(first.time*1000*1.4)+90000;
    let lastProgress=Date.now(),lastTime=final.time;
    while(!final.over&&Date.now()<deadline){await pause(5000);final=await evaluate('QA.status()');console.log('BATTLE',kind,JSON.stringify(final));if(final.time<lastTime-.1){lastProgress=Date.now();lastTime=final.time;}assert(final.over||Date.now()-lastProgress<35000,'Battle timer stopped advancing');}
    await screenshot('battle-'+kind+'-result');
    const fullFrames=await evaluate("(()=>{const a=window.qaFullFrames.slice().sort((x,y)=>x-y);return {samples:a.length,p50:a[Math.floor(a.length*.50)]||0,p95:a[Math.floor(a.length*.95)]||0,p99:a[Math.floor(a.length*.99)]||0,max:a[a.length-1]||0,over100ms:a.filter(t=>t>100).length};})()");
    console.log('BATTLE FINAL',kind,JSON.stringify({count,space,housing:space*count,final,fullFrames}));
    fs.writeFileSync(dir+'/battle-'+kind+'-result.json',JSON.stringify({count,space,housing:space*count,initial:first,combat:changed,final,fullFrames},null,2));
    assert(final.over,'Battle did not finish in allowed wall clock');assert(final.damage>0,'No damage');
    await evaluate('goHome()');await pause(2000);
   }
  }
  if((process.argv[2]==='android'&&!process.argv.includes('--workshop-only')&&!process.argv.includes('--battle-only'))||process.argv.includes('--combat')||process.argv.includes('--war-only')){
   await evaluate("(()=>{const el=document.querySelector('#ndlab');if(el)el.querySelector('.exit').click();QA.dismissNotice();})()");
   const war=await evaluate('QA.war()');assert.equal(war.deployed,60);assert.equal(war.allies,20);await screenshot('war-deploy');
   const combat=await poll(async()=>{const s=await evaluate('QA.status()');console.log('WAR',JSON.stringify(s));return s.damage>0?s:null;},90000);
   await screenshot('war-combat');
   const result=await poll(()=>evaluate('QA.warResult()'),Math.ceil(Math.max(420,war.stats.time)*1400)+90000);await screenshot('war-result');
   fs.writeFileSync(dir+'/war-result.json',JSON.stringify({war,combat,...result},null,2));
   assert(result.result.points>0,'No verified war points');assert.equal(result.normalSaveUnchanged,true,'Normal save changed in war');

  }
 }catch(e){try{await screenshot('failure');}catch{}throw e;}finally{await cleanup?.();}
}
run().catch(e=>{console.error(e);process.exitCode=1;}); 
