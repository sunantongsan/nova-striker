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

const GUNS=[4,1,2,3,5,8,20,23,21,22,25,24,28,26,27,29,43,40,47,41,44,45,42,46,48];
const MOVES=[60,61,62,63,64,65,66,67,68,69];
const SUITS=[10,11,12,30,31,32,50,51,52],HATS=[13,14,15,33,34,35,53,54,55],PACKS=[16,17,18,36,37,38,56,57,58];
const EQUIPMENT=GUNS.map((gun,n)=>[SUITS[n%9],HATS[(n+3)%9],PACKS[(n+6)%9],gun,n%8,MOVES[n%10],0]);
const WET=p=>[62,63,64,68,69].includes(p),AIR=p=>[65,66,67].includes(p);
const TABS={gun:['Gun','อาวุธ'],suit:['Suit','ชุด'],hat:['Hat','หมวก'],pack:['Pack','เป้'],move:['Move','เคลื่อนที่'],dye:['Dye','สีตัว']};
async function selectTab(tab){
 const labels=JSON.stringify(TABS[tab]);
 await poll(async()=>evaluate(`(()=>{const el=document.querySelector('#ndlab');if(!el)return false;const b=[...el.querySelectorAll('.tabs button')].find(b=>${labels}.includes(b.textContent.trim()));if(!b)return false;b.click();return true;})()`),45000);
}
async function partSelect(tab,id){
 await selectTab(tab);
 const selector=JSON.stringify('#ndlab .parts [data-part="'+id+'"]');
 await poll(async()=>evaluate('!!document.querySelector('+selector+')'),15000);
 assert(await evaluate(`(()=>{const root=document.querySelector('#ndlab');const b=document.querySelector(${selector});if(!b||b.classList.contains('locked'))return false;if(${JSON.stringify(tab)}==='move'){for(const el of [...root.querySelectorAll('.parts [data-part].on')]){const old=root.querySelector('.parts [data-part="'+el.dataset.part+'"]');if(old&&old.classList.contains('on'))old.click();}}const p=document.querySelector(${selector});if(!p)return false;p.click();return !!document.querySelector(${selector}+'.on');})()`),'Cannot equip '+tab+' '+id);
}
async function prepareCustom(){
 const initial=await evaluate("(()=>{const cs=D.buildings.filter(b=>b.k==='camp');for(const b of cs)b.lv=15;for(let i=cs.length;i<4;i++)D.buildings.push({id:D.next++,k:'camp',x:10+i*4,y:29,lv:15});D.army={};D.queue=[];D.res.honey=100000000;return armySpace();})()");
 assert.equal(initial,360);
}
async function buildCustom(key,parts,name,tag){
 await evaluate("QA.dismissNotice()");
 assert.equal(await evaluate('QA.open("studio")'),true);
 await poll(async()=>evaluate("(()=>{QA.dismissNotice();return !!document.querySelector('#ndlab .parts [data-part]');})()"),45000);
 for(const [tab,id] of [['suit',parts[0]],['hat',parts[1]],['pack',parts[2]],['gun',parts[3]],['move',parts[5]]])await partSelect(tab,id);
 await selectTab('dye');
 await poll(async()=>evaluate("document.querySelectorAll('#ndlab .parts.dyes button').length===8"),15000);
 assert(await evaluate(`(()=>{const root=document.querySelector('#ndlab'),b=root.querySelectorAll('.parts.dyes button')[${parts[4]}];if(!b)return false;b.click();const n=root.querySelector('.bar input');if(!n)return false;n.value=${JSON.stringify(name)};n.dispatchEvent(new Event('input'));return true;})()`));
 await poll(async()=>evaluate('FusionLab.stats().atlas&&FusionLab.stats().preview>0'),30000);
 await pause(400);await evaluate('QA.dismissNotice()');await screenshot(tag+'-workshop');
 assert(await evaluate("(()=>{const b=document.querySelector('#ndlab [data-action=commit]');if(!b)return false;b.click();return true;})()"));
 await poll(async()=>evaluate("(()=>{const b=document.querySelector('.pop-spend .pop-btns .green');if(!b)return false;b.click();return true;})()"),20000);
 const craft=await poll(async()=>evaluate('(()=>{const job=designJob('+JSON.stringify(key)+');return job?{parts:job.craft.p,until:job.craft.until,start:job.craft.start}:null;})()'),20000);
 assert.deepEqual(craft.parts,parts);assert(craft.until>craft.start);
 const result=await evaluate(`(()=>{finishCrafts(${craft.until});const p=designOf(${JSON.stringify(key)});if(!writeSave())return null;const saved=JSON.parse(localStorage.getItem(SAVE_KEY));const persisted=${JSON.stringify(key)}==='maker'?saved.maker:saved.makers[${JSON.stringify(key)}];return {parts:p,persisted,name:designName(${JSON.stringify(key)})};})()`);
 assert.deepEqual(result.parts,parts);assert.deepEqual(result.persisted,parts);assert.equal(result.name,name);console.log('CUSTOM DESIGN',tag,JSON.stringify(result));
 await evaluate("(()=>{const el=document.querySelector('#ndlab');if(el)el.querySelector('.exit').click();if(typeof popClose==='function')popClose();})()");
}
async function runCustomArmy(designs,tag,trial=false){
 const first=await evaluate(`(()=>{
  D.army={};D.queue=[];for(const d of ${JSON.stringify(designs)})if(!train(d.key,d.count))throw Error('Training failed '+d.key);
  if(armyUsed(true)!==360||armySpace()!==360)throw Error('Incorrect army housing');
  const housing=Object.fromEntries(${JSON.stringify(designs)}.map(d=>[d.key,D.army[d.key]*U[d.key].space]));
  enterRaid(15);const h=R.headquarters,units={},summaries={};
  for(const d of ${JSON.stringify(designs)}){
   const k=d.key,wet=d.wet;R.pick=k;const pts=[];
   for(let y=.5;y<MAP;y++)for(let x=.5;x<MAP;x++)if(onWater(x,y)===wet&&canDeploy(x,y))pts.push([x,y]);
   pts.sort((a,b)=>Math.hypot(a[0]-h.x,a[1]-h.y)-Math.hypot(b[0]-h.x,b[1]-h.y));
   if(!pts.length)throw Error('No '+(wet?'water':'land')+' deployment for '+k);
   units[k]=[];summaries[k]={deployed:0,flying:0,water:0,land:0,waterDistance:0,distance:0,attackers:0,jump:0,dive:0,ferry:0};
   for(let i=0;i<d.count;i++){const p=pts[i%Math.min(12,pts.length)];R.pick=k;const n=R.troops.length;if(!deploy(...p))throw Error('Deployment failed '+k);const t=R.troops[n];if(!t||t.kind!==k)throw Error('Wrong troop kind');units[k].push(t);}
  }
  const mounts=${trial}?FusionLab.attachTrial():[];
  // Center the real camera on the deployed army; otherwise the battle may run off-screen and miss all rendered poses.
  const dks=Object.values(units).flat(), focus=dks.reduce((p,t)=>({x:p.x+t.x/dks.length,y:p.y+t.y/dks.length}),{x:0,y:0});
  centerCamera(36,focus);dirty=true;
  window.qaBattle=R;window.qaCustom={units,summaries};
  const r=R;let last=0;window.qaFullFrames=[];let frameTime=performance.now();
  function observe(now){
   window.qaFullFrames.push(now-frameTime);frameTime=now;
   if(now-last>=100||r.over){last=now;for(const [k,arr] of Object.entries(units)){const q=summaries[k];q.deployed=arr.length;q.flying=Math.max(q.flying,arr.filter(t=>!t.dead&&flies(t)&&airAlt(t)>0).length);q.water=Math.max(q.water,arr.filter(t=>!t.dead&&onWater(t.x,t.y)).length);q.land=Math.max(q.land,arr.filter(t=>!t.dead&&!onWater(t.x,t.y)&&!flies(t)).length);q.attackers=Math.max(q.attackers,arr.filter(t=>t.atk>0).length);q.jump=Math.max(q.jump,arr.filter(t=>t.jump).length);q.dive=Math.max(q.dive,arr.filter(t=>t.dive&&t.under).length);q.ferry=Math.max(q.ferry,...arr.map(t=>t.ferry?t.ferry.length:0));q.swimmers=Math.max(q.swimmers||0,arr.filter(t=>!!t.swim).length);for(const t of arr){if(t.start){const d=Math.hypot(t.x-t.start.x,t.y-t.start.y);q.distance=Math.max(q.distance,d);if(t.swim&&onWater(t.x,t.y))q.waterDistance=Math.max(q.waterDistance,d);}}}}
   if(!r.over)requestAnimationFrame(observe);
  }
  requestAnimationFrame(observe);
  return {housing,mounts,stats:QA.status(),map:FIELD_INDEX,designs:Object.fromEntries(Object.entries(R.makers).map(([k,m])=>[k,m.p]))};
 })()`);
 assert.equal(first.stats.deployed,45);assert.equal(Object.values(first.housing).reduce((a,b)=>a+b,0),360);console.log('CUSTOM DEPLOY',tag,JSON.stringify(first));
 await poll(async()=>evaluate('FusionLab.stats().poses>0'),30000);
 await screenshot(tag+'-deploy');
 const check=()=>evaluate("({stats:QA.status(),movement:qaCustom.summaries,art:FusionLab.stats(),mountShots:R.fusionShots||{}})");
 let s=await poll(async()=>{const x=await check();return x.stats.damage>0||x.stats.over?x:null;},90000);
 await screenshot(tag+'-combat');
 const deadline=Date.now()+Math.ceil(first.stats.time*1400)+90000;
 let lastTime=s.stats.time,progress=Date.now();
 while(!s.stats.over&&Date.now()<deadline){await pause(5000);s=await check();console.log('CUSTOM BATTLE',tag,JSON.stringify(s));if(s.stats.time<lastTime-.1){lastTime=s.stats.time;progress=Date.now();}assert(s.stats.over||Date.now()-progress<35000,'Custom battle timer stalled');}
 await screenshot(tag+'-result');
 const frames=await evaluate("(()=>{const a=qaFullFrames.slice().sort((a,b)=>a-b);return {samples:a.length,p50:a[Math.floor(a.length*.5)],p95:a[Math.floor(a.length*.95)],p99:a[Math.floor(a.length*.99)],max:a[a.length-1],over100ms:a.filter(t=>t>100).length};})()");
 console.log('CUSTOM FINAL',tag,JSON.stringify({first,...s,frames}));fs.writeFileSync(dir+'/'+tag+'-result.json',JSON.stringify({first,...s,frames},null,2));
 assert(s.stats.over&&s.stats.damage>0,'Custom battle did not finish with damage');
 for(const d of designs){const q=s.movement[d.key];assert.equal(q.deployed,d.count);assert(q.attackers>0,d.key+' did not attack');assert(q.distance>.5,d.key+' did not move');if(d.air)assert(q.flying>0,d.key+' never flew');else assert.equal(q.flying,0);if(d.wet)assert(q.water>0&&q.waterDistance>.5,d.key+' never moved through water');else if(!d.air){assert.equal(q.swimmers,0);assert.equal(q.waterDistance,0);if(q.water)console.log('LAND WET CELL OCCUPANCY (not swimming)',d.key,q.water);}}
 assert(s.art.cacheBytes<=24*1024*1024&&s.art.poses>0,'Fused poses not rendered or cache exceeded');
 if(trial){const equipped=first.mounts.flatMap(x=>x.guns);assert.equal(new Set(equipped).size,26);console.log('FUSION MOUNT COVERAGE',JSON.stringify({equipped,shotIds:Object.keys(s.mountShots),shots:s.mountShots}));assert(Object.keys(s.mountShots).length>0,'Mount attacks not observed');}
 await returnHome();
}
async function customTest(trial=false){
 await prepareCustom();
 const parts=[['maker',60,'Land wheels'],['maker2',66,'Air propeller'],['maker3',64,'Water oars']];
 const distinct=[[10,13,16,4,0,60,0],[31,35,36,2,4,66,0],[50,53,57,47,3,64,0]];
 for(const [i,[key,part,name]] of parts.entries())await buildCustom(key,trial?distinct[i]:[10,13,16,4,0,part,0],name,'custom-'+key);
 if(trial)await mountUI();
 await runCustomArmy(parts.map(([key,part])=>({key,count:15,wet:WET(part),air:AIR(part)})),trial?'fusion-mounted-mixed':'custom-mixed',trial);
}
async function mountUI(){
 const original=await evaluate("(()=>{const old=document.querySelector('#ndlab');if(old)old.querySelector('.exit').click();QA.dismissNotice();let b=D.buildings.find(b=>b.k==='slingshot'&&!b.kit);if(!b){let spot;const c=center(D.buildings.find(b=>b.k==='hq'));const pts=[];for(let y=1;y<MAP-3;y++)for(let x=1;x<MAP-3;x++)if(footprintFree('slingshot',x,y))pts.push({x,y});pts.sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y));spot=pts[0];if(!spot)throw Error('No isolated mount fixture spot');b={id:D.next++,k:'slingshot',x:spot.x,y:spot.y,lv:14};D.buildings.push(b);}b.lv=14;delete b.up;D.res.honey=100000000;window.qaMount=b;selectBuilding(b);return {id:b.id,k:b.k,x:b.x,y:b.y,lv:b.lv};})()");
 assert(await evaluate("(()=>{const b=document.querySelector('[data-fusion-open]');if(!b)return false;b.click();return true;})()"));
 for(const [i,id] of [4,43,3,47].entries()){
   assert(await evaluate(`(()=>{const b=document.querySelector('[data-fusion-part="${id}"]');if(!b||b.disabled)return false;b.click();return true;})()`));
   const q=await evaluate('FusionLab.quote(qaMount,'+id+')');assert(q&&q.ms>0&&q.price>0);
   await pause(800);if(i===3)await screenshot('fusion-defense-preview');
   assert(await evaluate("(()=>{const b=document.querySelector('[data-fusion-install]');if(!b||b.disabled)return false;b.click();return true;})()"));
   const job=await evaluate('qaMount.fusionMounts.pending');assert.equal(job.id,id);
   const snapshot=await evaluate(`(()=>{if(!FusionLab.complete(${job.until}))return false;const b=JSON.parse(localStorage.getItem(SAVE_KEY)).buildings.find(b=>b.id===qaMount.id);return {id:b.id,k:b.k,x:b.x,y:b.y,lv:b.lv,guns:b.fusionMounts.guns,kit:b.kit||null};})()`);
   assert.deepEqual({id:snapshot.id,k:snapshot.k,x:snapshot.x,y:snapshot.y,lv:snapshot.lv},original);assert.equal(snapshot.kit,null);assert.equal(snapshot.guns.length,i+1);
   await evaluate('closeSheet();FusionLab.mountSheet(qaMount)');
 }
 assert.equal(await evaluate('FusionLab.quote(qaMount,5)'),null);
 await pause(1000);await screenshot('fusion-defense-installed');
 await evaluate("closeSheet();selectBuilding(null);centerCamera(85,center(qaMount));dirty=true;");
 await pause(1000);await screenshot('fusion-defense-home');
 console.log('FUSION MOUNT SAVE',JSON.stringify(await evaluate('({id:qaMount.id,k:qaMount.k,mounts:qaMount.fusionMounts})')));
}
async function equipmentTest(batch){
 const live=await evaluate("({guns:DUCK_GUNS.slice(),moves:HOUSE_MOVES.slice(),gear:Object.keys(KIT_GEAR).map(Number).filter(i=>i<60),colors:DUCK_COLORS})");
 assert.deepEqual([...new Set(EQUIPMENT.map(p=>p[3]))].sort((a,b)=>a-b),live.guns.slice().sort((a,b)=>a-b));
 assert.deepEqual([...new Set(EQUIPMENT.map(p=>p[5]))].sort((a,b)=>a-b),live.moves.slice().sort((a,b)=>a-b));
 assert.deepEqual([...new Set(EQUIPMENT.flatMap(p=>p.slice(0,3)))].sort((a,b)=>a-b),live.gear.slice().sort((a,b)=>a-b));
 assert.equal(new Set(EQUIPMENT.map(p=>p[4])).size,live.colors);
 await prepareCustom();
 for(let i=batch*5;i<Math.min((batch+1)*5,EQUIPMENT.length);i++){
  const parts=EQUIPMENT[i],tag='equipment-'+String(i).padStart(2,'0')+'-gun'+parts[3]+'-move'+parts[5];
  await evaluate("D.res.honey=100000000");
  await buildCustom('maker',parts,'QA equipment '+i,tag);
  await runCustomArmy([{key:'maker',count:45,wet:WET(parts[5]),air:AIR(parts[5])}],tag);
  assert(await evaluate("dropDesign('maker')"),'Could not clear isolated blueprint');
 }
}


