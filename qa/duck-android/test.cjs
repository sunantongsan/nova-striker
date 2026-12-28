'use strict';
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const scene=fs.readFileSync('qa/duck-android/scene.js','utf8');
const dir=process.env.SHOTS||'/tmp/duck-shots';fs.mkdirSync(dir,{recursive:true});
let evaluate,screenshot,cleanup;
async function poll(fn,timeout=60000){let v,err;const deadline=Date.now()+timeout;while(Date.now()<deadline){try{v=await fn();if(v)return v;}catch(e){err=e;}await pause(1000);}throw Error('Poll timed out '+JSON.stringify(v)+' '+err);}
async function returnHome(){
 await evaluate("(()=>{const b=document.querySelector('.battle-return.btn.green');if(b)b.click();else goHome();})()");
 await poll(async()=>evaluate("(()=>{const el=document.querySelector('.chest-stage');if(el){const keep=el.querySelector('.chest-foot button');if(el.classList.contains('done')&&keep)keep.click();else{const b=el.querySelector('.chest:not(:disabled)');if(b)b.click();}return false;}return screen==='home';})()"),45000);
 await pause(1000);
}
async function customTest(){
 const initial=await evaluate("(()=>{const cs=D.buildings.filter(b=>b.k==='camp');for(const b of cs)b.lv=15;for(let i=cs.length;i<4;i++)D.buildings.push({id:D.next++,k:'camp',x:10+i*4,y:29,lv:15});D.army={};D.queue=[];D.res.honey=100000000;return armySpace();})()");
 assert.equal(initial,360);
 const designs=[['maker',60,'Land wheels'],['maker2',66,'Air propeller'],['maker3',64,'Water oars']];
 for(const [key,part,name] of designs){
  assert.equal(await evaluate('QA.open("studio")'),true);
  assert.equal(await evaluate("(()=>{const el=document.querySelector('#ndlab');const b=[...el.querySelectorAll('.tabs button')].find(b=>['Move','เคลื่อนที่'].includes(b.textContent.trim()));if(!b)return false;b.click();return true;})()"),true);
  await poll(async()=>evaluate("!!document.querySelector('#ndlab .parts [data-part=\""+part+"\"]')"));
  const choice=await evaluate(`(()=>{const root=document.querySelector('#ndlab');for(const el of [...root.querySelectorAll('.parts [data-part].on')]){const id=el.dataset.part;const now=root.querySelector('.parts [data-part="'+id+'"]');if(now&&now.classList.contains('on'))now.click();}const b=root.querySelector('.parts [data-part="${part}"]');if(!b||b.classList.contains('locked'))return false;b.click();const name=root.querySelector('.bar input');if(name){name.value=${JSON.stringify(name)};name.dispatchEvent(new Event('input'));}return !!root.querySelector('.parts [data-part="${part}"].on');})()`);
  assert.equal(choice,true,'Movement part must be equipped via workshop');
  await screenshot('custom-'+key+'-workshop');
  assert.equal(await evaluate("(()=>{const b=document.querySelector('#ndlab [data-action=commit]');if(!b)return false;b.click();return true;})()"),true);
  await poll(async()=>evaluate("(()=>{const b=document.querySelector('.pop-spend .pop-btns .green');if(!b)return false;b.click();return true;})()"),15000);
  const craft=await poll(async()=>evaluate('(()=>{const job=designJob('+JSON.stringify(key)+');return job?{parts:job.craft.p,until:job.craft.until,start:job.craft.start}:null;})()'),15000);
  assert.deepEqual(craft.parts.slice(5).filter(Boolean),[part]);assert(craft.until>craft.start);
  // Test-only advance of the real research completion function. Never touch a live save.
  const result=await evaluate(`(()=>{finishCrafts(${craft.until});const p=designOf(${JSON.stringify(key)});if(!writeSave())return null;const saved=JSON.parse(localStorage.getItem(SAVE_KEY));const persisted=${JSON.stringify(key)}==='maker'?saved.maker:saved.makers[${JSON.stringify(key)}];return {parts:p,persisted,name:designName(${JSON.stringify(key)})};})()`);
  assert.deepEqual(result.parts,craft.parts);assert.deepEqual(result.persisted,craft.parts);assert.equal(result.name,name);
  console.log('CUSTOM DESIGN',key,JSON.stringify(result));
  await evaluate("(()=>{const el=document.querySelector('#ndlab');if(el)el.querySelector('.exit').click();if(typeof popClose==='function')popClose();})()");
 }
 const first=await evaluate(`(()=>{
  for(const [k] of ${JSON.stringify(designs)})if(!train(k,15))throw Error('Training failed '+k);
  if(armyUsed(true)!==360||armySpace()!==360)throw Error('Incorrect army housing');
  const housing=Object.fromEntries(${JSON.stringify(designs)}.map(([k])=>[k,D.army[k]*U[k].space]));
  enterRaid(15);const h=R.headquarters,units={},summaries={};
  for(const [k,part] of ${JSON.stringify(designs)}){
   R.pick=k;const wet=part===64,pts=[];
   for(let y=.5;y<MAP;y++)for(let x=.5;x<MAP;x++)if(onWater(x,y)===wet&&canDeploy(x,y))pts.push([x,y]);
   pts.sort((a,b)=>Math.hypot(a[0]-h.x,a[1]-h.y)-Math.hypot(b[0]-h.x,b[1]-h.y));
   if(!pts.length)throw Error('No '+(wet?'water':'land')+' deployment for '+k);
   units[k]=[];summaries[k]={deployed:0,flying:0,water:0,land:0,waterDistance:0,distance:0,attackers:0};
   for(let i=0;i<15;i++){const p=pts[i%Math.min(12,pts.length)];R.pick=k;const n=R.troops.length;if(!deploy(...p))throw Error('Deployment failed '+k);const t=R.troops[n];if(!t||t.kind!==k)throw Error('Wrong troop kind');units[k].push(t);}
  }
  window.qaBattle=R;window.qaCustom={units,summaries};
  const r=R;let last=0;window.qaFullFrames=[];let frameTime=performance.now();
  function observe(now){
   window.qaFullFrames.push(now-frameTime);frameTime=now;
   if(now-last>=100||r.over){last=now;for(const [k,arr] of Object.entries(units)){const q=summaries[k];q.deployed=arr.length;q.flying=Math.max(q.flying,arr.filter(t=>!t.dead&&flies(t)&&airAlt(t)>0).length);q.water=Math.max(q.water,arr.filter(t=>!t.dead&&onWater(t.x,t.y)).length);q.land=Math.max(q.land,arr.filter(t=>!t.dead&&!onWater(t.x,t.y)&&!flies(t)).length);q.attackers=Math.max(q.attackers,arr.filter(t=>t.atk>0).length);for(const t of arr){if(t.start){const d=Math.hypot(t.x-t.start.x,t.y-t.start.y);q.distance=Math.max(q.distance,d);if(t.swim&&onWater(t.x,t.y))q.waterDistance=Math.max(q.waterDistance,d);}}}}
   if(!r.over)requestAnimationFrame(observe);
  }
  requestAnimationFrame(observe);
  return {housing,stats:QA.status(),map:FIELD_INDEX,designs:Object.fromEntries(Object.entries(R.makers).map(([k,m])=>[k,m.p]))};
 })()`);
 assert.equal(first.stats.deployed,45);assert.deepEqual(first.housing,{maker:120,maker2:120,maker3:120});console.log('CUSTOM DEPLOY',JSON.stringify(first));
 await screenshot('custom-battle-deploy');
 const check=()=>evaluate("({stats:QA.status(),movement:qaCustom.summaries})");
 let s=await poll(async()=>{const x=await check();return x.stats.damage>0?x:null;},90000);
 await screenshot('custom-battle-combat');
 const deadline=Date.now()+Math.ceil(first.stats.time*1400)+90000;
 let lastTime=s.stats.time,progress=Date.now();
 while(!s.stats.over&&Date.now()<deadline){await pause(5000);s=await check();console.log('CUSTOM BATTLE',JSON.stringify(s));if(s.stats.time<lastTime-.1){lastTime=s.stats.time;progress=Date.now();}assert(s.stats.over||Date.now()-progress<35000,'Custom battle timer stalled');}
 await screenshot('custom-battle-result');
 const frames=await evaluate("(()=>{const a=qaFullFrames.slice().sort((a,b)=>a-b);return {samples:a.length,p95:a[Math.floor(a.length*.95)],p99:a[Math.floor(a.length*.99)],max:a[a.length-1],over100ms:a.filter(t=>t>100).length};})()");
 console.log('CUSTOM FINAL',JSON.stringify({first,...s,frames}));fs.writeFileSync(dir+'/custom-result.json',JSON.stringify({first,...s,frames},null,2));
 assert(s.stats.over&&s.stats.damage>0,'Custom battle did not finish with damage');
 for(const [k] of designs){assert.equal(s.movement[k].deployed,15);assert(s.movement[k].attackers>0,k+' did not attack');assert(s.movement[k].distance>.5,k+' did not move');}
 assert.equal(s.movement.maker.flying,0);assert.equal(s.movement.maker.water,0);assert(s.movement.maker2.flying>0,'Air duck never flew');assert(s.movement.maker3.water>0&&s.movement.maker3.waterDistance>.5,'Water duck never moved through water');
 await returnHome();
}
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
  if(process.argv.includes('--custom-only'))await customTest();
  if((process.argv[2]==='android'&&!process.argv.includes('--custom-only')&&!process.argv.includes('--workshop-only')&&!process.argv.includes('--war-only'))||process.argv.includes('--combat')||process.argv.includes('--battle-only')){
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
    await returnHome();
   }
  }
  if((process.argv[2]==='android'&&!process.argv.includes('--custom-only')&&!process.argv.includes('--workshop-only')&&!process.argv.includes('--battle-only'))||process.argv.includes('--combat')||process.argv.includes('--war-only')){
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
