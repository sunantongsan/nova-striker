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
  socket.onmessage=e=>{const m=JSON.parse(e.data);const cb=pending.get(m.id);if(cb){pending.delete(m.id);cb(m);}};
  evaluate=async expression=>{const n=++id;const p=new Promise(r=>pending.set(n,r));socket.send(JSON.stringify({id:n,method:'Runtime.evaluate',params:{expression,awaitPromise:true,returnByValue:true}}));const m=await p;if(m.error||m.result?.exceptionDetails)throw Error(JSON.stringify(m.error||m.result.exceptionDetails));return m.result.result.value;};
  screenshot=async n=>fs.writeFileSync(dir+'/'+n+'.png',cp.execFileSync('adb',['exec-out','screencap','-p'],{maxBuffer:20e6}));
  cleanup=()=>socket.close();
 }else{
  const {chromium}=require('playwright');
  const b=await chromium.launch({headless:true,args:['--no-sandbox']});
  const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1,hasTouch:true});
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
   const stats=await poll(async()=>{const s=await evaluate('QA.icons()');console.log('ART',k,s.cards,s.painted,s.atlases);return s.cards>0&&s.painted===s.cards&&Object.values(s.atlases).every(Boolean)?s:null;},45000);
   await pause(1000);await screenshot('workshop-'+k); console.log('WORKSHOP',k,JSON.stringify(stats));
  }
  if(process.argv[2]==='android'){
   const first=await evaluate('QA.fight("fork",360)');assert.equal(first.deployed,360);
   await screenshot('battle-deploy');
   const changed=await poll(async()=>{const s=await evaluate('QA.status()'); console.log('BATTLE',JSON.stringify(s));return s.damage>0&&(s.living<360||s.shots>0||s.destroyed>0)?s:null;},90000);
   await screenshot('battle-combat');
   let final=changed;const deadline=Date.now()+220000;
   while(!final.over&&Date.now()<deadline){await pause(5000);final=await evaluate('QA.status()');console.log('BATTLE',JSON.stringify(final));}
   await screenshot('battle-result');
   fs.writeFileSync(dir+'/battle-result.json',JSON.stringify({initial:first,combat:changed,final},null,2));
   assert(final.over,'Battle did not finish in allowed wall clock');assert(final.damage>0,'No damage');
  }
 }catch(e){try{await screenshot('failure');}catch{}throw e;}finally{await cleanup?.();}
}
run().catch(e=>{console.error(e);process.exitCode=1;}); 