async function stress36(mode){
 const scenario=mode.slice('--stress36-'.length),mixed=scenario.startsWith('mixed');
 await prepareCustom();
 const designs=mixed?[{key:'maker',count:15,wet:false},{key:'maker2',count:15,wet:false},{key:'maker3',count:15,wet:true}]:[{key:scenario,count:scenario==='fork'?360:36,wet:false}];
 if(mixed){
  const parts=[[10,13,16,4,0,60,0],[31,35,36,2,4,66,0],[50,53,57,47,3,64,0]];
  for(const [i,d] of designs.entries())await buildCustom(d.key,parts[i],['Land wheels','Air propeller','Water oars'][i],'stress36-'+d.key);
 }
 await evaluate(fs.readFileSync('qa/duck-android/stress-36.js','utf8'));
 const start=await evaluate('QA36.open('+JSON.stringify(scenario)+','+JSON.stringify(designs)+','+(scenario!=='mixed-raid')+','+JSON.stringify(mapMode)+')');
 assert.equal(start.bunkers,6);assert.equal(start.tacticalPack.length,6);assert.equal(start.ordinary,27);assert.equal(start.custom,9);assert.equal(start.mountSlots,108);assert.equal(start.customSlots,36);
 assert.equal(Object.values(start.housing).reduce((a,b)=>a+b,0),360);
 console.log('STRESS36 FIXTURE',JSON.stringify(start));
 await poll(()=>evaluate('QA36.loadArmor()'),90000);
 await pause(750);await screenshot('stress36-'+scenario+'-base');
 const deployed=await evaluate('QA36.deployAll()');assert.equal(deployed.stats.deployed,designs.reduce((a,d)=>a+d.count,0));
 console.log('STRESS36 DEPLOY',JSON.stringify(deployed));await screenshot('stress36-'+scenario+'-deploy');
 const deadline=Date.now()+Math.ceil(deployed.stats.time*1400)+90000;
 let s=deployed,last=Date.now(),time=deployed.stats.time,shot=false,zoomed=false;
 while(!s.stats.over&&Date.now()<deadline){
  await pause(2000);s=await evaluate('QA36.stats()');
  console.log('STRESS36 PROGRESS',JSON.stringify({stats:s.stats,peak:s.peak,rendered:s.rendered,fire:{towers:s.fire.allTowers,original:s.fire.original,custom:s.fire.custom,mountTowers:s.fire.mountTowers,mountSockets:s.fire.mountSockets,customSockets:s.fire.customSockets},frames:s.frames,heavyFrames:s.heavyFrames,art:s.art}));
  if(!shot&&(s.peak.shots>0||s.fire.allTowers>0)){shot=true;await screenshot('stress36-'+scenario+'-combat');}
  if(!zoomed&&s.frames.samples>=100&&s.peak.activeTowers>0&&!s.stats.over){zoomed=true;await evaluate('QA36.focus()');await pause(500);await screenshot('stress36-'+scenario+'-zoom');}
  if(s.stats.time<time-.1){time=s.stats.time;last=Date.now();}
  assert(s.stats.over||Date.now()-last<35000,'Battle timer stalled');
 }
 s=await evaluate('QA36.stats()');
 await screenshot('stress36-'+scenario+'-result');
 fs.writeFileSync(dir+'/stress36-'+scenario+'-result.json',JSON.stringify(s,null,2));console.log('STRESS36 FINAL',JSON.stringify(s));
 assert(s.stats.over,'Battle did not finish');if(mode.startsWith('--stressmap-')){assert.equal(s.mapMode,mapMode);if(mapMode==='cached'){assert(s.mapCache.terrainHit>0&&s.mapCache.overlayHit>0,'Map cache was not reused');assert(s.mapCache.bytes<=32*1024*1024,'Map cache memory budget exceeded');}if(mapMode==='focus-sprites'){assert(s.towerCache.hits>0&&s.towerCache.bakes>0,'Tower sprite cache not used');assert(s.towerCache.bytes<=24*1024*1024,'Tower sprite cache exceeds budget');}}assert.equal(s.rendered,36,'Not all 36 defenses entered actual renderer');
 assert.equal(s.guards.housing,30,'Guard roster capacity changed');if(scenario!=='mixed-raid'){assert(s.guards.activated&&s.guards.observed>0,'Clan nest defenders never activated');}
 assert(s.fire.allTowers>0&&s.fire.mountTowers>0&&s.fire.custom>0,'Insufficient genuine defensive attacks');
 assert(s.frames.samples>0&&s.peak.shots>0,'No real combat frame data');
 if(mixed)assert(s.art.poses>0,'No fused troop poses rendered');
 assert(s.art.cacheBytes<=24*1024*1024,'Art pose cache exceeded 24 MiB');
 // Losing the fight is valid. FPS/stutter is reported, not hidden by a pass/fail cutoff.
 await returnHome();
}


