/* Isolated deterministic Duck Clans stress battle. 150 buildings + 400 walls,
   7 custom turrets, synthetic HQ25. Reuses actual v70 raidTick/draw/Camera. */
(async()=>{
 const controls=id=>document.getElementById(id), metric=controls('lab-metrics');
 let engine,labMode='original',nUnits=300,panMode='static',groups=null,drawCount=0,stats={},clock=2000000000000,baseCam=null,gen=0;
 const originalTroop=drawTroop,originalBuilding=drawBuilding,originalScene=drawScene;
 const realRandom=Math.random;let seed=23;
 const random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 const q=(x,p)=>{const a=x.slice().sort((a,b)=>a-b);return a[Math.min(a.length-1,Math.ceil(a.length*p)-1)]||0};
 const mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
 // No access to real saves, services, ads, or live game state.
 writeSave=()=>true;sfx=()=>{};now=()=>clock;Math.random=random;
 function modelKey(kind){const scale=cam.s;return kind+'-'+(scale>=38?'high':'low')}
 function model(kind,p,scale,yaw,bob=0){
   const margin=scale*(kind==='hq'?4:kind==='tower'?3:2);
   if(p.x<-margin||p.x>view.w+margin||p.y<-margin||p.y>view.h+margin)return;
   if(labMode==='live'){
     const k=modelKey(kind);(groups[k]||(groups[k]=[])).push(p.x,p.y,scale,yaw,bob,0);
   }else{
     const a=engine.atlas[kind],cell=a.cell,sc=scale/a.scale,dir=((Math.round(yaw/(Math.PI/4))%8)+8)%8;
     ctx.drawImage(a.sheet,dir*cell,0,cell,cell,p.x-cell*.5*sc,p.y-cell*.68*sc-bob*scale,cell*sc,cell*sc);
     stats.atlasDraws=(stats.atlasDraws||0)+1;
   }
 }
 drawTroop=function(t,p){
   if(labMode==='original'||!engine||!groups||t.side!=='duck'||t.dead||!['fork','sling'].includes(t.kind))return originalTroop(t,p);
   p=p||toScreen(t.x,t.y);
   if(p.x<-cam.s*2||p.x>view.w+cam.s*2||p.y<-cam.s||p.y>view.h+cam.s*3)return;
   const u=U[t.kind],alt=airAlt(t),s=cam.s*Math.max(.9,u.h);
   const rw=.32*cam.s*Math.min(u.h,1.6);
   ctx.globalAlpha=.28;ctx.drawImage(shadowImg(),p.x-rw,p.y-rw*.5,rw*2,rw);ctx.globalAlpha=1;
   if(t.moving)wetDuckStep(t,now());
   const bob=t.moving?.05*Math.sin((t.walk||0)*9):.015*Math.sin(now()/260+t.x);
   model(t.kind,{x:p.x,y:p.y-alt*ZUP*cam.s},s,t.face===undefined?Math.PI/2:t.face,bob);
   if(t.hp<t.max)hpBar(t.x,t.y,u.h*1.45+alt,t.hp/t.max,'#7be36a');
   stats.models=(stats.models||0)+1;
 };
 drawBuilding=function(b,sc){
   if(labMode==='original'||!engine||!groups||b.dead||(!b.kit&&b.k!=='hq'))return originalBuilding(b,sc);
   const d=B[b.k],p=toScreen(b.x+d.size/2,b.y+d.size/2);
   model(b.k==='hq'?'hq':'tower',p,cam.s,b.k==='hq'?0:(b.aim||.785),0);
   if(b.max&&b.hp<b.max*.5)smoke(center(b),b);
   stats.models=(stats.models||0)+1;
 };
 drawScene=function(dt,terrainScale){
   drawCount++;stats={models:0,atlasDraws:0};groups={};
   originalScene(dt,terrainScale);
   if(labMode==='live'&&engine){
      const typed=Object.fromEntries(Object.entries(groups).map(([k,data])=>[k,new Float32Array(data)]));
      engine.live.render(typed,view.w,view.h,view.dpr);
      Object.assign(stats,engine.live.stats);
   }
   groups=null;
 };
 function setup(count,mode,pan){
   if(![100,200,300].includes(count))throw Error('Invalid troop count');
   seed=23;clock=2000000000000;labMode=mode;nUnits=count;panMode=pan;drawCount=0;stats={};D=migrateSave(newGame());D.tut=99;D.builders=7;D.buildings=[];screen='home';quality='high';
   cameraFrame=gesture=null;canvas.style.transform='';engine.overlay.style.transform='';engine.overlay.style.display=mode==='live'?'block':'none';
   fit();let x0=Math.floor(MAP/2)-22,y0=x0+7;
   const add=(k,x,y,lv=15)=>{let b={id:D.next++,x,y,k,lv};D.buildings.push(b);return b;};
   for(let i=0;i<150;i++){
     let b=add(!i?'hq':i>=138&&i<=144?'slingshot':['barracks','honeyjar','slingshot','camp','honeypump','boxtower'][i%6],x0+(i%15)*3,y0+Math.floor(i/15)*3,i?15:25);
     if(i>=138&&i<=144)b.kit=[0,0,1+i%4,2,3];
     if(i>=10&&i<17)b.up={until:clock+300000,from:clock,lv:15};
   }
   for(let i=0;i<400;i++)add('wall',x0+(i%50)-2,y0+(i<200?-4:26)+Math.floor(i/50));
   if(D.buildings.length!==550||hqLv()!==25)throw Error('Bad base fixture');
   screen='raid';startRaid(1,{buildings:D.buildings,army:{fork:count,sling:count},seed:123,cats:[],heroes:{},loot:{honey:0,veggie:0,syrup:0},startedAt:clock,localDeadline:clock+300000,specVersion:1});
   // Cluster in front of the fortress: spread across the complete line, same
   // seeded placement across both renderers. High hp prevents death dropping
   // the sample below its required population; actual AI/attacks still run.
   for(let i=0;i<count;i++){
     const col=i%45,row=Math.floor(i/45);
     R.troops.push({side:'duck',kind:i%3?'fork':'sling',hp:100000,max:100000,lv:1,dir:2,x:x0+col+.2,y:y0+34.1+row*.45,born:clock-2000,cool:.2,commandId:i});
   }
   R.started=true;R.deployed=count;R.pick=null;crowdedRaid=true;
   tuneSceneResolution();fit();centerCamera(12,{x:x0+23,y:y0+29});baseCam={x:cam.x,y:cam.y,s:cam.s};
   if(pan==='pan'){gesture={cx:cam.x,cy:cam.y,moved:true,lastPan:0,pinch:false};}
   if(R.troops.length!==count||R.buildings.length!==550)throw Error('Invalid fixture');
   return {troops:R.troops.length,buildings:R.buildings.length,walls:R.buildings.filter(b=>b.k==='wall').length,towers:R.buildings.filter(b=>b.kit).length,dpr:view.dpr,camera:{...cam}};
 }
 function step(i){
   clock+=50;last=clock;
   const sim0=performance.now();advanceRaid(.05);const sim=performance.now()-sim0;
   if(R.troops.length!==nUnits||R.over)throw Error('Population/raid changed: '+R.troops.length);
   let a=performance.now();
   if(panMode==='pan'){
     cam.x=baseCam.x+Math.sin(i*.055)*85;cam.y=baseCam.y+Math.sin(i*.033)*28;
     gesture.lastPan=clock;drawMovingCamera(clock,.05,R);
     engine.overlay.style.transform=canvas.style.transform;
   }else{draw(.05);engine.overlay.style.transform='';}
   return {sim,draw:performance.now()-a,stats:{...stats},active:R.troops.length,visible:R.troops.filter(t=>{const p=toScreen(t.x,t.y);return p.x>=0&&p.x<=view.w&&p.y>=0&&p.y<=view.h}).length,shots:R.shots.length,fx:R.fx.length};
 }
 const raf=()=>new Promise(r=>requestAnimationFrame(r));
 async function warm(count,mode,pan){
   setup(count,'original','static');
   for(let i=0;i<3;i++)step(i);
   await Promise.all(Object.values(IMG).map(im=>im.decode?.().catch(()=>{})));
   setup(count,mode,pan);
   for(let i=0;i<18;i++){await raf();step(i);}
   await Promise.all(Object.values(IMG).map(im=>im.decode?.().catch(()=>{})));
   // reset to exactly same initial simulation after cache/model warm-up.
   setup(count,mode,pan);
   for(let i=0;i<12;i++){await raf();step(i);}
 }
 function hashBattle(){let h=0;for(const u of R.troops)h=(Math.imul(h,31)+Math.round((u.x*1000+u.y+u.hp)*1e5))|0;return h;}
 async function run(count,mode,pan,frames=72){
   gen++;metric.textContent='Warming models…';
   await warm(count,mode,pan);metric.textContent=mode+' • '+count+' troops';
   let times=[],draws=[],sims=[],visible=[],active=[],calls=[],tris=[],models=[],shots=0,fx=0,rd=drawCount,t=await raf();
   for(let i=0;i<frames;i++){
     const next=await raf();times.push(next-t);t=next;
     const d=step(i+12);draws.push(d.draw);sims.push(d.sim);visible.push(d.visible);active.push(d.active);
     shots=Math.max(shots,d.shots);fx=Math.max(fx,d.fx);calls.push(d.stats.calls||0);tris.push(d.stats.triangles||0);models.push(d.stats.models||0);
   }
   // wait for last scheduled compositor frame before timestamping end.
   const end=await raf();const elapsed=end-t+times.reduce((a,b)=>a+b,0);
   const result={mode,count,pan,frames,elapsedMs:elapsed,fps:(frames+1)*1000/elapsed,frameP50:q(times,.5),frameP95:q(times,.95),drawP50:q(draws,.5),drawP95:q(draws,.95),simP95:q(sims,.95),renderFPS:(drawCount-rd)*1000/elapsed,visibleMean:mean(visible),visibleMin:Math.min(...visible),activeMin:Math.min(...active),maxShots:shots,maxFx:fx,modelCallsMax:Math.max(...calls),modelTrisMax:Math.max(...tris),modelsMax:Math.max(...models),hash:hashBattle(),dpr:view.dpr,renderer:engine.device,meshTriangles:engine.tris};
   metric.textContent=mode+' | '+count+' troops | '+result.fps.toFixed(1)+' FPS | '+pan;
   return result;
 }
 async function demo(){
   const token=++gen;const mode=controls('lab-mode').value, count=Number(controls('lab-count').value), pan=controls('lab-pan').value;
   await warm(count,mode,pan);if(token!==gen)return;let i=0,t0=performance.now(),f=0;
   function frame(t){if(token!==gen)return;const d=step(i++);f++;
     if(t-t0>=1000){metric.textContent=(f*1000/(t-t0)).toFixed(1)+' FPS • '+d.active+' troop • 150 buildings + 400 walls';f=0;t0=t;}
     requestAnimationFrame(frame);
   }requestAnimationFrame(frame);
 }
 try{
   engine=await HybridLab.create();
   window.duckLab={run,setup,warm,engine,stop(){gen++},step};
   metric.textContent='Ready • offline • 150 buildings + 400 walls';
   let comparing=false;
   controls('lab-start').onclick=()=>{if(!comparing)demo().catch(e=>metric.textContent=String(e))};
   controls('lab-compare').onclick=async()=>{
     if(comparing)return;comparing=true;gen++;const button=controls('lab-compare'),count=Number(controls('lab-count').value),pan=controls('lab-pan').value,results=[];
     button.disabled=true;controls('lab-start').disabled=true;
     try{for(const mode of ['original','live','atlas']){button.textContent='ทดสอบ '+(results.length+1)+'/3';const r=await run(count,mode,pan,100);results.push(r.fps.toFixed(1));}
       metric.textContent='ทหาร '+count+' ตัว • 2D '+results[0]+' / 3D '+results[1]+' / 2.5D '+results[2]+' FPS';
     }catch(e){metric.textContent=String(e)}finally{button.disabled=false;button.textContent='เปรียบเทียบ FPS';controls('lab-start').disabled=false;comparing=false;}
   };
   if(!new URLSearchParams(location.search).has('benchmark'))demo().catch(e=>metric.textContent=String(e));
 }catch(e){metric.textContent=e.message;window.labError=e.stack;console.error(e)}
})();
