/* LAB4 offline assault: legal deployments, original pathfinding, target choice, actual damage, casualties and battle end. */
(async()=>{
 const controls=id=>document.getElementById(id), metric=controls('lab-metrics');
 const message=controls('lab-message'),surface=controls('lab-map-input');
 // The normal game's dialog top layer can capture touches even when CSS
 // hides it. LAB is not a real game session: never open production dialogs.
 function isolateUI(){
   for(const d of document.querySelectorAll('dialog[open]'))try{d.close()}catch(_){d.removeAttribute('open')}
   document.documentElement.classList.remove('language-reentry');
   for(const el of document.body.children){
     if(!['world','hybrid-world','lab-controls','lab-map-input'].includes(el.id)&&!['SCRIPT','STYLE','TEMPLATE'].includes(el.tagName))el.inert=true;
   }
 }
 isolateUI();
 if(window.HTMLDialogElement)HTMLDialogElement.prototype.showModal=function(){};

 let engine={overlay:HybridLab.makeOverlay(),live:null,atlas:null,tris:{},device:'Canvas2D'},labMode='original',nUnits=300,panMode='static',groups=null,drawCount=0,stats={},clock=2000000000000,baseCam=null,gen=0;
 const hud=controls('lab-hud'),drawer=controls('lab-drawer'),toggle=controls('lab-toggle');
 function drawerOpen(open){drawer.classList.toggle('open',open);drawer.inert=!open;drawer.setAttribute('aria-hidden',String(!open));toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'✕':'☰'}
 toggle.onclick=()=>drawerOpen(!drawer.classList.contains('open'));drawerOpen(false);
 const label=()=>({original:'2D',atlas:'2.5D',live:'3D'}[labMode]);
 let fxMode='full',shotGraphics=null,combat=null;
 const customModels={maker:'popcorn',maker2:'popcorn',maker3:'popcorn'};
 // Max-projectile native kit: popcorn is 5 per volley per duck; fire-rate clothing.
 // Towers use all four sockets, highest unique shot counts (6+5+2+2).
 const blueprints={maker:[32,35,16,23],maker2:[32,35,16,23],maker3:[32,35,16,23]};
 const towerKit=[1,0,19,23,22,3];
 const N_TOWERS=149;
 function combatState(){
   return combat?{duckShooters:combat.ducks.size,towerShooters:combat.towers.size,peakDuckShooters:combat.peakD,peakTowerShooters:combat.peakT,
      duckShots:combat.duckShots,towerShots:combat.towerShots,peakShots:combat.peakShots,duckHits:combat.duckHits,towerHits:combat.towerHits,
      firstDuckShooters:combat.firstD,firstTowerShooters:combat.firstT,firstShots:combat.firstShots,ticks:combat.ticks,
      elapsed:combat.ticks*.05,moved:combat.moved.size,march:combat.march.size,retarget:combat.retarget.size,turned:combat.turned.size,
      ducksLost:combat.deadD.size,towersLost:combat.deadT.size,wallsLost:combat.deadW.size,alive: R.troops.filter(t=>t.side==='duck'&&!t.dead).length,
      aliveTowers:N_TOWERS-combat.deadT.size,over:!!R.over,pct:R.pct||0,hqDead:!!R.headquarters.dead,simRate:combat.simRate||0,launched:R.deployed}:null
 }
 function showStats(fps){
   const c=combatState();if(!c)return;
   hud.textContent=label()+' · '+c.alive+'/'+nUnits+' เป็ด · '+Math.floor(c.elapsed)+'s · '+(fps==null?'…':fps+' FPS')+(c.over?' · จบศึก':'');
   metric.textContent='เดินเข้ารบ '+c.moved+'/'+nUnits+' · ยิง '+c.duckShooters+'/'+nUnits+' · ป้อมยิง '+c.towerShooters+'/'+N_TOWERS+'\nทหารเสีย '+c.ducksLost+' · ป้อมพัง '+c.towersLost+' · กำแพงพัง '+c.wallsLost+'\nกระสุน '+(c.duckShots+c.towerShots).toLocaleString()+' · เป้าถูกโจมตี '+(c.duckHits+c.towerHits).toLocaleString()+'\nความเร็วจำลอง '+(c.simRate?c.simRate.toFixed(2)+'×':'—')+(c.over?' · จบศึก':'')+(fps==null?'':' · '+fps+' FPS');
 }

 const touchPoints=new Map();let comparing=false,manual=null,livePromise=null,atlasPromise=null;
 const defaultHelp='ป้อม 149 × 4 อาวุธ • กำแพง 400 • ป๊อปคอร์น 5 ลูก/ชุด • รบจริงจนจบศึก';
 function say(t){message.textContent=t||defaultHelp}
 function clearCameraFrame(){cameraFrame=null;canvas.style.transform='';engine.overlay.style.transform=''}
 function resetTouch(){touchPoints.clear();manual=null;gesture=null;clearCameraFrame()}
 function timeout(p,ms,label){let timer;return Promise.race([p,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error(label)),ms))]).finally(()=>clearTimeout(timer))}
 async function ensure(mode){
   if(mode==='atlas'&&!engine.atlas){
     if(!atlasPromise)atlasPromise=timeout(HybridLab.loadAtlas(),12000,'โหลดภาพ 2.5D ไม่สำเร็จ').then(a=>engine.atlas=a).catch(e=>{atlasPromise=null;throw e});
     await atlasPromise;
   }
   if(mode==='live'&&!engine.live){
     if(!livePromise)livePromise=timeout(HybridLab.createLive(engine.overlay),18000,'โหลด 3D นานเกินไป').then(a=>Object.assign(engine,a)).catch(e=>{livePromise=null;throw e});
     await livePromise;
   }
 }
 function available(){return {x:cam.x,y:cam.y,s:cam.s,mode:labMode,count:nUnits,pan:panMode,ready:!!baseCam,comparing,combat:combatState(),fxMode,drawer:drawer.classList.contains('open')}}
 function ownCamera(){if(panMode==='pan'){panMode='static';controls('lab-pan').value='static';clearCameraFrame()}}
 function focusZoom(scale,x=view.w/2,y=view.h/2){
   if(!baseCam||comparing)return;
   ownCamera();const a=toWorld(x,y);cam.s=clamp(scale,8,100);
   const p=toScreen(a.x,a.y);cam.x+=x-p.x;cam.y+=y-p.y;clearCameraFrame();
 }
 function pointBase(){
   const ps=[...touchPoints.values()];
   if(ps.length===1){manual={type:'drag',x:ps[0].x,y:ps[0].y,cx:cam.x,cy:cam.y};gesture={pinch:false,moved:true,cx:cam.x,cy:cam.y}}
   else if(ps.length>=2){const x=(ps[0].x+ps[1].x)/2,y=(ps[0].y+ps[1].y)/2;manual={type:'pinch',w:toWorld(x,y),s:cam.s,dist:Math.max(1,Math.hypot(ps[0].x-ps[1].x,ps[0].y-ps[1].y))};gesture={pinch:true,moved:true}}
   else {manual=null;gesture=null;clearCameraFrame()}
 }
 surface.addEventListener('pointerdown',e=>{drawerOpen(false);if(comparing||!baseCam)return;e.preventDefault();ownCamera();try{surface.setPointerCapture(e.pointerId)}catch(_){}touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});pointBase()});
 surface.addEventListener('pointermove',e=>{
   if(comparing||!touchPoints.has(e.pointerId)||!manual)return;e.preventDefault();
   touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});
   const ps=[...touchPoints.values()];
   if(manual.type==='drag'&&ps.length===1){cam.x=manual.cx+ps[0].x-manual.x;cam.y=manual.cy+ps[0].y-manual.y}
   else if(manual.type==='pinch'&&ps.length>=2){
     const x=(ps[0].x+ps[1].x)/2,y=(ps[0].y+ps[1].y)/2;
     cam.s=clamp(manual.s*Math.hypot(ps[0].x-ps[1].x,ps[0].y-ps[1].y)/manual.dist,8,100);
     const p=toScreen(manual.w.x,manual.w.y);cam.x+=x-p.x;cam.y+=y-p.y;
   }
 });
 function release(e){if(touchPoints.delete(e.pointerId))pointBase()}
 for(const name of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(name,release);
 window.addEventListener('blur',resetTouch);
 surface.addEventListener('wheel',e=>{e.preventDefault();focusZoom(cam.s*(e.deltaY<0?1.15:.87),e.clientX,e.clientY)},{passive:false});
 controls('lab-zoom-in').onclick=()=>focusZoom(cam.s*1.25);
 controls('lab-zoom-out').onclick=()=>focusZoom(cam.s/1.25);
 controls('lab-center').onclick=()=>{if(!comparing&&baseCam){ownCamera();resetTouch();Object.assign(cam,baseCam)}};

 const originalTroop=drawTroop,originalBuilding=drawBuilding,originalScene=drawScene,originalShot=drawShot,originalVolley=kitVolley,originalDamage=damage;
 // Count ACTUAL game-engine volleys and hit processing, not decorative FX.
 kitVolley=function(from,target,id,power,side){
   const prev=R.shots.length;const out=originalVolley.apply(this,arguments);if(!combat)return out;
   const launched=R.shots.length-prev;if(launched>0){
     if(from.k&&from.kit){combat.towers.add(from.id);combat.tickT.add(from.id);combat.towerShots+=launched}
     else if(customModels[from.kind]){combat.ducks.add(from.commandId);combat.tickD.add(from.commandId);combat.duckShots+=launched}
   }return out;
 };
 damage=function(target,amount,from){const prev=target.hp;const out=originalDamage.apply(this,arguments);
   if(combat&&from&&target.hp<prev){if(from.kit)combat.towerHits++;else if(customModels[from.kind])combat.duckHits++;if(target.dead){if(target.k==='wall')combat.deadW.add(target.id);else if(target.kit)combat.deadT.add(target.id);else if(target.side==='duck')combat.deadD.add(target.commandId)}}return out};
 // Reduced-graphics option only changes shot drawing, never shot simulation.
 const shotColors={3:'#f8a55b',19:'#d9c8a2',21:'#ffbc34',22:'#e6f1f8',23:'#ffed83',27:'#ff7744',29:'#fff3bc'};
 drawShot=function(s){
   if(fxMode!=='lite'||!shotGraphics||!s.kit)return originalShot(s);
   if(s.t<0)return;
   const p=toScreen(s.x,s.y,s.z),r=toScreen(s.fx,s.fy,s.fz),pad=12;
   if(p.x<-pad||p.y<-pad||p.x>view.w+pad||p.y>view.h+pad)return;
   const color=shotColors[s.kit]||'#fff2b2',dx=p.x-r.x,dy=p.y-r.y,l=Math.hypot(dx,dy)||1,k=Math.min(1,Math.max(4,cam.s*.25)/l);
   (shotGraphics[color]||(shotGraphics[color]=[])).push(p.x-dx*k,p.y-dy*k,p.x,p.y);
 };
 function drawLiteShots(){
   if(!shotGraphics)return;ctx.save();ctx.lineWidth=Math.max(1.3,cam.s*.09);ctx.lineCap='round';
   for(const [color,lines] of Object.entries(shotGraphics)){ctx.strokeStyle=color;ctx.beginPath();for(let i=0;i<lines.length;i+=4){ctx.moveTo(lines[i],lines[i+1]);ctx.lineTo(lines[i+2],lines[i+3])}ctx.stroke()}
   ctx.restore();shotGraphics=null;
 }

 const realRandom=Math.random;let seed=23,visualSeed=12345;
 const random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 const q=(x,p)=>{const a=x.slice().sort((a,b)=>a-b);return a[Math.min(a.length-1,Math.ceil(a.length*p)-1)]||0};
 const mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
 // No access to real saves, services, ads, or live game state.
 writeSave=()=>true;saveRaidProgress=()=>{};buzz=()=>{};sfx=()=>{};heroCaption=()=>{};pointTaken=()=>{};now=()=>clock;Math.random=random;
 // End locally. No server verdict, reward, account or production game writes.
 endRaid=function(){if(R&&!R.over){R.over=true;R.finishedAt=clock;}};
 function smallHp(x,y,z,hp,color){
   const p=toScreen(x,y,z),w=Math.max(7,Math.min(25,cam.s*.95)),h=cam.s<20?2:3;
   ctx.fillStyle='#26352bd0';ctx.fillRect(p.x-w/2-1,p.y-1,w+2,h+2);ctx.fillStyle=color;ctx.fillRect(p.x-w/2,p.y,w*Math.max(0,hp),h);
 }
 function modelKey(kind){const scale=cam.s;return kind+'-'+(scale>=38?'high':scale>=20?'low':'tiny')}
 function model(kind,p,scale,yaw,bob=0,flash=0){
   const margin=scale*(kind==='hq'?4:kind==='tower'?3:2);
   if(p.x<-margin||p.x>view.w+margin||p.y<-margin||p.y>view.h+margin)return;
   if(labMode==='live'){
     const k=modelKey(kind);(groups[k]||(groups[k]=[])).push(p.x,p.y,scale,yaw,bob,flash);
   }else{
     const a=engine.atlas[kind],cell=a.cell,sc=scale/a.scale,dir=((Math.round(yaw/(Math.PI/4))%8)+8)%8;
     ctx.drawImage(a.sheet,dir*cell,0,cell,cell,p.x-cell*.5*sc,p.y-cell*.68*sc-bob*scale,cell*sc,cell*sc);
     stats.atlasDraws=(stats.atlasDraws||0)+1;
   }
 }
 drawTroop=function(t,p){
   if(labMode==='original'||!engine||!groups||t.side!=='duck'||t.dead||!customModels[t.kind])return originalTroop(t,p);
   p=p||toScreen(t.x,t.y);
   if(p.x<-cam.s*2||p.x>view.w+cam.s*2||p.y<-cam.s||p.y>view.h+cam.s*3)return;
   const u=U[t.kind],alt=airAlt(t),s=cam.s*Math.max(.9,u.h);
   const rw=.32*cam.s*Math.min(u.h,1.6);
   ctx.globalAlpha=.28;ctx.drawImage(shadowImg(),p.x-rw,p.y-rw*.5,rw*2,rw);ctx.globalAlpha=1;
   if(t.moving)wetDuckStep(t,now());
   const face=t.face===undefined?Math.PI/2:t.face,age=clock-(t.atk||0),kick=age>=0&&age<260?(1-age/260)*.26:0;
   const recoiled=toScreen(t.x-Math.cos(face)*kick,t.y-Math.sin(face)*kick);
   const bob=(t.moving?.10*Math.abs(Math.sin((t.walk||0)*11)):.015*Math.sin(now()/260+t.x))+kick*.65;
   model(customModels[t.kind],{x:recoiled.x,y:recoiled.y-alt*ZUP*cam.s},s,face,bob,Math.max(0,1-(clock-(t.hitAt||0))/160));
   if(t.hp<t.max&&(cam.s>=20||clock-(t.hitAt||0)<1300))smallHp(t.x,t.y,u.h*1.45+alt,t.hp/t.max,'#7be36a');
   stats.models=(stats.models||0)+1;
 };
 drawBuilding=function(b,sc){
   if(labMode==='original'||!engine||!groups||b.dead||(!b.kit&&b.k!=='hq'))return originalBuilding(b,sc);
   const d=B[b.k],p=toScreen(b.x+d.size/2,b.y+d.size/2);
   const kick=b.fire&&clock-b.fire<180?Math.max(0,1-(clock-b.fire)/180)*.045:0;
   model(b.k==='hq'?'hq':'tower',p,cam.s,b.k==='hq'?0:(b.aim||.785),kick,Math.max(0,1-(clock-(b.hitAt||0))/160));
   if(b.hp<b.max&&(cam.s>=20||clock-(b.hitAt||0)<1300))smallHp(b.x+d.size/2,b.y+d.size/2,1.9,b.hp/b.max,'#f0b45c');
   if(b.max&&b.hp<b.max*.5)smoke(center(b),b);
   stats.models=(stats.models||0)+1;
 };
 drawScene=function(dt,terrainScale){
   drawCount++;stats={models:0,atlasDraws:0};groups={};shotGraphics=fxMode==='lite'?{}:null;
   originalScene(dt,terrainScale);drawLiteShots();
   if(labMode==='live'&&engine){
      const typed=Object.fromEntries(Object.entries(groups).map(([k,data])=>[k,new Float32Array(data)]));
      engine.live.render(typed,view.w,view.h,view.dpr);
      Object.assign(stats,engine.live.stats);
   }
   groups=null;
 };
 function setup(count,mode,pan){
   if(![100,200,300].includes(count))throw Error('Invalid troop count');
   seed=23;visualSeed=12345;clock=2000000000000;labMode=mode;nUnits=count;panMode=pan;drawCount=0;stats={};
   combat={ducks:new Set(),towers:new Set(),tickD:new Set(),tickT:new Set(),duckShots:0,towerShots:0,duckHits:0,towerHits:0,peakD:0,peakT:0,peakShots:0,firstD:0,firstT:0,firstShots:0,ticks:0,moved:new Set(),march:new Set(),turned:new Set(),retarget:new Set(),deadD:new Set(),deadT:new Set(),deadW:new Set(),origins:new Map(),aims:new Map(),targets:new Map()};
   D=migrateSave(newGame());setField(1);D.field.cur=1;D.tut=99;D.builders=7;D.buildings=[];screen='home';quality='high';
   resetTouch();engine.overlay.style.display=mode==='live'?'block':'none';fit();
   // Reserve the legal land footprint and firing lanes. 149 towers occupy a
   // central 3-tile grid with a free lane beside each 2x2 tower.
   const occ=new Uint8Array(MAP*MAP),mx=MAP/2,my=MAP/2,sites=[];
   const free=(x,y,w,h)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(terrainBlocks(i+.5,j+.5)||occ[j*MAP+i])return false;return true};
   const reserve=(x,y,w,h)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)occ[j*MAP+i]=1};
   const add=(k,x,y,lv=15)=>{let b={id:D.next++,x,y,k,lv};D.buildings.push(b);return b};
   const HQ=B.hq.size;
   for(let y=2;y<MAP-HQ-1;y++)for(let x=2;x<MAP-HQ-1;x++)if(free(x,y,HQ,HQ))sites.push({x,y,d:(x+HQ/2-mx)**2+(y+HQ/2-my)**2});
   sites.sort((a,b)=>a.d-b.d||a.y-b.y||a.x-b.x);const home=sites[0];if(!home)throw Error('No HQ site');add('hq',home.x,home.y,25);reserve(home.x,home.y,HQ,HQ);
   const neutral=POINTS.filter((p,i)=>[0,1,3,5].includes(i));
   const neutralNear=(x,y,r)=>neutral.some(p=>Math.hypot(x-p.x,y-p.y)<r);
   const candidates=[];
   for(let y=2;y<MAP-4;y+=3)for(let x=2;x<MAP-4;x+=3)if(x-y>LANDING_U+3&&!neutralNear(x+1,y+1,7)&&free(x,y,3,3))candidates.push({x,y,d:(x+1.5-mx)**2+(y+1.5-my)**2});
   candidates.sort((a,b)=>a.d-b.d||a.y-b.y||a.x-b.x);
   if(candidates.length<N_TOWERS)throw Error('Only '+candidates.length+' valid tower sites');
   for(const {x,y} of candidates.slice(0,N_TOWERS)){const b=add('slingshot',x,y,1+((x+y)%4));b.kit=(D.buildings.length%5===0?[1,0,19,23,29,27]:towerKit).slice();b.powerLv=1;b.rangeLv=1;reserve(x,y,3,3)}
   const wallSites=[];for(let y=1;y<MAP-1;y++)for(let x=1;x<MAP-1;x++)if(x-y>LANDING_U+3&&!neutralNear(x+.5,y+.5,5.7)&&free(x,y,1,1))wallSites.push({x,y,d:(x-mx)**2+(y-my)**2});
   wallSites.sort((a,b)=>a.d-b.d||a.y-b.y||a.x-b.x);
   if(wallSites.length<400)throw Error('Missing wall sites');
   for(const {x,y} of wallSites.slice(0,400))add('wall',x,y);
   if(D.buildings.length!==550||hqLv()!==25)throw Error('Bad base fixture');
   screen='raid';const kinds=Object.keys(blueprints),army=Object.fromEntries(kinds.map((k,i)=>[k,Math.floor(count/3)+(i<count%3?1:0)]));
   startRaid(1,{buildings:D.buildings,army,makers:blueprints,studioLevel:11,fitnessVersion:2,fitness:Object.fromEntries(kinds.map(k=>[k,3])),seed:123,cats:[],heroes:{},loot:{honey:0,veggie:0,syrup:0},startedAt:clock,localDeadline:Date.now()+3600000,specVersion:1});
   const towers=R.buildings.filter(b=>b.kit);
   if(towers.length!==N_TOWERS||kinds.some(k=>!R.makers[k]))throw Error('Custom kit setup failed');
   // Every duck uses actual deploy(), legal meadow tiles, finite native HP.
   // Select distinct landing positions beyond attacking range near the base.
   const groups=neutral.map(()=>[]).concat([[]]);const gp=grid();
   for(let y=.5;y<MAP-.4;y+=.48)for(let x=.5;x<MAP-.4;x+=.48){
     const idx=neutral.findIndex(p=>Math.hypot(x-p.x,y-p.y)<POINT_RADIUS);
     if(idx<0&&x-y>=LANDING_U||terrainBlocks(x,y)||gp[Math.floor(y)*MAP+Math.floor(x)]||!canDeploy(x,y))continue;
     let near=Infinity;for(const b of towers)near=Math.min(near,rectDist(x,y,b));
     if(near>4.8)groups[idx<0?neutral.length:idx].push({x,y,near});
   }
   groups.forEach(g=>g.sort((a,b)=>a.near-b.near||a.x-b.x||a.y-b.y));
   const land=[];for(let i=0;land.length<count&&groups.some(g=>g.length>i);i++)for(const g of groups)if(g[i])land.push(g[i]);
   
   if(land.length<count)throw Error('Only '+land.length+' legal landing spots');
   for(let i=0;i<count;i++){
     const p=land[i],kind=kinds[i%3];R.pick=kind;
     if(!deploy(p.x,p.y))throw Error('Deployment failed '+i);
     const d=R.troops[R.troops.length-1];d.safeX=d.x;d.safeY=d.y;d.face=-Math.PI/4;
     combat.origins.set(d.commandId,{x:d.x,y:d.y});
   }
   for(const b of towers)combat.aims.set(b.id,b.aim);
   R.pick=null;R.time=180;crowdedRaid=true;
   tuneSceneResolution();fit();centerCamera(Math.min(13,view.h/40),{x:mx-5,y:my+5});baseCam={x:cam.x,y:cam.y,s:cam.s};
   if(pan==='pan'){gesture={cx:cam.x,cy:cam.y,moved:true,lastPan:0,pinch:false};}
   if(R.troops.length!==count||R.buildings.length!==550)throw Error('Invalid fixture');
   return {troops:R.troops.length,buildings:R.buildings.length,walls:R.buildings.filter(b=>b.k==='wall').length,towers:towers.length,dpr:view.dpr,camera:{...cam}};
 }
 // Real-time playback uses a fixed 20 Hz simulation and independent rendering.
 // The benchmark can advance the identical ticks deterministically without waiting for GPU frames.
 function simTick(){
   if(R.over)return 0;
   clock+=50;last=clock;
   combat.tickD.clear();combat.tickT.clear();
   const sim0=performance.now();advanceRaid(.05);const sim=performance.now()-sim0;
   combat.ticks++;combat.peakD=Math.max(combat.peakD,combat.tickD.size);combat.peakT=Math.max(combat.peakT,combat.tickT.size);combat.peakShots=Math.max(combat.peakShots,R.shots.length);
   if(combat.ticks===1){combat.firstD=combat.tickD.size;combat.firstT=combat.tickT.size;combat.firstShots=R.shots.length}
   for(const t of R.troops){if(t.side!=='duck')continue;const o=combat.origins.get(t.commandId);
     if(t.walk>1)combat.march.add(t.commandId);
     if(o&&Math.hypot(t.x-o.x,t.y-o.y)>1)combat.moved.add(t.commandId);
     if(t.target){const prev=combat.targets.get(t.commandId);if(prev!=null&&prev!==t.target.id)combat.retarget.add(t.commandId);combat.targets.set(t.commandId,t.target.id);}
   }
   for(const b of R.buildings)if(b.kit&&Math.abs(Math.sin(b.aim-combat.aims.get(b.id)))>.13)combat.turned.add(b.id);
   return sim;
 }
 function render(i,alpha=1,dt=.05){
   let a=performance.now();
   if(panMode==='pan'&&!manual){cam.x=baseCam.x+Math.sin(i*.055)*85;cam.y=baseCam.y+Math.sin(i*.033)*28;}
   // Draw live positions rather than a frozen camera snapshot during combat.
   R.stepTime=R.over?0:Math.max(0,Math.min(.04999,alpha*.05));clearCameraFrame();
   const savedSeed=seed;seed=visualSeed;try{draw(dt)}finally{visualSeed=seed;seed=savedSeed;R.stepTime=0;}
   return {draw:performance.now()-a,stats:{...stats},active:R.troops.filter(t=>t.side==='duck'&&!t.dead).length,visible:R.troops.filter(t=>!t.dead&&t.side==='duck'&&(()=>{const p=toScreen(t.x,t.y);return p.x>=0&&p.x<=view.w&&p.y>=0&&p.y<=view.h})()).length,shots:R.shots.length,fx:R.fx.length};
 }
 function step(i){return {sim:simTick(),...render(i)}}
 function advanceOnly(ticks){let maxMoving=0;const times=[];for(let i=0;i<ticks&&!R.over;i++){times.push(simTick());maxMoving=Math.max(maxMoving,R.troops.filter(t=>t.side==='duck'&&!t.dead&&t.moving).length)}return {combat:combatState(),maxMoving,simP95:q(times,.95),hash:hashBattle()}}
 const raf=()=>new Promise(r=>requestAnimationFrame(r));
 async function warm(count,mode,pan,token=gen){
   const check=()=>{if(token!==gen)throw Error('LAB_CANCELLED')};check();
   setup(count,'original','static');
   for(let i=0;i<3;i++)step(i);
   await Promise.race([Promise.all(Object.values(IMG).map(im=>im.decode?.().catch(()=>{}))),new Promise(r=>setTimeout(r,2000))]);check();
   setup(count,mode,pan);
   for(let i=0;i<8;i++){await raf();check();step(i);}
   await Promise.race([Promise.all(Object.values(IMG).map(im=>im.decode?.().catch(()=>{}))),new Promise(r=>setTimeout(r,2000))]);check();
   // reset to exactly same initial simulation after cache/model warm-up.
   setup(count,mode,pan);
   advanceOnly(40);await raf();check();render(40);
 }
 function hashBattle(){let h=0;for(const u of R.troops)h=(Math.imul(h,31)+Math.round((u.x*1000+u.y+u.hp)*1e5))|0;return h;}
 async function run(count,mode,pan,frames=72){
   const token=++gen;metric.textContent='กำลังเตรียม '+mode+'…';hud.textContent='กำลังวัด '+mode+'…';
   await ensure(mode);if(token!==gen)throw Error('LAB_CANCELLED');
   await warm(count,mode,pan,token);metric.textContent=mode+' • '+count+' troops';
   let times=[],draws=[],sims=[],visible=[],active=[],calls=[],tris=[],models=[],shots=0,fx=0,rd=drawCount,t=await raf();
   for(let i=0;i<frames;i++){
     const next=await raf();if(token!==gen)throw Error('LAB_CANCELLED');times.push(next-t);t=next;
     const d=step(i+40);draws.push(d.draw);sims.push(d.sim);visible.push(d.visible);active.push(d.active);
     shots=Math.max(shots,d.shots);fx=Math.max(fx,d.fx);calls.push(d.stats.calls||0);tris.push(d.stats.triangles||0);models.push(d.stats.models||0);
   }
   // wait for last scheduled compositor frame before timestamping end.
   const end=await raf();const elapsed=end-t+times.reduce((a,b)=>a+b,0);
   const result={mode,count,pan,frames,elapsedMs:elapsed,fps:(frames+1)*1000/elapsed,frameP50:q(times,.5),frameP95:q(times,.95),drawP50:q(draws,.5),drawP95:q(draws,.95),simP95:q(sims,.95),renderFPS:(drawCount-rd)*1000/elapsed,visibleMean:mean(visible),visibleMin:Math.min(...visible),activeMin:Math.min(...active),maxShots:shots,maxFx:fx,modelCallsMax:Math.max(...calls),modelTrisMax:Math.max(...tris),modelsMax:Math.max(...models),hash:hashBattle(),dpr:view.dpr,renderer:engine.device,meshTriangles:engine.tris,combat:combatState(),fxMode};
   showStats(result.fps.toFixed(1));
   return result;
 }
 async function demo(){
   const token=++gen,requested=controls('lab-mode').value,count=Number(controls('lab-count').value),pan=controls('lab-pan').value;
   // Start without waiting for WebGL/model compilation. A mode failure cannot lock the UI.
   let mode=requested;
   hud.textContent='กำลังเตรียม '+requested+'…';say(requested==='original'?defaultHelp:'กำลังเตรียม '+requested+' • เปลี่ยนกลับเป็น 2D ได้ตลอด');
   try{if(mode!=='original')await ensure(mode)}catch(e){
     if(token!==gen)return;
     mode='original';controls('lab-mode').value='original';
     say('โหมด '+requested+' ใช้งานไม่ได้บนเครื่องนี้ • ใช้ 2D ต่อได้ ('+e.message+')');
   }
   if(token!==gen)return;
   if(mode===requested)say(defaultHelp);
   try{fxMode=controls('lab-fx').value;setup(count,mode,pan);showStats(null);draw(.05)}
   catch(e){metric.textContent='เปิดสนามไม่สำเร็จ: '+e.message;say('ลองกดเริ่มใหม่ • ไม่กระทบเกมจริง');return}
   let i=0,t0=performance.now(),f=0,prev=t0,acc=0,ticks0=0;
   function frame(t){
     if(token!==gen)return;
     requestAnimationFrame(frame);
     try{
       const delta=Math.max(0,Math.min(.25,(t-prev)/1000));prev=t;
       if(!R.over){acc=Math.min(.25,acc+delta);
         let steps=0;while(acc>=.05&&steps<5&&!R.over){simTick();acc-=.05;steps++}
       }
       render(i++,acc/.05,delta);f++;
       if(t-t0>=1000){
         combat.simRate=(combat.ticks-ticks0)*50/(t-t0);ticks0=combat.ticks;
         showStats((f*1000/(t-t0)).toFixed(1));f=0;t0=t;
         if(R.over)say('จบศึก • กดเริ่มรบใหม่เพื่อทดสอบอีกครั้ง');
       }
     }catch(e){gen++;metric.textContent='การทดสอบหยุด: '+e.message;say('กดเริ่มใหม่หรือเลือกโหมดอื่นได้')}
   }requestAnimationFrame(frame);

 }
 window.duckLab={run,setup,warm,engine,stop(){gen++;resetTouch()},step,advanceOnly,available};
 const start=()=>{if(!comparing)demo().catch(e=>{metric.textContent=e.message;say('กดเริ่มใหม่ได้')})};
 controls('lab-start').onclick=start;
 for(const id of ['lab-mode','lab-count','lab-pan'])controls(id).onchange=start;
 controls('lab-fx').onchange=()=>{fxMode=controls('lab-fx').value};
 const cmp=controls('lab-compare'),other=['lab-start','lab-mode','lab-count','lab-pan','lab-zoom-in','lab-zoom-out','lab-center','lab-fx'];
 cmp.onclick=async()=>{
   if(comparing){gen++;say('หยุดการเปรียบเทียบแล้ว');return}
   comparing=true;gen++;resetTouch();
   other.forEach(id=>controls(id).disabled=true);
   cmp.textContent='หยุดทดสอบ';const count=Number(controls('lab-count').value),pan=controls('lab-pan').value,results=[];
   try{
     for(const mode of ['original','atlas','live']){
       say('วัด '+mode+' ('+(results.length+1)+'/3) • กดหยุดได้');
       try{const r=await run(count,mode,pan,36);results.push(mode+' '+r.fps.toFixed(1))}
       catch(e){if(e.message==='LAB_CANCELLED')throw e;results.push(mode+' ไม่รองรับ')}
     }
     metric.textContent='ทหาร '+count+' • '+results.join(' / ')+' FPS';hud.textContent='วัดเสร็จ • กด ☰';drawerOpen(true);say('วัดเสร็จแล้ว • กดเริ่มใหม่เพื่อกลับสนาม');
   }catch(e){if(e.message!=='LAB_CANCELLED')metric.textContent=e.message}
   finally{other.forEach(id=>controls(id).disabled=false);cmp.textContent='เปรียบเทียบ FPS';comparing=false}
 };
 // Model load is deferred until the selected visual mode needs it.
 if(!new URLSearchParams(location.search).has('benchmark'))start();
})();