async function stress480(mode){
 const bodyStress=mode.startsWith('--stressbodies-'),bodyCandidate=mode.startsWith('--stressbodies-cache-')||mode.startsWith('--stressbodies-webgl-'),match=mode.match(/^--(?:stresstactics|stressbodies(?:-cache(?:-cap80)?|-webgl(?:-clear(?:-cap80(?:-(?:normal|heavy))?)?|-cap80(?:-(?:normal|heavy))?)?)?)-(mixed|land|air|water)$/),marchMatch=mode.match(/^--stressmarch-(64|90)-(mixed|land|air|water)$/),marchMode=!!(marchMatch||match),march=match?{map:match[1]==='water'||match[1]==='mixed'&&!bodyStress?9:4,bodyStress,noNaval:bodyStress&&match[1]!=='water',revealAll:mode.startsWith('--stressbodies-webgl-clear-'),support80:mode.includes('-cap80-'),wave:mode.match(/-cap80-(normal|heavy)-mixed$/)?.[1]||null}:marchMode?{map:marchMatch[1]==='90'?4:3}:null;const gpuMode=mode.startsWith('--stressgl-')||mode.startsWith('--stressbodies-webgl-');const mapMode=gpuMode?'webgl':bodyCandidate?'focus-sprites':marchMode?'focus':mode==='--stressmap-cache'?'cached':mode==='--stressmap-focus'?'focus':mode==='--stressmap-focus-sprites'?'focus-sprites':'baseline',scenario=match?match[1]:marchMode?marchMatch[2]:gpuMode?mode.slice('--stressgl-'.length):mode.startsWith('--stressmap-')?'mixed':mode.slice('--stress480-'.length),mixed=scenario.startsWith('mixed');
 await prepareCustom();
 const specs=[{key:'maker',type:'land',wet:false,air:false,parts:[10,13,16,4,0,60,0],name:'Land wheels'},{key:'maker2',type:'air',wet:false,air:true,parts:[31,35,36,2,4,66,0],name:'Air propeller'},{key:'maker3',type:'water',wet:true,air:false,parts:[50,53,57,47,3,64,0],name:'Water oars'}];
 const designs=specs.filter(d=>(mixed||d.type===scenario)&&(!march?.noNaval||!d.wet)).map(d=>({...d,count:bodyStress?(march.support80?(mixed?180:360):mixed?(march.noNaval?240:160):480):(mixed?15:45)}));
 assert(designs.length);
 // The real workshop issues design slots in order. Build all prerequisite designs.
 for(const d of specs.filter(d=>!march?.noNaval||!d.wet))await buildCustom(d.key,d.parts,d.name,'stress480-'+d.key);
 if(gpuMode)await evaluate(fs.readFileSync('qa/duck-android/sprite-batch.js','utf8'));
 // Real lab transaction calls, persisted inventory and no accelerated timestamps.
 const lab=await evaluate(`(()=>{let lab=D.buildings.find(b=>b.k==='lab');if(!lab){const p=nearestBuildSpot('lab',hqCenter());if(!p)throw Error('No lab plot');lab={id:D.next++,k:'lab',lv:6,...p};D.buildings.push(lab);}lab.lv=6;
  D.res.honey=100000000;const before=JSON.stringify({bag:D.aidBag,ranks:D.aidRanks,buildings:D.buildings,coin:D.res.coin});
  if(!DuckTacticsLab.research('heal')||!DuckTacticsLab.brew('heal','armor','Golden aid')||!DuckTacticsLab.brew('smoke','speed','Mist rush')||!DuckTacticsLab.brew('attack','heal','Durian power')||!DuckTacticsLab.brew('freeze','armor','Frost armor'))throw Error('Real lab craft failed');
  if(DuckTacticsLab.brew('heal','','overflow'))throw Error('Capacity bypass');
  if(DuckTacticsLab.available().length)throw Error('Instant craft bypass');
  const same=before===JSON.stringify({bag:D.aidBag,ranks:D.aidRanks,buildings:D.buildings,coin:D.res.coin});
  const saved=JSON.parse(localStorage.getItem(SAVE_KEY));aidMenu(true);
  return {same,stored:saved.tacticalLab.stock.length,rank:saved.tacticalLab.ranks.heal};})()`);
 assert(lab.same,'Existing player inventory/layout altered by crafting');assert.equal(lab.stored,4);assert.equal(lab.rank,2);
 await screenshot('tactics-lab-crafting');await evaluate('closeSheet()');
 await poll(()=>evaluate('DuckTacticsLab.available().length===4'),100000);
 await evaluate(fs.readFileSync('qa/duck-android/stress-480.js','utf8'));
 const start=await evaluate('QA480.open('+JSON.stringify(scenario)+','+JSON.stringify(designs)+','+(!marchMode&&scenario!=='mixed-raid')+','+JSON.stringify(mapMode)+','+JSON.stringify(march)+')');
 assert.equal(start.bunkers,6);assert.equal(start.tacticalPack.length,6);assert.equal(start.ordinary,33);assert.equal(start.custom,3);assert.equal(start.mountSlots,62);assert.equal(start.customSlots,12);assert(start.defenses.filter(b=>b.k==='mortar').every(b=>b.guns.length===0));
 if(bodyStress){const reduced=march.support80;assert.equal(start.attackBodies,reduced?440:480);assert.equal(start.guardBodies,reduced?80:120);assert.equal(start.mortarCount,2);assert.equal(start.allyHousing,reduced?80:0);assert(start.bodyStress);assert.equal(start.performanceCandidate,bodyCandidate);assert.deepEqual(start.guardComposition,{fork:reduced?40:60,sling:reduced?40:60});assert(start.attackHousing>=start.attackBodies,'Must report actual housing separately');if(march.noNaval){assert(designs.every(d=>!d.wet));assert.equal(designs.reduce((n,d)=>n+d.count,0),reduced?360:480);}}else{assert.equal(Object.values(start.housing).reduce((a,b)=>a+b,0),360);assert.equal(start.attackHousing,480);assert.equal(start.allyHousing,120);}assert.equal(start.guardHousing,march?.support80?80:120);
 console.log('STRESS480 FIXTURE',JSON.stringify(start));
 await poll(()=>evaluate('QA480.loadArmor()'),90000);
 await pause(750);await screenshot('stress480-'+scenario+'-base');
 if(gpuMode){const idle=await evaluate('QA480.idleProbe()');console.log('WEBGL IDLE PROBE',JSON.stringify(idle));assert.equal(idle.living,0,'Idle diagnostic must precede deployment');assert(idle.frames.samples===120&&idle.gpu,'Idle GPU diagnostic missing');}
 const deployed=await evaluate('QA480.deployAll()');if(bodyStress){assert.equal(deployed.stats.deployed,march.wave?(march.wave==='normal'?120:180):march.support80?440:480);assert.equal(deployed.peak.guardLiving,march.support80?80:120);assert.equal(deployed.allies.deployed,march.wave?0:march.support80?80:0);assert.equal(deployed.peak.living,deployed.stats.deployed);}else{assert.equal(deployed.stats.deployed,designs.reduce((a,d)=>a+d.count,0)+16);assert.equal(deployed.allies.deployed,16);assert.equal(deployed.allies.housing,120);}
 console.log('STRESS480 DEPLOY',JSON.stringify(deployed));if(!gpuMode)await screenshot('stress480-'+scenario+'-deploy');
 const deadline=Date.now()+Math.ceil(deployed.stats.time*1400)+90000;
 let s=deployed,last=Date.now(),time=deployed.stats.time,shot=false,zoomed=false;
 while(!s.stats.over&&Date.now()<deadline){
  await pause(2000);
  // Avoid sorting every accumulated frame array and reading the GPU framebuffer
  // during a timed fight. Final full report + base/result screenshots remain.
  s=await evaluate(gpuMode?'QA480.progress()':'QA480.stats()');
  console.log('STRESS480 PROGRESS',JSON.stringify(gpuMode?s:{stats:s.stats,peak:s.peak,rendered:s.rendered,fire:{towers:s.fire.allTowers,original:s.fire.original,custom:s.fire.custom,mountTowers:s.fire.mountTowers,mountSockets:s.fire.mountSockets,customSockets:s.fire.customSockets},frames:s.frames,heavyFrames:s.heavyFrames,art:s.art}));
  if(!gpuMode&&!shot&&(s.peak.shots>0||s.fire.allTowers>0)){shot=true;await screenshot('stress480-'+scenario+'-combat');}
  if(!marchMode&&!zoomed&&(gpuMode?s.samples:s.frames.samples)>=100&&s.peak.activeTowers>0&&!s.stats.over){zoomed=true;await evaluate('QA480.focus()');await pause(500);await screenshot('stress480-'+scenario+'-zoom');}
  if(s.stats.time<time-.1){time=s.stats.time;last=Date.now();}
  assert(s.stats.over||Date.now()-last<35000,'Battle timer stalled');
 }
 s=await evaluate('QA480.stats()');
 await screenshot('stress480-'+scenario+'-result');
 fs.writeFileSync(dir+'/stress480-'+scenario+'-result.json',JSON.stringify(s,null,2));console.log('STRESS480 FINAL',JSON.stringify(s));
 assert(s.stats.over,'Battle did not finish');if(mode.startsWith('--stressmap-')){assert.equal(s.mapMode,mapMode);if(mapMode==='cached'){assert(s.mapCache.terrainHit>0&&s.mapCache.overlayHit>0,'Map cache was not reused');assert(s.mapCache.bytes<=32*1024*1024,'Map cache memory budget exceeded');}if(mapMode==='focus-sprites'){assert(s.towerCache.hits>0&&s.towerCache.bakes>0,'Tower sprite cache not used');assert(s.towerCache.bytes<=24*1024*1024,'Tower sprite cache exceeds budget');}}if(marchMode){assert(s.march&&s.march.layout.points.length===9&&s.march.layout.points.every(p=>p.defenses.length===4),'Point layout invalid');assert(s.march.measure.visibleFrames>0&&s.rendered>0,'No viewport draw evidence');assert(s.march.contactFrames.samples>0,'No measured battle contact');}else assert.equal(s.rendered,36,'Not all 36 defenses entered actual renderer');
 assert.equal(s.guards.housing,march?.support80?80:120,'Guard roster capacity changed');if(bodyStress){assert.equal(s.guards.roster,march.support80?80:120);assert.equal(s.peak.guardLiving,march.support80?80:120);assert(s.guards.activated);assert.equal(s.allies.roster,march.support80?80:0);if(march.support80&&!march.wave){assert.equal(s.allies.deployed,80);assert(s.allies.used);}if(march.wave){assert(s.wave&&s.wave.kind===march.wave);assert.equal(s.wave.deployed+s.wave.reserve,440,'Full roster lost');assert(s.wave.events.length>=2,'No actual reinforcement wave');assert(s.wave.events.slice(1).every(e=>e.aliveAfter<=s.wave.policy.limit),'Wave exceeded scenario target');assert(s.allies.deployed===0||s.allies.deployed===80,'Partial clan group');assert(s.peak.living<=s.wave.policy.limit,'Concurrent force exceeded QA target');const band=s.wave.frames[march.wave];assert(band.samples>=60,'Insufficient actual concurrent troop samples');assert(s.wave.contactFrames[march.wave].samples>=30,'Insufficient concurrent combat samples');}}else{assert.equal(s.allies.housing,120);assert(s.allies.used);}if(!marchMode&&scenario!=='mixed-raid'){assert(s.guards.activated&&s.guards.observed>0,'Clan nest defenders never activated');}
 assert(s.fire.allTowers>0&&s.fire.mountTowers>0&&s.fire.custom>0,'Insufficient genuine defensive attacks');
 assert(s.frames.samples>0&&s.peak.shots>0,'No real combat frame data');if(bodyCandidate){assert(s.art.compactPoses>0,'Compact overview pose raster not exercised');{assert(s.towerCache.hits>0&&s.towerCache.bakes>0,'Tower cache had no reuse');assert(s.towerCache.bytes<=24*1024*1024,'Tower cache memory budget exceeded');}assert(s.guardRouteMetrics&&s.guardRouteMetrics.searched>0,'Guard routing candidate not exercised');assert(s.guardRouteMetrics.guardRouteRequests>0&&s.guardRouteMetrics.guardCandidates>0&&s.guardRouteMetrics.buildingTargetQueries>0,'AI route candidate not exercised');assert(s.guardRouteMetrics.astarCalls>0&&s.guardRouteMetrics.expanded>0,'A* optimized path was not exercised');assert(s.guardRouteMetrics.targetQueries>0&&s.guardRouteMetrics.targetCandidates<s.guardRouteMetrics.targetFull,'Regional targeting did not reduce candidate checks');if(!march.wave||s.peak.living+s.peak.guardLiving>=200)assert(s.raster?.frames>0&&s.raster.minDpr<=.75,'Crowd raster candidate not exercised');assert(s.guardRouteMetrics.fogFrames>0&&s.guardRouteMetrics.fogRevealed>0&&s.guardRouteMetrics.fogRevealed<=s.guardRouteMetrics.fogTotal,'Fog visibility not measured');if(march.revealAll){assert.equal(s.guardRouteMetrics.fogRevealed,s.guardRouteMetrics.fogTotal,'Not all sectors revealed');assert.equal(s.guardRouteMetrics.fogBuildingsSkipped||0,0,'Fog culled buildings in full reveal');assert.equal(s.guardRouteMetrics.fogEnemiesSkipped||0,0,'Fog culled troops in full reveal');}else assert(s.guardRouteMetrics.fogBuildingsSkipped>0,'Fog visibility optimization not exercised');}
 if(gpuMode){
  assert(s.gpu&&!s.gpuInitError,'No WebGL: '+s.gpuInitError);
  assert(s.idleProbe?.frames.samples===120&&s.gpu.transform?.hits>0&&s.gpu.surfaceResizes>0,'GPU diagnostics absent');if(bodyCandidate)assert(s.mapCache.terrainHit>0&&s.mapCache.terrainBuild>0,'Static viewport terrain cache was not reused');assert(s.gpu.frames>0&&s.gpu.bakedPoses>0&&s.gpu.sprites>0&&s.gpu.drawCalls>0&&s.art.poses>0&&s.art.hits>0,'No real fused WebGL troop/tower work');
  assert(s.gpu.peakBatch>=10,'Sprite batching not used');
  assert(s.gpu.bytes<=64*1024*1024,'GPU budget exceeded');
  assert(!s.gpu.failed&&s.gpu.fallbacks===0&&s.gpu.contextLosses===0&&s.gpu.errors.length===0,'WebGL fallback / failure '+JSON.stringify(s.gpu));
 }else assert(s.art.poses>0,'No fused troop poses rendered');
 // Report any movement/attack gaps instead of confusing full placement with
 // actual coverage. These are explicitly checked for pressure scenarios.
 const gaps=[];for(const d of designs){const m=s.movement[d.key];if(!m||(!march?.wave&&m.deployed!==d.count)||m.deployed===0||m.attackers===0||(!d.air&&!d.wet&&m.distance<.5)||(d.air&&!m.flying)||(d.wet&&m.waterDistance<.5))gaps.push(d.type);}
 console.log('STRESS480 COVERAGE',JSON.stringify({tactics:s.tactics,gaps,movement:s.movement,guards:s.guards,allyPeak:s.peak.allyAttacking||0,stars:s.stats.stars,destroyed:s.stats.destroyed,pct:s.stats.pct,profile:s.profile,performanceGate:s.frames.p95<=(march?.wave==='normal'?16.8:33.4)+1e-6&&s.frames.over100ms===0,wave:s.wave}));
 if(!marchMode&&scenario!=='mixed-raid'){assert.equal(gaps.length,0,'Missing real movement/attack coverage');assert(s.guards.attacking>0,'No real guard attacks');}
 if(match){assert(s.tactics&&s.tactics.bunkers===6,'Bunker system missing');
  assert.equal(s.tactics.guardGroups.reduce((a,g)=>a+g.housing,0),march?.support80?80:120,'Bunker housing mismatch');
  assert(s.tactics.casts.length>=2,'Too few aids actually cast');
  assert(Object.values(s.tactics.mortar).some(m=>m.rises>0),'Hidden mortar never surfaced');
  if(scenario!=='air')assert(Object.values(s.tactics.mortar).some(m=>m.shots>0),'No real toast shots');
  const trace=s.tactics.toastTrace;assert(trace,'Missing locked artillery evidence');assert.equal(trace.lockErrors,0,'Toast shell followed its target');
  if(scenario!=='air'){assert(trace.launched>0,'No locked toast launch');assert(trace.landed>0,'No locked toast impact');}
  assert(trace.landed<=trace.launched,'Invalid toast trace');
  assert.equal(gaps.length,0,'Missing land/air/water movement or attack evidence: '+gaps.join(','));
  assert(s.guards.attacking>0,'Bunker troops never reached actual combat');
 }
 assert(s.art.cacheBytes<=24*1024*1024,'Art pose cache exceeded 24 MiB');
 // Losing the fight is valid. Keep the actual frame-time gate separate from functional checks.
 await returnHome();
 if(bodyCandidate&&march.noNaval){const limit=march.wave==='normal'?16.8:33.4;assert(s.frames.p95<=limit+1e-6&&s.frames.over100ms===0,'Full-battle performance gate failed: '+JSON.stringify(s.frames));if(march.wave){const b=s.wave.frames[march.wave];assert(b.p95<=limit+1e-6&&b.over100ms===0,'Concurrent wave performance gate failed: '+JSON.stringify(b));const c=s.wave.contactFrames[march.wave];assert(c.p95<=limit+1e-6&&c.over100ms===0,'Concurrent contact gate failed: '+JSON.stringify(c));}}
}



