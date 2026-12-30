// Isolated test-only benchmark. Real native71 game renderer, combat, damage,
// AI, terrain, shot/FX and housing rules; never loaded by a release manifest.
(function(){
 'use strict';
 if(!window.DUCK_ISLAND_CONNECTED_STAGE||!window.FusionLab)throw Error('QA stage only');
 const baseCounts={slingshot:7,boxtower:6,carrottower:4,mortar:5,popcorn:2,microwave:2,dryer:1};
 // Synthetic body-count overload: replace 3 mortar towers with 3 existing tower types; never change live quotas.
 const bodyCounts={...baseCounts,slingshot:10,boxtower:9,carrottower:7,mortar:2};
 const recipes=[[1,0,3,19,43,47],[1,2,29,20,24,48],[1,4,3,25,26,27]];
 const rawBase=catBase,rawTick=turretTick,rawVolley=kitVolley,rawDraw=drawTurret,rawScene=drawScene,rawLanding=landingOk;
 const rawGuardTick=nestGuardUnitTick,rawStage=stageField,rawLocalGuards=localGuards;let state=null;
 localGuards=function(n){if(state&&state.starting)return;return rawLocalGuards(n);};
 // Existing original 64 and 90 terrain, selected only for this fresh QA raid.
 stageField=function(n){if(state&&state.march&&state.startingOrRaid&&n===15)return state.march.map;return rawStage(n);};

 // Stage-only inclusive CPU profiling, sampled by calls. Nested timings must
 // not be summed as independent time. GPU/raster stalls are not measured.
 function timed(label,fn,self,args){const r=state; if(!r||R!==r.raid)return fn.apply(self,args);
   // Keep exact whole-frame/AI timings; sample hot per-object calls to avoid
   // benchmark instrumentation itself becoming a CPU/GC workload.
   const p=r.profile[label]||(r.profile[label]={calls:0,samples:0,ms:0,max:0,sampleEvery:/^(raidTick|drawScene|drawGround|drawOverlay|makeField|gpuBegin|gpuEnd|qaObserve)$/.test(label)?1:16});
   p.calls++;if((p.calls-1)%p.sampleEvery!==0)return fn.apply(self,args);
   const start=performance.now();try{return fn.apply(self,args);}finally{const delta=performance.now()-start;p.samples++;p.ms+=delta;p.max=Math.max(p.max,delta);}}
 const priorRaid=raidTick,priorPath=searchPath,priorDrawTroop=drawTroop,priorTroop=troopTick,priorShot=shotTick;
 // Offline candidate: lower only the world raster at heavy contact. CSS view, camera,
 // HUD, sprites, troops and combat simulation remain unchanged. Hysteresis avoids thrash.
 const priorFit=fit;let rasterReduced=false;
 function fixedOverview(r){return !!(r&&R===r.raid&&R.bodyPerfCandidate&&!R.online&&screen==='raid'&&!R.over&&r.mapMode==='webgl'&&cam.s<=(rasterReduced?48:40));}
 function fitOverview(r){
   const d=Math.min(.75,window.devicePixelRatio||1),w=canvas.clientWidth,h=canvas.clientHeight,bw=Math.round(w*d),bh=Math.round(h*d);
   view.w=w;view.h=h;view.dpr=d;
   if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh;r.raster.resizes=(r.raster.resizes||0)+1;dirty=true;}
   if(cameraFrame){cameraFrame=null;canvas.style.transform='';}
 }
 fit=function(){const r=state;if(fixedOverview(r)){rasterReduced=true;fitOverview(r);return;}
   priorFit.apply(this,arguments);if(r&&r.mapMode==='webgl'){rasterReduced=false;return;}
   if(!rasterReduced||screen!=='raid'||!R||R.over||R.online)return;const d=Math.min(view.dpr,.75);view.dpr=d;const w=Math.round(view.w*d),h=Math.round(view.h*d);if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;dirty=true;
 };
 function crowdRaster(r){
   if(!r||R!==r.raid||screen!=='raid'||!R||R.over||R.online)return;
   const live=R.ducks?R.ducks.length+R.cats.length:R.troops.length;
   const reduced=r.mapMode==='webgl'?fixedOverview(r):!!R.bodyPerfCandidate&&live>=(rasterReduced?140:200);
   if(reduced!==rasterReduced){rasterReduced=reduced;if(reduced&&r.mapMode==='webgl')fitOverview(r);else fit();}
   if(reduced&&r.mapMode==='webgl'&&(view.dpr!==Math.min(.75,window.devicePixelRatio||1)||canvas.width!==Math.round(view.w*Math.min(.75,window.devicePixelRatio||1))||canvas.height!==Math.round(view.h*Math.min(.75,window.devicePixelRatio||1))))fitOverview(r);
   if(reduced){r.raster.frames++;r.raster.minDpr=Math.min(r.raster.minDpr,view.dpr);}
 }
 // Profile non-troop systems too, including HUD, audio and ground effects.
 function profileFunction(label,fn){return function(){return timed(label,fn,this,arguments);};}
 separate=profileFunction('separate',separate);tickAid=profileFunction('tickAid',tickAid);
 raidHud=profileFunction('raidHud',raidHud);sfx=profileFunction('sfx',sfx);
 drawFieldMarks=profileFunction('drawFieldMarks',drawFieldMarks);drawPuddles=profileFunction('drawPuddles',drawPuddles);
 drawAidZones=profileFunction('drawAidZones',drawAidZones);drawSmoke=profileFunction('drawSmoke',drawSmoke);
 const priorField=makeField,priorFindPath=findPath;makeField=function(){return timed('makeField',priorField,this,arguments);};findPath=function(){return timed('findPath',priorFindPath,this,arguments);};
 const priorGround=drawGround,priorOverlay=drawLandOverlays,priorDrawBuilding=drawBuilding,priorDrawShot=drawShot,priorDrawFx=drawFx;
 drawBuilding=function(){return timed('drawBuilding',priorDrawBuilding,this,arguments);};
 drawShot=function(){return timed('drawShot',priorDrawShot,this,arguments);};
 drawFx=function(){return timed('drawFx',priorDrawFx,this,arguments);};
 drawLandOverlays=function(){return timed('drawOverlay',priorOverlay,this,arguments);};
 // The existing rendered original map is captured into a viewport bitmap.
 // Only its visual layer changes. CUR, terrain, collision, AI, hit detection,
 // landing rules and simulation are untouched. Separate deployment overlay.
 function surface(r,kind,key,draw){
   const w=canvas.width,h=canvas.height;
   let q=r.mapCache[kind];if(!q)q=r.mapCache[kind]={cv:document.createElement('canvas'),key:null};
   if(q.key!==key||q.cv.width!==w||q.cv.height!==h){
     if(q.cv.width!==w)q.cv.width=w;if(q.cv.height!==h)q.cv.height=h;
     const g=q.cv.getContext('2d'),old=ctx;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.setTransform(view.dpr,0,0,view.dpr,0,0);
     ctx=g;try{draw();q.key=key;r.mapCache[kind+'Build']=(r.mapCache[kind+'Build']||0)+1;}finally{ctx=old;}
   }else r.mapCache[kind+'Hit']=(r.mapCache[kind+'Hit']||0)+1;
   ctx.drawImage(q.cv,0,0,view.w,view.h);
 }
 drawGround=function(want){
   const r=state;
   if(r&&R===r.raid&&(r.mapMode==='focus'||r.mapMode==='focus-sprites'||r.mapMode==='webgl')){
     return timed('drawGround',function(){
       // Render the original map overview only, never request zoom-detail tiles
       // during the fight. Keep actual terrain/water geometry and landing overlay.
       const art=CUR.art?landArt(CUR.art):null;
       function terrain(){
         if(art){
           const mid=toScreen(MAP/2,MAP/2),s=cam.s,w=LAND_WIDE*s,h=LAND_TALL*s;
           ctx.fillStyle=CUR.sky;ctx.fillRect(0,0,view.w,view.h);
           if(art.whole.ok)ctx.drawImage(art.whole,mid.x-w/2,mid.y-h/2,w,h);
         }else{
           const theme=groundTheme(),o=landSmall(theme),q=cam.s/o.s,ox=view.w/2+cam.x,oy=view.h/2+cam.y;
           ctx.fillStyle=CUR.sky||GROUNDS[theme].outer[1];ctx.fillRect(0,0,view.w,view.h);
           ctx.drawImage(o.cv,ox+o.x*q,oy+o.y*q,o.cv.width*q,o.cv.height*q);
         }
       }
       if(r.mapMode==='webgl'&&r.bodyStress){const key=[FIELD_INDEX,groundTheme(),view.dpr,view.w,view.h,cam.x,cam.y,cam.s,art?.whole?.ok,art?.whole?.dec].join('|');surface(r,'terrain',key,terrain);}else terrain();
       timed('drawOverlay',priorOverlay,null,[]);
     },this,[]);
   }
   if(!r||R!==r.raid||r.mapMode!=='cached')return timed('drawGround',priorGround,this,arguments);
   return timed('drawGround',function(){
     const art=CUR.art?landArt(CUR.art):null;
     // Load each existing sharp art tile through the original path; include
     // decode state in invalidation so a placeholder is never frozen.
     const sig=art?[art.whole?.dec,art.whole?.ok,art.sharpLoading,art.parts.map(i=>i?String(i.dec)+String(i.ok):'').join(',')].join(':'):[LAND.tiles.size,LAND.scale].join(':');
     const key=[FIELD_INDEX,groundTheme(),view.dpr,view.w,view.h,cam.x,cam.y,cam.s,want||0,sig].join('|');
     surface(r,'terrain',key,function(){const overlay=drawLandOverlays;drawLandOverlays=function(){};try{priorGround(want);}finally{drawLandOverlays=overlay;}});
     const flash=!!(R.redFlash&&now()-R.redFlash<700),zones=R.points?.map(o=>o.taken||!o.b.length?1:0).join('')||'';
     const overlayKey=[FIELD_INDEX,view.dpr,view.w,view.h,cam.x,cam.y,cam.s,R.pick,R.over,R.groundRevision,zones,flash].join('|');
     surface(r,'overlay',overlayKey,function(){timed('drawOverlay',priorOverlay,null,[]);});
   },this,[]);
 };
 raidTick=function(){if(state&&R===state.raid&&R.bodyPerfCandidate&&!R.online){R.guardPathBudget=4;}return timed('raidTick',priorRaid,this,arguments);};
 searchPath=function(){return timed('searchPath',priorPath,this,arguments);};
 drawTroop=function(){return timed('drawTroop',priorDrawTroop,this,arguments);};
 troopTick=function(){return timed('troopTick',priorTroop,this,arguments);};
 shotTick=function(){return timed('shotTick',priorShot,this,arguments);};
 function defense(b){return B[b.k].kind==='defense';}
 function idleProbe(){const r=state;if(!r||R!==r.raid||R.deployed)throw Error('Idle probe requires undeployed battle');const frames=[];let prev=null;
   return new Promise(resolve=>{function sample(t){if(prev!==null)frames.push(t-prev);prev=t;if(frames.length<120)requestAnimationFrame(sample);else{r.idleProbe={frames:summary(frames),living:R.troops.filter(x=>!x.dead).length,canvas:[canvas.width,canvas.height],dpr:view.dpr,gpu:r.gpu?.stats.renderer||null};resolve(r.idleProbe);}}requestAnimationFrame(sample);});
 }
 function progress(){const r=state;if(!r||!R)return null;return {stats:{over:R.over,time:R.time,deployed:R.deployed},peak:r.peak,rendered:Object.keys(r.drawn).length,samples:r.frames.length,active:r.active||0};}
 function stats(){let r=state; if(!r||!R)return null;
  return {idleProbe:r.idleProbe||null,cpuProfileSampling:'exact frame and AI; per-entity samples are not summed or extrapolated',wave:r.wave?{kind:r.wave.kind,policy:r.wave.policy,events:r.wave.events,deployed:R.deployed,reserve:r.initial.attackBodies-R.deployed,frames:Object.fromEntries(Object.entries(r.wave.frames).map(([k,v])=>[k,summary(v)])),contactFrames:Object.fromEntries(Object.entries(r.wave.contactFrames).map(([k,v])=>[k,summary(v)]))}:null,aidPolicy:'contact-first-v1',aidPolicyTrace:r.aidPolicyTrace||[],tactics:DuckTacticsLab.status(),scenario:r.scenario,mapMode:r.mapMode,march:r.march?{...r.march,layout:r.nodeLayout,measure:r.marchMeasure,contactFrames:summary(r.contactFrames)}:null,gpu:r.gpu?{...r.gpu.stats,failed:r.gpu.failed}:null,gpuInitError:r.gpuInitError||null,towerCache:{bakes:r.towerBakes,hits:r.towerHits,bytes:r.towerBytes},mapCache:{terrainBuild:r.mapCache.terrainBuild||0,terrainHit:r.mapCache.terrainHit||0,overlayBuild:r.mapCache.overlayBuild||0,overlayHit:r.mapCache.overlayHit||0,bytes:['terrain','overlay'].reduce((n,k)=>n+(r.mapCache[k]?.cv.width||0)*(r.mapCache[k]?.cv.height||0)*4,0)},profile:r.profile,raster:r.raster,guardRouteMetrics:R.guardRouteMetrics||null,stats:QA.status(),initial:r.initial,peak:r.peak,movement:r.movement||{},allies:{housing:r.allyRoster.reduce((a,g)=>a+U[g.k].space,0),roster:r.allyRoster.length,used:!!R.allyUsed,deployed:r.allyUnits?.length||0,alive:r.allyUnits?.filter(t=>!t.dead).length||0},guards:{roster:r.guardRoster.length,housing:r.guardRoster.reduce((a,g)=>a+U[g.k].space,0),activated:!!R.nestGuards?.out,observed:Object.keys(r.guardSeen).length,attacking:Object.keys(r.guardAttacks).length,attackEvents:Object.values(r.guardAttacks).reduce((a,b)=>a+b,0),perUnit:r.guardAttacks},fire:{original:Object.keys(r.original).length,custom:Object.keys(r.custom).length,mountTowers:Object.keys(r.mount).length,mountSockets:Object.values(r.mount).reduce((a,x)=>a+Object.keys(x).length,0),customSockets:Object.values(r.custom).reduce((a,x)=>a+Object.keys(x).length,0),allTowers:new Set([...Object.keys(r.original),...Object.keys(r.custom),...Object.keys(r.mount)]).size,mountWeaponIds:[...new Set(Object.values(r.mount).flatMap(Object.keys))].sort((a,b)=>+a-+b),originalPerTower:r.original,customPerTower:r.custom,mountPerTower:r.mount},rendered:Object.keys(r.drawn).length,art:FusionLab.stats(),frames:summary(r.frames),heavyFrames:summary(r.heavyFrames),deployMs:r.deployMs,errors:r.errors};}
 function summary(frames){let a=frames.slice().sort((a,b)=>a-b);return{samples:a.length,p50:a[Math.floor(a.length*.5)]||0,p95:a[Math.floor(a.length*.95)]||0,p99:a[Math.floor(a.length*.99)]||0,max:a[a.length-1]||0,over50ms:a.filter(x=>x>50).length,over100ms:a.filter(x=>x>100).length,over250ms:a.filter(x=>x>250).length};}
 function nodeLayout(list,m){
   // Eight connected existing outposts, selected across the full left-to-right
   // route, plus the actual HQ plot. Exactly four defenses at each point.
   const ordered=m.points.map((p,i)=>({z:i+2,x:p.x,y:p.y,u:p.x-p.y,v:p.x+p.y})).sort((a,b)=>a.u-b.u||a.v-b.v||a.z-b.z);
   if(ordered.length<8)throw Error('Need at least eight existing outposts');
   const selected=Array.from({length:8},(_,i)=>ordered[Math.round(i*(ordered.length-1)/7)]);
   const nodes=[{z:1,x:m.main.x,y:m.main.y,u:m.main.x-m.main.y,v:m.main.x+m.main.y},...selected];
   const assigned=new Map(nodes.map(n=>[n.z,[]])),used=new Uint8Array(m.size*m.size);
   const hq=list.find(b=>b.k==='hq');
   for(const b of list.filter(b=>['hq','forge','alliance'].includes(b.k)))assigned.get(1).push(b);
   const defs=list.filter(defense);
   defs.forEach((b,i)=>assigned.get(nodes[i%9].z).push(b));
   // The market and royal maps have opposite landing directions. Place the
   // shelters on six distinct approach plots, not by arbitrary x-y ordering.
   // Evaluate real terrain/landing geometry once, outside the combat loop.
   const starts=[];
   for(let y=.5;y<m.size;y++)for(let x=.5;x<m.size;x++){
     if(landingTile(m,x,y)&&!m.terrain[Math.floor(y)*m.size+Math.floor(x)])starts.push({x,y});
   }
   if(!starts.length)throw Error('No dry starting strip for point-map fixture');
   const distToStart=(x,y)=>Math.sqrt(starts.reduce((d,p)=>Math.min(d,(x-p.x)**2+(y-p.y)**2),Infinity));
   const approach=selected.map(n=>({...n,approach:distToStart(n.x,n.y)})).sort((a,b)=>a.approach-b.approach||a.z-b.z);
   // In the body-count fixture, position the two legal artillery towers on
   // approach outposts instead of distant rear plots. Keep four per plot and
   // the same 36-defense roster, so real troops can encounter live artillery.
   if(state.bodyStress){const mortars=defs.filter(b=>b.k==='mortar');mortars.forEach((m,i)=>{const target=assigned.get(approach[i].z),source=[...assigned.values()].find(a=>a.includes(m));if(source!==target){const j=target.findIndex(b=>defense(b)&&b.k!=='mortar'&&!b.kit);if(j<0)throw Error('No approach swap for mortar');const k=source.indexOf(m);source[k]=target[j];target[j]=m;}});}
   const shelters=list.filter(b=>b.k==='bunker');
   const eligible=approach.filter(n=>assigned.get(n.z).length<plotCap(m,n.z,15));
   if(eligible.length<shelters.length)throw Error('Insufficient distinct approach plots for bunkers');
   shelters.forEach((b,i)=>assigned.get(eligible[i].z).push(b));
   list.filter(b=>b!==hq&&!defense(b)&&!['forge','alliance','bunker'].includes(b.k)).forEach((b,i)=>{
     const rotated=selected.slice(i%selected.length).concat(selected.slice(0,i%selected.length));
     const n=rotated.find(p=>assigned.get(p.z).length<plotCap(m,p.z,15));
     if(!n)throw Error('Insufficient economy building plot capacity');assigned.get(n.z).push(b);
   });
   for(const n of nodes){
     const a=assigned.get(n.z);
     if(a.length>plotCap(m,n.z,15)+Number(n.z===1))throw Error('Plot capacity '+n.z);
     a.sort((b,c)=>Number(c.k==='hq')-Number(b.k==='hq')||B[c.k].size-B[b.k].size||b.id-c.id);
     for(const b of a){
       const sz=B[b.k].size;let best=null,bd=Infinity;
       for(let y=Math.max(1,Math.floor(n.y)-12);y<=Math.min(m.size-sz-1,Math.ceil(n.y)+12);y++)for(let x=Math.max(1,Math.floor(n.x)-12);x<=Math.min(m.size-sz-1,Math.ceil(n.x)+12);x++){
         if(plotFor(m,b.k,x,y)!==n.z)continue;
         let free=true;for(let Y=y;Y<y+sz;Y++)for(let X=x;X<x+sz;X++)if(used[Y*m.size+X]||m.terrain[Y*m.size+X])free=false;
         if(!free)continue;const d=(x+sz/2-n.x)**2+(y+sz/2-n.y)**2;if(d<bd){best={x,y};bd=d;}
       }
       if(!best)throw Error('Cannot fit '+b.k+' in legal sector '+n.z);
       Object.assign(b,best);for(let Y=b.y;Y<b.y+sz;Y++)for(let X=b.x;X<b.x+sz;X++)used[Y*m.size+X]=1;
     }
   }
   state.nodeLayout={size:m.size,landingCells:starts.length,points:nodes.map(n=>({...n,approachDistance:distToStart(n.x,n.y),defenses:assigned.get(n.z).filter(defense).map(b=>b.id),bunkers:assigned.get(n.z).filter(b=>b.k==='bunker').map(b=>({id:b.id,x:b.x,y:b.y,approachDistance:distToStart(b.x+1,b.y+1)})),buildings:assigned.get(n.z).map(b=>b.id)}))};
   if(state.nodeLayout.points.some(n=>n.defenses.length!==4))throw Error('Four defenses per node requirement');
   return list;
 }
 function fixture(n){
  const b=rawBase(n),list=[{id:1,k:'hq',lv:15,x:0,y:0},{id:2,k:'forge',lv:11,x:0,y:0},{id:3,k:'alliance',lv:5,x:0,y:0}];let id=4,at=0;
  const pool=TOWER_GUNS.filter(k=>k!==46&&k!==3&&k!==29);
  const counts=state.bodyStress?bodyCounts:baseCounts;
  for(const [k,c] of Object.entries(counts)){
   if(!state.bodyStress&&maxCount(k,15)!==c)throw Error('Max defense count mismatch '+k+' '+maxCount(k,15));
   for(let i=0;i<c;i++){
    let guns=k==='mortar'?[]:[at%2?29:3,pool[at%pool.length]];at++;
    const o={id:id++,k,x:0,y:0,lv:bMaxLv(k,15),...(k==='mortar'?{mortarAmmo:state.bodyStress?(i===0?'toast':state.scenario==='air'?'watermelon':'durian'):(i%2?'watermelon':'durian')}:{fusionMounts:{v:1,guns}})};
    if(k==='mortar'?FusionLab.mounted(o).length!==0:!FusionLab.valid(o,guns,15,11)||guns.length!==2)throw Error('Illegal mount '+JSON.stringify(o));
    list.push(o);
   }
  }
  for(const kit of recipes){if(kitLevel(kit,true)>11||kitGuns(kit).length!==4||!jarFits(kitGuns(kit)))throw Error('Illegal custom blueprint '+kit);
   for(let i=0;i<1;i++)list.push({id:id++,k:'slingshot',lv:bMaxLv('slingshot',15),x:0,y:0,kit:kit.slice(),powerLv:9,rangeLv:6});
  }
  if(kitCap(11)!==3||!kitRules(list.filter(b=>b.kit).map(b=>b.kit)))throw Error('Illegal custom tower capacity');
  // Preserve representative economic buildings, while ensuring the exact defense limit.
  for(const k of ['bunker','bunker','bunker','bunker','bunker','bunker','honeyjar','honeyjar','honeypump','camp','barracks'])list.push({id:id++,k,lv:15,x:0,y:0});
  let placed;
  if(state.march)placed=nodeLayout(list,FIELDS[stageField(n)]);
  else for(const gap of [1,0,-1]){const p=spreadWith(list,FIELDS[stageField(n)],undefined,gap);if(p.fits){placed=p.list;break;}}
  if(!placed)throw Error('All 36 towers cannot fit legal plot layout on map '+stageField(n));
  const m=FIELDS[stageField(n)],cells=new Set();
  for(const b of placed){const sz=B[b.k].size;if(!plotFor(m,b.k,b.x,b.y))throw Error('Invalid plot '+b.id);
   for(let y=b.y;y<b.y+sz;y++)for(let x=b.x;x<b.x+sz;x++){const key=y*m.size+x;if(cells.has(key)||m.terrain[key])throw Error('Overlap or blocked tiles '+b.id);cells.add(key);}
  }
  if(placed.filter(defense).length!==36)throw Error('Reduced defense count changed during layout');
  if(state.bodyStress&&placed.filter(b=>b.k==='mortar').length!==2)throw Error('Expected exactly two mortar towers');
  return Object.assign({},b,{cats:[],buildings:placed,loot:{honey:0,veggie:0,syrup:0}});
 }
 catBase=function(n){return state&&state.starting?fixture(n):rawBase(n);};
 // Pressure fixture only: allow deployment on all otherwise legal unoccupied
 // dry tiles and nearby water. Normal mixed raid does NOT use this override.
 landingOk=function(x,y){return state&&state.pressure&&state.startingOrRaid?true:rawLanding(x,y);};
 function hit(obj,tid,gun){let p=obj[tid]||(obj[tid]={});p[gun]=(p[gun]||0)+1;}
 function mark(r,b){r.lastFire[b.id]=performance.now();}
 nestGuardUnitTick=function(t,dt){const active=state&&R===state.raid&&t.guardUnit,prev=active&&t.atk;rawGuardTick.apply(this,arguments);if(active){state.guardSeen[t.guardId]=true;if(t.atk&&t.atk!==prev)state.guardAttacks[t.guardId]=(state.guardAttacks[t.guardId]||0)+1;}};
 kitVolley=function(from,target,id,power,side){rawVolley.apply(this,arguments);if(state&&R===state.raid&&from.k&&from.kit&&defense(from)){hit(state.custom,from.id,id);mark(state,from);}};
 turretTick=function(b,dt){
  let r=state,active=r&&R===r.raid&&defense(b),prev=active&&b.fire,gun=active&&!b.kit&&FusionLab.mounted(b)[b.fusionCursor||0],before=gun&&R.fusionShots&&R.fusionShots[gun]||0;
  timed('turretTick',rawTick,this,arguments);
  if(!active)return;
  if(!b.kit&&b.fire&&b.fire!==prev){r.original[b.id]=(r.original[b.id]||0)+1;mark(r,b);}
  if(gun&&R.fusionShots&&(R.fusionShots[gun]||0)>before){hit(r.mount,b.id,gun);mark(r,b);}
 };
 function hasTowerImages(b){
   if(b.kit)return modelReady(b.kit,true);
   const a=levelArt(b.lv,ART.turrets[B[b.k].turret].stages);
   return ready(img(a.file))&&(!a.pedestal||ready(img(a.pedestal)))&&FusionLab.mounted(b).every(g=>ready(partImage(true,g)))&&FusionLab.stats().atlas;
 }
 function cachedTower(r,b,c){
   // Original sprites, sixteen directions, discrete recoil/charge poses.
   // No damage, cooldown, range or simulation state is changed.
   const art=b.kit?null:levelArt(b.lv,ART.turrets[B[b.k].turret].stages),defaultAim=b.kit?.785:art?.restAim!==undefined?art.restAim:art?.lookout?0:2.36;
   const dir=((Math.round((b.aim??defaultAim)*8/Math.PI)%16)+16)%16;
   const age=(R.now||now())-(b.fire||0),recoil=age<130?1:age<300?2:0,press=b.press>.20?2:b.press>0?1:0;
   const scaleLevel=r.bodyStress&&cam.s<=40?32:48;
   const key=[b.k,b.lv,b.kit?.join(',')||FusionLab.mounted(b).join(','),dir,recoil,press,b.frozenUntil>R.aidClock?1:0,scaleLevel].join('|');
   const cache=r.towerImages,p=toScreen(c.x,c.y);
   let q=cache.get(key);
   if(!q){
     if(!hasTowerImages(b)||r.towerBakeFrame===last)return false;
     r.towerBakeFrame=last;
     const cv=document.createElement('canvas'),s=scaleLevel,W=7*s,H=7*s,ax=W/2,ay=H*.72;cv.width=W;cv.height=H;
     const g=cv.getContext('2d'),prev=ctx,save={x:cam.x,y:cam.y,s:cam.s},d=view.dpr;
     // Paint onto transparent sprite atlas frame without any pixel readback.
     const obj={...b,aim:dir*Math.PI/8,fire:recoil===1?(R.now||now())-70:recoil===2?(R.now||now())-210:0,press:press===2?.3:press===1?.1:0,pop:0,hitAt:0};
     try{ctx=g;view.dpr=1;cam.s=s;const z=toScreen(c.x,c.y);cam.x+=ax-z.x;cam.y+=ay-z.y;rawDraw(obj,c,false,false);}finally{ctx=prev;view.dpr=d;Object.assign(cam,save);}
     q={cv,s,ax,ay,bytes:W*H*4};while(r.towerBytes+q.bytes>24*1024*1024&&cache.size){const k=cache.keys().next().value;r.towerBytes-=cache.get(k).bytes;cache.delete(k);}
     cache.set(key,q);r.towerBytes+=q.bytes;r.towerBakes++;
   }else{cache.delete(key);cache.set(key,q);r.towerHits++;}
   const scale=cam.s/q.s,wob=wobble(b);ctx.save();ctx.translate(p.x,p.y);ctx.scale(wob[0],wob[1]);ctx.drawImage(q.cv,-q.ax*scale,-q.ay*scale,q.cv.width*scale,q.cv.height*scale);ctx.restore();
   return true;
 }
 drawTurret=function(b,c,dead,atHome){
   const r=state,active=r&&R===r.raid&&screen==='raid'&&!dead&&defense(b);
   const used=active&&(r.mapMode==='focus-sprites'||r.bodyStress&&r.mapMode==='webgl')&&!atHome&&!b.veiled&&!b.tacMortar&&cachedTower(r,b,c);
   if(!used)rawDraw.apply(this,arguments);
   if(active){r.drawn[b.id]=true;r.drawCount++;}
 };
 drawScene=function(){if(state&&R===state.raid&&screen==='raid'){state.drawCount=0;if(state.mapMode!=='webgl')crowdRaster(state);timed('drawScene',rawScene,this,arguments);state.peak.visible=Math.max(state.peak.visible,state.drawCount);if(state.march&&R.started&&!R.over){const m=state.marchMeasure;m.visibleSum+=state.drawCount;m.visibleFrames++;m.visiblePeak=Math.max(m.visiblePeak,state.drawCount);}return;}return rawScene.apply(this,arguments);};
 function overview(){const b=layoutBounds(R.buildings),z=Math.min(view.w/(b.right-b.left+8),view.h/(b.bottom-b.top+8));cam.s=z;cam.x=-(b.left+b.right)/2*z;cam.y=-(b.top+b.bottom-3)/2*z;dirty=true;}
 function focus(){let a=R.troops.filter(t=>t.side==='duck'&&!t.dead);if(!a.length)return;let m=a.reduce((p,t)=>({x:p.x+t.x/a.length,y:p.y+t.y/a.length}),{x:0,y:0});centerCamera(34,m);dirty=true;}
 function loadArmor(){ // Load real assets before deployment. This is read-only.
  let ok=true;
  for(const b of R.buildings.filter(defense)){
   if(b.kit){if(!modelReady(b.kit,true))ok=false;}
   else {const a=levelArt(b.lv,ART.turrets[B[b.k].turret].stages);if(!ready(img(a.file)))ok=false;for(const g of FusionLab.mounted(b)){if(!ready(partImage(true,g)))ok=false;}}
  }
  for(const [k,m] of Object.entries(R.makers))if(R.army[k]&&!modelReady(m.p,false))ok=false;
  return ok&&FusionLab.stats().atlas;
 }
 function open(scenario,designs,pressure,mapMode,march){
  if(screen!=='home'||state&&state.raid&&!state.raid.over)throw Error('Fresh isolated home required');
  if(!['mixed','mixed-raid','land','air','water'].includes(scenario))throw Error('Unknown stress');if(march&&(pressure||![3,4,9].includes(march.map)||FIELDS[march.map].size!==(march.map===3?64:90)))throw Error('Invalid march map or non-legal landing');
  const r=state={scenario,designs,pressure,bodyStress:!!march?.bodyStress,march:march||null,marchMeasure:{visibleSum:0,visibleFrames:0,visiblePeak:0,activeSum:0,activeSamples:0,contactSamples:0,contactActiveSum:0,cameraMoves:0,initialLanding:[],timeline:[]},contactFrames:[],mapMode:mapMode||'baseline',raster:{frames:0,minDpr:2},mapCache:{},towerImages:new Map(),towerBytes:0,towerBakes:0,towerHits:0,starting:true,startingOrRaid:true,profile:{},frames:[],heavyFrames:[],lastFire:{},original:{},custom:{},mount:{},drawn:{},guardSeen:{},guardAttacks:{},errors:[],peak:{guardLiving:0,visible:0,activeTowers:0,shots:0,fx:0,living:0,attacking:0},drawCount:0};
  D.army={};D.queue=[];D.res.honey=100000000;
  let hangar=D.buildings.find(b=>b.k==='hangar');if(!hangar){hangar={id:D.next++,k:'hangar',lv:12,x:2,y:2};D.buildings.push(hangar);}hangar.lv=12;
  for(const b of D.buildings.filter(b=>b.k==='barracks'))b.lv=15;
  // The real training fixture remains legal. Only the fresh, offline combat roster is expanded below.
  for(const [i,d] of designs.entries()){const total=45,share=Math.floor(total/designs.length)+(i<total%designs.length?1:0);if(!train(d.key,r.bodyStress?share:d.count))throw Error('Real training failed '+d.key);}
  const housing=Object.fromEntries(designs.map(d=>[d.key,(r.bodyStress?d.count:D.army[d.key])*U[d.key].space]));
  if(armySpace()!==360||armyUsed(true)!==360)throw Error('Army housing mismatch');
  try{enterRaid(15);}finally{r.starting=false;}
  r.raid=R;R.fusionTrial=true;R.qaRevealAllFog=!!march?.revealAll;R.bodyPerfCandidate=!!(r.bodyStress&&(r.mapMode==='focus-sprites'||r.mapMode==='webgl')&&!R.online);if(R.bodyPerfCandidate){R.bodyPerfFastPath=true;R.bodyPerfFastTarget=true;R.guardRouteMetrics={searched:0,deferred:0,astarCalls:0,expanded:0,rubbleCulled:0};}if(R.tacticsVersion!==1||R.tacPack.length!==6)throw Error('Tactical pack missing '+JSON.stringify(R.tacPack));
  if(r.bodyStress){if(R.online||!window.DUCK_ISLAND_CONNECTED_STAGE)throw Error('Offline QA only');R.army=Object.fromEntries(designs.map(d=>[d.key,d.count]));if(Object.values(R.army).reduce((a,b)=>a+b,0)!==(march?.support80?360:480))throw Error('Incorrect main attacker bodies');}
  // Only a synthetic donated roster is injected, via the real existing clan nest defense path.
  // 120 housing, 16 real units. Actual predefined units are used because clan
  // donation/replay does not yet carry independently-owned custom water blueprints.
  // Rank zero corresponds to the current staging donation implementation.
  if(r.bodyStress){
   // QA-only overload bypass of the normal <=60 roster limit, not a production capacity change.
   r.guardRoster=Array.from({length:march?.support80?80:120},(_,i)=>({id:'qa-guard-'+i,k:i%2?'sling':'fork',rank:0}));r.allyRoster=march?.support80?Array.from({length:80},(_,i)=>({id:'qa-ally-'+i,k:i%2?'sling':'fork',rank:0})):[];
   if(U.fork.space!==1||U.sling.space!==1||U.sling.hit!=='shot')throw Error('Expected 60 melee + 60 ranged one-housing defenders');
   const shelters=R.buildings.filter(b=>b.k==='bunker').sort((a,b)=>a.id-b.id);
   if(shelters.length!==6)throw Error('Missing bunkers');
   R.nestGuards={nest:R.buildings.find(b=>b.k==='alliance'),list:r.guardRoster,out:false,groups:shelters.map((nest,i)=>{const from=Math.floor(i*r.guardRoster.length/6),to=Math.floor((i+1)*r.guardRoster.length/6);return {nest,list:r.guardRoster.slice(from,to),out:false,housing:to-from};})};
   R.ally=r.allyRoster.slice();R.allyUsed=false;
  }else{
  r.guardRoster=[];r.allyRoster=[];const composition=[['prop',5],['kite',2],['giant',4],['plane',5]];
  for(const [k,count] of composition)for(let i=0;i<count;i++){
   r.guardRoster.push({id:'qa-guard-'+r.guardRoster.length,k,rank:0});
   r.allyRoster.push({id:'qa-ally-'+r.allyRoster.length,k,rank:0});
  }
  if(r.guardRoster.reduce((a,g)=>a+U[g.k].space,0)!==120||r.allyRoster.reduce((a,g)=>a+U[g.k].space,0)!==120)throw Error('Clan housing mismatch');
  R.ally=allyRoster(r.allyRoster);R.allyUsed=false;
  if(R.ally.length!==16)throw Error('Real ally roster rejected');
  prepareNestGuards({nestGuards:r.guardRoster});if(!R.nestGuards||R.nestGuards.list.length!==r.guardRoster.length)throw Error('Real clan nest not prepared');
  }
  r.initial={bunkers:R.buildings.filter(b=>b.k==='bunker').length,tacticalPack:R.tacPack.map(x=>({p:x.p,s:x.s,rank:x.rank,free:!!x.free})),housing,bodyStress:r.bodyStress,performanceCandidate:!!R.bodyPerfCandidate,guardComposition:r.bodyStress?{fork:r.guardRoster.length/2,sling:r.guardRoster.length/2}:null,attackBodies:designs.reduce((n,d)=>n+d.count,0)+r.allyRoster.length,mortarCount:R.buildings.filter(b=>b.k==='mortar').length,attackHousing:r.bodyStress?Object.values(housing).reduce((a,b)=>a+b,0)+r.allyRoster.length:360+120,allyHousing:r.bodyStress?r.allyRoster.length:120,guardHousing:r.bodyStress?r.guardRoster.length:120,allyBodies:r.allyRoster.length,guardBodies:r.guardRoster.length,guardRank:0,ordinary:R.buildings.filter(b=>defense(b)&&!b.kit).length,custom:R.buildings.filter(b=>defense(b)&&b.kit).length,mountSlots:R.buildings.reduce((a,b)=>a+FusionLab.mounted(b).length,0),customSlots:R.buildings.reduce((a,b)=>a+(b.kit?kitGuns(b.kit).length:0),0),map:FIELD_INDEX,pressure,recipes,defenses:R.buildings.filter(defense).map(b=>({id:b.id,k:b.k,lv:b.lv,x:b.x,y:b.y,guns:b.kit?kitGuns(b.kit):FusionLab.mounted(b),custom:!!b.kit}))};
  if(r.initial.bunkers!==6||R.nestGuards.groups?.length!==6||R.nestGuards.groups.reduce((a,g)=>a+g.housing,0)!==(r.bodyStress?r.guardRoster.length:120))throw Error('Bunker distribution incomplete');
  if(r.initial.ordinary!==33||r.initial.custom!==3||r.initial.mountSlots!==62||r.initial.customSlots!==12)throw Error('36 tower fixture incomplete');
  if(r.march){if(FIELD_INDEX!==r.march.map)throw Error('Wrong march field');const m=CUR;const u=LANDING_U+4;centerCamera(34,{x:(MAP+u)/2,y:(MAP-u)/2});r.initial.mapSize=m.size;r.initial.nodeLayout=r.nodeLayout;}else overview();return r.initial;
 }
// QA-only player-like wave policy; never changes army capacity or gameplay.
 function wavePolicy(kind){
  if(kind==='normal')return {initial:120,limit:150,chunk:30,interval:7};
  if(kind==='heavy')return {initial:180,limit:280,chunk:80,interval:5};
  throw Error('Unknown wave tier '+kind);
 }
 function nextWave(policy,alive,queues,allyUsed,turn){
  const room=Math.max(0,policy.limit-alive);
  if(!allyUsed&&turn>=2)return room>=80?{ally:true,count:80}:null;
  // After ground vanguard, prefer air first then alternate the remaining reserve.
  const preferred=turn%2===0?1:0;
  for(const i of [preferred,1-preferred]){
    const count=Math.min(room,policy.chunk,queues[i]||0);
    if(count>0)return {index:i,count};
  }
  if(!allyUsed&&room>=80)return {ally:true,count:80};
  return null;
 }
 function deployAll(){
  let r=state,targets=R.buildings.filter(defense),h=center(R.headquarters),start=performance.now();
  const waveKind=r.march?.wave||null,plans=[];
  const wave=waveKind?{kind:waveKind,policy:wavePolicy(waveKind),turn:0,next:0,contact:false,events:[],frames:{normal:[],heavy:[],other:[]},contactFrames:{normal:[],heavy:[],other:[]},alive:0}:null;
  r.wave=wave;
  for(const d of r.designs){
   R.pick=d.key;
   const pts=[];
   const permitted=(x,y)=>{
    if(!r.march||landingTile(CUR,x,y))return true;
    if(!d.wet||!onWater(x,y))return false;
    for(let i=0;i<16;i++){const a=i*.3927,rr=i%2?3.5:1.8,X=x+Math.cos(a)*rr,Y=y+Math.sin(a)*rr;if(X>.3&&Y>.3&&X<MAP-.3&&Y<MAP-.3&&!terrainBlocks(X,Y)&&landingTile(CUR,X,Y))return true;}
    return false;
   };
   for(let y=.5;y<MAP;y++)for(let x=.5;x<MAP;x++)if(onWater(x,y)===d.wet&&permitted(x,y)&&canDeploy(x,y))pts.push({x,y});
   if(r.march&&d.wet&&!pts.length&&r.march.map!==9){for(let y=.5;y<MAP;y++)for(let x=.5;x<MAP;x++)if(!onWater(x,y)&&permitted(x,y)&&canDeploy(x,y))pts.push({x,y});}

   if(!pts.length)throw Error('No legal '+(d.wet?'water':'dry')+' landing for '+d.key);if(r.march)r.marchMeasure.initialLanding.push({key:d.key,wet:pts.some(p=>onWater(p.x,p.y)),cells:pts.length,startingStripOnly:true});
   const preferred=r.pressure?[center(R.nestGuards.nest),...targets.map(center)]:[h],used=new Set();
   const ordered=preferred.map(c=>pts.slice().sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y)));
   plans.push({d,ordered,used,done:0});
  }
  function drop(plan,count){
    const d=plan.d;R.pick=d.key;
    for(let j=0;j<count;j++){
      const i=plan.done,list=plan.ordered[i%plan.ordered.length];
      const p=wave?(list.find(p=>!plan.used.has(p.x+','+p.y)&&canDeploy(p.x,p.y))||list.find(p=>canDeploy(p.x,p.y))):(list.find(p=>!plan.used.has(p.x+','+p.y))||list[i%Math.min(12,list.length)]);
      if(!p)throw Error('No legal reinforcement cell '+d.key);
      plan.used.add(p.x+','+p.y);if(!deploy(p.x,p.y))throw Error('Real deployment failed '+d.key+' '+i);
      plan.done++;
    }
  }
  if(wave){if(plans.length!==2||plans[0].d.air||!plans[1].d.air)throw Error('Waves require land and air roster');drop(plans[0],wave.policy.initial);wave.events.push({time:R.aidClock,kind:'ground-vanguard',count:wave.policy.initial,unitMaxHp:R.troops.find(t=>t.side==='duck'&&!t.dead)?.max});wave.alive=wave.policy.initial;wave.next=R.aidClock+wave.policy.interval;}
  else for(const p of plans)drop(p,p.d.count);
  r.deployMs=performance.now()-start;
  const total=r.designs.reduce((a,b)=>a+b.count,0);if(R.deployed!==(wave?wave.policy.initial:total))throw Error('Incorrect real deployment '+R.deployed);
  let allies=[];
  if(r.bodyStress){
   if(r.march?.support80&&!wave){const pts=[];for(let y=.5;y<MAP;y++)for(let x=.5;x<MAP;x++)if(!onWater(x,y)&&landingTile(CUR,x,y)&&canDeploy(x,y))pts.push({x,y});pts.sort((a,b)=>Math.hypot(a.x-h.x,a.y-h.y)-Math.hypot(b.x-h.x,b.y-h.y));if(!pts.length||!deployAlly(pts[0].x,pts[0].y))throw Error('80 clan troops did not deploy');allies=R.troops.filter(t=>t.ally);if(allies.length!==80||!R.allyUsed)throw Error('80 clan bodies missing');}
   // Force all six shelters to respond at t=0 using temporary proximity probes.
   // The probes are never added to R.troops or counted as attackers; actual original nestGuardTick creates every real defender.
   const oldDucks=R.ducks;
   try{R.ducks=R.nestGuards.groups.map(g=>center(g.nest));nestGuardTick();}finally{R.ducks=oldDucks;}
   if(R.troops.filter(t=>t.guardUnit&&!t.dead).length!==r.guardRoster.length||!R.nestGuards.groups.every(g=>g.out))throw Error('Actual defenders did not spawn');
   if(R.troops.filter(t=>t.side==='duck'&&!t.dead).length!==(wave?wave.policy.initial:total)+allies.length||R.deployed!==(wave?wave.policy.initial:total)+allies.length)throw Error('Actual attackers did not deploy');
   r.peak.guardLiving=r.guardRoster.length;
  }else{
  // Deploy the real reinforcement group on one normal dry landing point.
  const c=r.pressure?center(R.nestGuards.nest):h,pts=[];
  for(let y=.5;y<MAP;y++)for(let x=.5;x<MAP;x++)if(!onWater(x,y)&&(!r.march||landingTile(CUR,x,y))&&canDeploy(x,y))pts.push({x,y});
  pts.sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y));
  if(!pts.length||!deployAlly(pts[0].x,pts[0].y)||!R.allyUsed||R.deployed!==total+r.allyRoster.length)throw Error('Real allied deployment failed');
  allies=R.troops.filter(t=>t.ally);if(allies.length!==r.allyRoster.length||allies.reduce((a,t)=>a+U[t.kind].space,0)!==120)throw Error('Allied deployment housing mismatch');

  }
  r.allyUnits=allies;r.ownUnits=R.troops.filter(t=>t.side==='duck'&&!t.ally);
  r.movement={};for(const d of r.designs)r.movement[d.key]={deployed:r.ownUnits.filter(t=>t.kind===d.key).length,attackers:0,flying:0,water:0,waterDistance:0,distance:0};
  for(const t of r.ownUnits)t.qa480Origin={x:t.x,y:t.y};
  r.peak.living=(wave?wave.policy.initial:total)+allies.length;
  if(r.bodyStress&&R.troops.filter(t=>!t.dead).length!==(wave?wave.policy.initial:total)+allies.length+r.guardRoster.length)throw Error('Expected all live troop bodies at start');
  function sendReserve(living){
    if(!wave||R.over)return;
    if(R.tacToastTrace?.launched>0||r.active>0||living.some(t=>t.hp<t.max&&t.max>0))wave.contact=true;
    if(R.aidClock<wave.next||(!wave.contact&&R.aidClock<wave.policy.interval*2&&living.length>0))return;
    const action=nextWave(wave.policy,living.length,plans.map(p=>p.d.count-p.done),R.allyUsed,wave.turn);
    if(!action)return;
    if(action.ally){
      const pts=[];for(let y=.5;y<MAP;y++)for(let x=.5;x<MAP;x++)if(!onWater(x,y)&&landingTile(CUR,x,y)&&canDeploy(x,y))pts.push({x,y});
      pts.sort((a,b)=>Math.hypot(a.x-h.x,a.y-h.y)-Math.hypot(b.x-h.x,b.y-h.y));
      if(!pts.length||!deployAlly(pts[0].x,pts[0].y))throw Error('Wave clan deployment failed');
      r.allyUnits=R.troops.filter(t=>t.ally);if(r.allyUnits.length!==80)throw Error('Wave clan body count');
    }else{
      const p=plans[action.index];drop(p,action.count);
      for(const t of R.troops){if(t.side==='duck'&&!t.ally&&!t.qa480Origin){t.qa480Origin={x:t.x,y:t.y};r.ownUnits.push(t);}}
      r.movement[p.d.key].deployed=p.done;
    }
    wave.events.push({time:R.aidClock,kind:action.ally?'clan':plans[action.index].d.type,count:action.count,aliveBefore:living.length,aliveAfter:living.length+action.count,afterContact:wave.contact});
    wave.turn++;wave.next=R.aidClock+wave.policy.interval;
  }
  // QA policy only: keep the original map, roster, recipes, damage, cooldown
  // and legal landing rules. Compare with the prior speed-first run 52341991315.
  // Select visible threats and the actual wounded troop cluster; no hidden
  // artillery locations, fake HP or engine buffs are used.
  function useAid(living){
    if(!living.length||R.over||!R.tacPack.length||R.aidClock<R.tacNext)return;
    const front=living.slice().sort((a,b)=>Math.hypot(a.x-h.x,a.y-h.y)-Math.hypot(b.x-h.x,b.y-h.y)),lead=front[0];
    const threats=R.buildings.filter(b=>!b.dead&&B[b.k].kind==='defense'&&!b.veiled&&Math.hypot(center(b).x-lead.x,center(b).y-lead.y)<12)
      .sort((a,b)=>Number((r.lastFire[b.id]||0)>performance.now()-1500)-Number((r.lastFire[a.id]||0)>performance.now()-1500)||Math.hypot(center(a).x-lead.x,center(a).y-lead.y)-Math.hypot(center(b).x-lead.x,center(b).y-lead.y));
    const wounded=t=>Number.isFinite(t.max)&&t.max>0?Math.max(0,1-t.hp/t.max):0;
    const loss=living.reduce((n,t)=>n+wounded(t),0)/living.length;
    // Hold the first dose until contact instead of spending an 8s cooldown
    // on movement. An emergency heal is allowed if damage is already observed.
    if(!threats.length&&loss<.12)return;
    const first=R.tacCasts.length===0;
    function priority(s){
      if(loss>=.12&&s.p==='heal'&&!s.free)return -3;
      if(loss>=.22&&s.p==='heal')return -2;
      if(first&&s.p==='smoke')return 0;
      if(s.p==='freeze'&&threats.length)return 1;
      if(s.p==='smoke')return 2;
      if(s.p==='attack')return 3;
      if(s.p==='heal')return loss>.02?4:8;
      return 5;
    }
    const ordered=R.tacPack.slice().sort((a,b)=>priority(a)-priority(b));
    for(const slot of ordered){
      let p;
      if(slot.p==='freeze'){
        if(!threats.length)continue;
        p=center(threats[0]);
      }else{
        if(slot.p==='heal'&&loss<.02)continue;
        const radius=DuckTacticsRules.stats(slot.p,slot.rank,false).radius;
        // Maximize the useful coverage of one circle, not the number of effects.
        // This runs only when a cast is ready, not in the simulation tick.
        let best=-1;
        for(const t of front){
          let score=0;
          for(const u of living)if((u.x-t.x)**2+(u.y-t.y)**2<=radius**2)score+=slot.p==='heal'?wounded(u):1;
          if(score>best){p=t;best=score;}
        }
      }
      if(!p)continue;
      const before=R.tacCasts.length;
      R.aidPick=slot.key;releaseAid(p.x,p.y);
      if(R.tacCasts.length>before){
        (r.aidPolicyTrace||(r.aidPolicyTrace=[])).push({p:slot.p,loss,alive:living.length,visibleThreats:threats.length,time:R.aidClock});
        break;
      }
      R.aidPick=null;
    }
  }
  let prev=performance.now(),prevCheck=0,previousFollow=0,previousTimeline=0,anchor=null;
  if(r.march){const m=r.ownUnits.reduce((a,t)=>({x:a.x+t.x/r.ownUnits.length,y:a.y+t.y/r.ownUnits.length}),{x:0,y:0});centerCamera(34,m);anchor=m;dirty=true;}
  function observe(now){
   const f=now-prev;prev=now;if(f>0){r.frames.push(f);if(wave){const n=wave.alive,band=n>=100&&n<=150?'normal':n>=200&&n<=300?'heavy':'other';wave.frames[band].push(f);if(r.active>0)wave.contactFrames[band].push(f);}}
   if(now-prevCheck>100){const qaStart=performance.now();prevCheck=now;let living=R.troops.filter(t=>t.side==='duck'&&!t.dead);sendReserve(living);living=R.troops.filter(t=>t.side==='duck'&&!t.dead);if(wave){wave.alive=living.length;r.peak.living=Math.max(r.peak.living,living.length);}useAid(living);
    r.active=Object.values(r.lastFire).filter(x=>now-x<1000).length;
    r.peak.activeTowers=Math.max(r.peak.activeTowers,r.active);r.peak.guardLiving=Math.max(r.peak.guardLiving,R.troops.filter(t=>t.guardUnit&&!t.dead).length);
    r.peak.shots=Math.max(r.peak.shots,R.shots.length);r.peak.fx=Math.max(r.peak.fx,R.fx.length);
    r.peak.attacking=Math.max(r.peak.attacking,living.filter(t=>t.atk>0).length);
    r.peak.allyAttacking=Math.max(r.peak.allyAttacking||0,r.allyUnits.filter(t=>t.atk>0).length);
    if(r.march){
     const m=r.marchMeasure;m.activeSum+=r.active;m.activeSamples++;if(r.active>0){m.contactSamples++;m.contactActiveSum+=r.active;}
     if(living.length&&now-previousFollow>900){
       previousFollow=now;const ordered=living.slice().sort((a,b)=>Math.hypot(a.x-h.x,a.y-h.y)-Math.hypot(b.x-h.x,b.y-h.y)),front=ordered.slice(0,Math.max(1,Math.ceil(ordered.length/3)));
       const at=front.reduce((a,t)=>({x:a.x+t.x/front.length,y:a.y+t.y/front.length}),{x:0,y:0});
       if(!anchor||Math.hypot(at.x-anchor.x,at.y-anchor.y)>3){centerCamera(34,at);anchor=at;m.cameraMoves++;dirty=true;}
     }
     if(now-previousTimeline>2000){previousTimeline=now;m.timeline.push({timeRemaining:R.time,living:living.length,activeTowers:r.active,visible:r.drawCount,destroyed:R.buildings.filter(b=>b.dead).length,front:anchor});}
    }
    for(const [key,q] of Object.entries(r.movement)){
      const units=r.ownUnits.filter(t=>t.kind===key);
      q.attackers=Math.max(q.attackers,units.filter(t=>t.atk>0).length);
      q.flying=Math.max(q.flying,units.filter(t=>!t.dead&&flies(t)&&airAlt(t)>0).length);
      q.water=Math.max(q.water,units.filter(t=>!t.dead&&t.swim&&onWater(t.x,t.y)).length);
      for(const t of units){const dist=Math.hypot(t.x-t.qa480Origin.x,t.y-t.qa480Origin.y);q.distance=Math.max(q.distance,dist);if(t.swim&&onWater(t.x,t.y))q.waterDistance=Math.max(q.waterDistance,dist);}
    }
    const elapsed=performance.now()-qaStart,pr=r.profile.qaObserve||(r.profile.qaObserve={calls:0,samples:0,ms:0,max:0,sampleEvery:1});pr.calls++;pr.samples++;pr.ms+=elapsed;pr.max=Math.max(pr.max,elapsed);
   }
   if(r.active>=10&&f>0)r.heavyFrames.push(f);if(r.march&&r.active>0&&f>0)r.contactFrames.push(f);
   if(!R.over&&R===r.raid)requestAnimationFrame(observe);
  }
  requestAnimationFrame(observe);return stats();
 }
 
 const baseScene=drawScene,baseGround=drawGround;
 function normalLayer(fn,target){return function(){const r=state;if(!r||!r.gpu||ctx!==r.gpu.proxy)return fn.apply(this,arguments);
   const old=ctx;ctx=target==='ground'?r.nativeCtx:r.gpu.overlay;
   try{ctx.setTransform(view.dpr,0,0,view.dpr,0,0);return fn.apply(this,arguments);}finally{ctx=old;r.gpu.invalidateTransform();}
 };}
 drawGround=normalLayer(baseGround,'ground');
 // The fog belongs behind sprites, not on the effect overlay in the GPU trial.
 if(typeof paintRaidFog==='function')paintRaidFog=normalLayer(paintRaidFog,'ground');
 drawFieldMarks=normalLayer(drawFieldMarks,'ground');drawPuddles=normalLayer(drawPuddles,'ground');drawAidZones=normalLayer(drawAidZones,'ground');
 drawShot=normalLayer(drawShot,'overlay');drawFx=normalLayer(drawFx,'overlay');
 drawSmoke=normalLayer(drawSmoke,'overlay');drawKingStream=normalLayer(drawKingStream,'overlay');drawParts=normalLayer(drawParts,'overlay');
 const bakedMaker=battleMaker;
 battleMaker=function(a,index,k){
   const r=state;if(!r||!r.gpu||ctx!==r.gpu.proxy||r.gpu.failed)return bakedMaker.apply(this,arguments);
   // Use the original fused, immutable per-pose canvas cache, rather than issuing a sprite per equipment part.
   // The immutable fused pose cache checks asset readiness only on misses.
   r.gpu.stats.bakedPoses=(r.gpu.stats.bakedPoses||0)+1;return bakedMaker.apply(this,arguments);
 };
 drawScene=function(){
   const r=state;if(!r||r.mapMode!=='webgl'||R!==r.raid||screen!=='raid'||R.over){
     if(r&&r.gpu){if(screen!=='raid'||R!==r.raid){r.gpu.destroy();r.gpu=null;}else r.gpu.hide();}
     return baseScene.apply(this,arguments);
   }
   if(!r.gpu&&!r.gpuInitError){
     try{r.gpu=DuckSpriteBatch.create(canvas);}catch(e){r.gpuInitError=String(e);}
   }
   crowdRaster(r);if(!r.gpu||!timed('gpuBegin',r.gpu.begin,r.gpu,[]))return baseScene.apply(this,arguments);
   const native=ctx;r.nativeCtx=native;ctx=r.gpu.proxy;
   try{return baseScene.apply(this,arguments);}finally{ctx=native;timed('gpuEnd',r.gpu.end,r.gpu,[]);}
 };
 window.QA480={open,loadArmor,deployAll,overview,focus,stats,progress,idleProbe};

})();