async function builderOnly(){
 const old=await evaluate("(()=>{D.builders=4;D.res.coin=100000;const ids=[];for(let j=0;j<3;j++){let p;for(let y=1;y<MAP-3&&!p;y++)for(let x=1;x<MAP-3&&!p;x++)if(footprintFree('workshop',x,y))p={x,y};if(!p)throw Error('No isolated builder fixture plot');const id=D.next++;ids.push(id);D.buildings.push({id,k:'workshop',...p,lv:j===2?0:1,workerCredited:j!==2,...(j===2?{up:{until:now()+86400000}}:{})});}writeSave();hud();return {ids,builders:D.builders,coin:D.res.coin,next:D.next,other:D.buildings.filter(b=>b.k!=='workshop').map(b=>b.id)};})()");
 assert.equal(old.builders,4);
 const archive=await evaluate('BuilderHireLab.stageCommit()');assert.deepEqual(archive.removed,old.ids.slice(0,2));assert.deepEqual(archive.waiting,[old.ids[2]]);assert.equal(await evaluate('D.builders'),4);assert.equal(await evaluate('D.res.coin'),old.coin);assert.equal(await evaluate('D.next'),old.next);
 await evaluate("buildMenu()");
 assert.equal(await evaluate("!!document.querySelector('.base-catalog [data-k=workshop]')"),false);
 await screenshot('builder-only-catalog');
 assert(await evaluate("(()=>{const b=document.querySelector('.hire-builder');if(!b)return false;b.click();return true;})()"));
 await poll(()=>evaluate("!!document.querySelector('.pop-spend .pop-btns .green')"),15000);
 assert.equal(await evaluate('placing'),null);
 await screenshot('builder-only-confirm');
 assert(await evaluate("(()=>{const b=document.querySelector('.pop-spend .pop-btns button:not(.green)');if(!b)return false;b.click();return true;})()"));
 assert.equal(await evaluate('D.builders'),4);assert.equal(await evaluate('D.res.coin'),old.coin);
 assert(await evaluate("(()=>{const b=document.querySelector('.builder-pill');if(!b)return false;b.click();return true;})()"));
 await poll(()=>evaluate("!!document.querySelector('.pop-spend .pop-btns .green')"),15000);
 assert(await evaluate("(()=>{const b=document.querySelector('.pop-spend .pop-btns .green');if(!b)return false;b.click();return true;})()"));
 const result=await evaluate("(()=>{const s=JSON.parse(localStorage.getItem(SAVE_KEY));return {builders:D.builders,coin:D.res.coin,next:D.next,placing,activeBarns:D.buildings.filter(b=>b.k==='workshop').map(b=>b.id),archive:D.retiredBuilderBarns.items.map(b=>b.id),persisted:{builders:s.builders,coin:s.res.coin,archive:s.retiredBuilderBarns.items.map(b=>b.id)}};})()");
 console.log('BUILDER ONLY RESULT',JSON.stringify({old,archive,result}));fs.writeFileSync(dir+'/builder-only-result.json',JSON.stringify({old,archive,result},null,2));
 assert.equal(result.builders,5);assert.equal(result.coin,old.coin-2400);assert.equal(result.next,old.next);assert.equal(result.placing,null);assert.deepEqual(result.activeBarns,[old.ids[2]]);assert.deepEqual(result.archive,old.ids.slice(0,2));assert.equal(result.persisted.builders,5);assert.equal(result.persisted.coin,result.coin);assert.deepEqual(result.persisted.archive,result.archive);
 await screenshot('builder-only-purchased');
}

async function run(){
 if(process.argv[2]==='android'){
  const pkg='com.sunantongsan.duckclans.qa';
  const adb=(...a)=>cp.execFileSync('adb',a,{encoding:'utf8',timeout:30000}).trim();
  console.log('ANDROID QA START',process.argv.slice(3).join(' '));
  adb('shell','settings','put','secure','immersive_mode_confirmations','confirmed');
  adb('shell','am','force-stop',pkg);
  console.log('ANDROID ACTIVITY',adb('shell','am','start','-W','-n',pkg+'/.MainActivity'));
  let socket;
  await poll(async()=>{
   const pid=adb('shell','pidof',pkg).split(/\s+/)[0];if(!pid)return false;
   adb('forward','tcp:9222','localabstract:webview_devtools_remote_'+pid);
   const res=await fetch('http://127.0.0.1:9222/json',{signal:AbortSignal.timeout(4000)});
   if(!res.ok)return false;
   const target=(await res.json()).find(a=>a.url?.includes('127.0.0.1:8765')&&a.webSocketDebuggerUrl);
   if(!target)return false;
   const ws=new WebSocket(target.webSocketDebuggerUrl);
   try{await new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>reject(Error('CDP socket open timeout')),6000);
     ws.onopen=()=>{clearTimeout(timer);resolve();};
     ws.onerror=()=>{clearTimeout(timer);reject(Error('CDP socket open failed'));};
     ws.onclose=()=>{clearTimeout(timer);reject(Error('CDP socket closed during connection'));};
   });socket=ws;return true;}catch(e){try{ws.close();}catch{}throw e;}
  },120000);
  console.log('ANDROID CDP CONNECTED');
  let id=0;const pending=new Map();
  function failPending(why){for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error(why));}pending.clear();}
  socket.onclose=e=>failPending('CDP closed '+e.code);
  socket.onerror=()=>failPending('CDP socket error');
  socket.onmessage=e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);p.resolve(m);}else if(m.method==='Runtime.exceptionThrown')console.log('ANDROID JS ERROR',JSON.stringify(m.params.exceptionDetails));};
  function request(method,params={}){if(socket.readyState!==WebSocket.OPEN)return Promise.reject(Error('CDP not open: '+method));const n=++id;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{pending.delete(n);reject(Error('CDP timeout: '+method));},60000);pending.set(n,{resolve,reject,timer});try{socket.send(JSON.stringify({id:n,method,params}));}catch(e){pending.delete(n);clearTimeout(timer);reject(e);}});}
  await request('Runtime.enable');
  evaluate=async expression=>{const m=await request('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(m.error||m.result?.exceptionDetails)throw Error(JSON.stringify(m.error||m.result.exceptionDetails));return m.result.result.value;};
  screenshot=async n=>fs.writeFileSync(dir+'/'+n+'.png',cp.execFileSync('adb',['exec-out','screencap','-p'],{maxBuffer:20e6,timeout:30000}));
  cleanup=()=>socket.close();
 }else{
  const {chromium}=require('playwright');
  const b=await chromium.launch({headless:true,args:['--no-sandbox','--enable-webgl','--enable-unsafe-swiftshader']});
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
  if(process.argv.includes('--builder-only')){await builderOnly();return;}
  const stress480arg=process.argv.find(a=>/^--(?:stresstactics|stressbodies(?:-cache(?:-cap80)?|-webgl(?:-clear(?:-cap80(?:-(?:normal|heavy))?)?|-cap80(?:-(?:normal|heavy))?)?)?)-(mixed|land|air|water)$/.test(a)||/^--stressmarch-(64|90)-(mixed|land|air|water)$/.test(a)||/^--stressgl-(mixed|land|air|water)$/.test(a)||/^--stressmap-(base|cache|focus|focus-sprites)$/.test(a)||/^--stress480-(mixed-raid|mixed|land|air|water)$/.test(a));if(stress480arg){await stress480(stress480arg);return;}
  const stress=process.argv.find(a=>/^--stress36-(mixed-raid|mixed|fork|prop)$/.test(a));if(stress){await stress36(stress);return;}
  for(const k of ['studio','forge']){
   assert.equal(await evaluate('QA.open('+JSON.stringify(k)+')'),true);
   const stats=await poll(async()=>{const s=await evaluate('QA.icons()');console.log('ART',k,s.cards,s.painted,s.viewportCoverage,s.cardArea,s.atlases);return s.cards>0&&s.painted===s.cards&&s.viewportCoverage>=.90&&s.cardArea>100&&Object.values(s.atlases).every(Boolean)?s:null;},45000);
   await pause(1000);await evaluate('QA.dismissNotice()');await pause(500);await screenshot('workshop-'+k); console.log('WORKSHOP',k,JSON.stringify(stats));
   if(k==='studio'){await evaluate("(()=>{const grid=document.querySelector('#ndlab .parts');const b=[...grid.querySelectorAll('[data-part]')].find(x=>+x.dataset.part>=40);if(b){b.scrollIntoView({block:'center'});b.click();}})()");await pause(1400);await evaluate('QA.dismissNotice()');await pause(500);await screenshot('workshop-household');}
  }
  const equipment=process.argv.find(a=>/^--equipment-[0-4]$/.test(a));
  if(process.argv.includes('--custom-only'))await customTest();
  if(process.argv.includes('--mounts-only'))await customTest(true);
  if(equipment)await equipmentTest(Number(equipment.slice(-1)));
  if((process.argv[2]==='android'&&!equipment&&!process.argv.includes('--mounts-only')&&!process.argv.includes('--custom-only')&&!process.argv.includes('--workshop-only')&&!process.argv.includes('--war-only'))||process.argv.includes('--combat')||process.argv.includes('--battle-only')){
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
  if((process.argv[2]==='android'&&!equipment&&!process.argv.includes('--mounts-only')&&!process.argv.includes('--custom-only')&&!process.argv.includes('--workshop-only')&&!process.argv.includes('--battle-only'))||process.argv.includes('--combat')||process.argv.includes('--war-only')){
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


