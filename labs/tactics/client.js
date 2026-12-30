// Duck Clans tactical experiment. Only the isolated connected QA stage loads this.
// Never enable on an unversioned online battle or a production save.
(function(){
 'use strict';
 if(!window.DUCK_ISLAND_CONNECTED_STAGE||!window.DuckTacticsRules||!window.FusionLab)throw Error('Tactics stage only');
 const T=window.DuckTacticsRules, tr=(th,en)=>kitText(th,en);
 const local=()=>R&&R.tacticsVersion===1&&!R.online;
 const buried=b=>!!(b&&b.tacMortar&&b.tacMortar.phase==='hidden'&&!b.dead);
 const save=()=>{try{return writeSave()!==false;}catch(e){return false;}};
 const shop=T.EFFECTS;
 const MORTAR_AMMO={toast:['ขนมปัง','Bread'],durian:['ทุเรียน','Durian'],watermelon:['แตงโม','Watermelon']};
 function mortarAmmo(b){return b&&Object.hasOwn(MORTAR_AMMO,b.mortarAmmo)?b.mortarAmmo:'toast';}
 function setMortarAmmo(b,kind){
   if(screen!=='home'||!b||b.k!=='mortar'||b.kit||b.lv<1||!D.buildings.includes(b)||!Object.hasOwn(MORTAR_AMMO,kind)||D.playerAttack)return false;
   const old=b.mortarAmmo;b.mortarAmmo=kind;
   if(!save()){if(old===undefined)delete b.mortarAmmo;else b.mortarAmmo=old;return false;}
   dirty=true;return true;
 }
 function ammoSheet(b){openSheet(tr('กระสุนป้อมปืนใหญ่','Artillery ammunition'),body=>{
   const text=h('p','',tr('เลือกกระสุน 1 ชนิดตามระยะและความแรง','Choose one shell by range and damage'));body.append(text);
   Object.keys(MORTAR_AMMO).forEach(k=>{const n=MORTAR_AMMO[k],p=T.mortarProfile(k,b.lv,TOASTER_LEVELS),damage=grow(B.mortar.dmg*p.multiplier,b.lv,1.17),btn=h('button','btn '+(mortarAmmo(b)===k?'green':''),tr(n[0],n[1])+' · ⚔ '+damage+' · '+tr('ระยะ ','Range ')+p.min+'–'+Number(p.range.toFixed(1))+' · '+tr('วงระเบิด ','Splash ')+p.splash+' · '+p.rate+tr(' วิ','s'));btn.onclick=()=>{if(setMortarAmmo(b,k)){closeSheet();selectBuilding(b);}};body.append(btn);});
 });}
 // An independent, additive field; never touch old aidBag/aidRanks or base coordinates.
 function book(){
   const a=D.tacticalLab;
   if(a&&a.v!==1)return null;
   return a||{v:1,next:1,ranks:{},stock:[]};
 }
 function rank(a,p){return Math.max(1,Math.min(3,(a.ranks[p]|0)||1));}
 function capacity(){return T.capacity(labLevel());}
 function stored(a){return (D.aidBag||[]).length+a.stock.length;}
 function change(mut,cost){
   const a=book();if(screen!=='home'||!a||!Number.isSafeInteger(cost)||cost<0||D.res.honey<cost)return false;
   const next=JSON.parse(JSON.stringify(a)),prev=D.tacticalLab,honey=D.res.honey;
   if(!mut(next))return false;
   if(cost&&!pay('honey',cost))return false;
   D.tacticalLab=next;
   if(!save()){if(prev===undefined)delete D.tacticalLab;else D.tacticalLab=prev;D.res.honey=honey;return false;}
   dirty=true;hud();return true;
 }
 function research(p){
   const a=book();if(!a||!Object.hasOwn(shop,p))return false;
   const n=rank(a,p)+1;if(!T.recipe(p,'','',n,labLevel()))return false;
   return change(b=>{b.ranks[p]=n;return true;},T.researchCost(p,n));
 }
 function brew(p,s,n){
   const a=book();if(!a||stored(a)>=capacity())return false;
   const item=T.recipe(p,s,n,rank(a,p),labLevel());if(!item)return false;
   return change(b=>{b.stock.push({...item,id:b.next++,readyAt:now()+T.brewTime(item.rank)});return true;},T.price(p,s,item.rank));
 }
 function available(){
   const a=book();if(!a)return [];
   // Keep previously paid stock even if the lab no longer exists: carry up to current slots.
   return a.stock.filter(x=>x.readyAt<=now()&&T.recipe(x.p,x.s,x.name,x.rank,Math.max(6,labLevel()))).slice(0,Math.max(0,capacity()-(D.aidBag||[]).length)).map(x=>({...x,key:'tac:'+x.id}));
 }
 function newPack(){
   const free=labLevel()>0?[{key:'tac:free-heal',p:'heal',s:'',name:'',rank:1,free:true},{key:'tac:free-speed',p:'speed',s:'',name:'',rank:1,free:true}]:[];
   return free.concat(available());
 }
 // Keep the original stock and rank UI reachable, but make new crafting the first screen.
 const legacyMenu=aidMenu,legacyTxn=aidTransaction;
 aidTransaction=function(k,up,expected){
   const a=book();if(!up&&(!a||stored(a)>=capacity()))return false;
   const n=AID_CAPACITY;try{AID_CAPACITY=capacity()-(a?a.stock.length:0);return legacyTxn(k,up,expected);}finally{AID_CAPACITY=n;}
 };
 aidMenu=function(fromLab){
   const a=book();if(!a)return legacyMenu(fromLab);
   openSheet(tr('ห้องทดลองยุทธวิธี','Tactical lab'),body=>{
     body.classList.add('army-catalog');
     if(!fromLab)aidTabs(body,true);
     body.append(h('b','',tr('น้ำยาที่ระบบให้ 2 ขวด · น้ำยาที่ผลิตเอง ','2 free · Brewed ')+stored(a)+'/'+capacity()));
     body.append(h('p','note',tr('เลือกสูตรหลักและส่วนผสมรอง ใช้น้ำผึ้งผลิต วิจัยได้ 3 ระดับ','Choose a primary and a supporting ingredient. Brew with honey; research up to rank 3.')));
     const fields=h('div','cards'),p=document.createElement('select'),s=document.createElement('select'),n=document.createElement('input'),desc=h('p','note'),cost=h('b',''),make=h('button','btn green'),up=h('button','btn');
     n.maxLength=24;n.placeholder=tr('ตั้งชื่อน้ำยา (ไม่บังคับ)','Name your brew (optional)');
     function option(el,val,label,locked){const o=document.createElement('option');o.value=val;o.textContent=label;o.disabled=!!locked;el.append(o);}
     Object.keys(shop).forEach(k=>option(p,k,shop[k].icon+' '+tr(shop[k].th,shop[k].en)+(labLevel()<shop[k].level?' 🔒 Lv.'+shop[k].level:''),labLevel()<shop[k].level));
     option(s,'',tr('ไม่ใส่ส่วนผสมรอง','No supporting ingredient'));
     T.SUPPORT.forEach(k=>option(s,k,shop[k].icon+' '+tr(shop[k].th,shop[k].en),labLevel()<shop[k].level));
     const update=()=>{if(s.value===p.value)s.value='';const level=rank(a,p.value),ok=T.recipe(p.value,s.value,n.value,level,labLevel());
       if(!ok){make.disabled=true;up.disabled=true;return;}
       const price=T.price(p.value,s.value,level);
       desc.textContent=tr('ระดับ ','Rank ')+level+' · '+T.brewTime(level)/1000+tr(' วินาที',' sec')+' · '+tr('รัศมี 4.5 ช่อง','4.5-tile radius');
       cost.textContent='🍯 '+fmt(price);
       make.textContent=tr('ผลิตน้ำยา','Brew');make.disabled=stored(a)>=capacity()||D.res.honey<price;
       up.textContent=tr('วิจัยระดับ ','Research rank ')+(level+1)+ ' · 🍯 '+fmt(T.researchCost(p.value,level+1));
       up.disabled=level>=T.rankCap(labLevel())||D.res.honey<T.researchCost(p.value,level+1);
     };
     p.onchange=s.onchange=n.oninput=update;
     make.onclick=()=>{if(brew(p.value,s.value,n.value))aidMenu(fromLab);};
     up.onclick=()=>{if(research(p.value))aidMenu(fromLab);};
     const card=h('div','card');card.style.cssText='grid-column:1/-1;display:flex;flex-direction:column;gap:8px;text-align:left;';
     for(const e of [p,s,n])e.style.cssText='width:100%;min-height:40px;padding:8px;color:#2a3c45;background:#fff;border-radius:8px';
     card.append(p,s,n,desc,cost,make,up);fields.append(card);
     a.stock.forEach(item=>{const def=shop[item.p];if(!def)return;const c=h('div','card aid-product');
       c.append(h('span','aid-art',def.icon+(item.s?shop[item.s].icon:'')),h('b','',item.name||tr(def.th,def.en)),h('small','', 'Lv.'+item.rank+' · '+(item.readyAt<=now()?tr('พร้อมใช้','Ready'):tr('กำลังผลิต ','Brewing ')+Math.ceil((item.readyAt-now())/1000)+'s')));fields.append(c);});
     body.append(fields);
     const refresh=h('button','btn',tr('ตรวจเวลาผลิต','Refresh brewing'));refresh.onclick=()=>aidMenu(fromLab);body.append(refresh);
     const classic=h('button','btn',tr('ของช่วยรบเดิม (เก็บครบ)','Original battle aids'));classic.onclick=()=>legacyMenu(fromLab);body.append(classic);update();
   });
 };
 // All 6 shelters add to the non-firing buildings, not the 36 weapon count.
 B.bunker={key:'bunker',name:tr('บังเกอร์เป็ด','Duck bunker'),size:2,art:'alliance',hp:1100,res:'honey',cost:8000,time:120,kind:'bunker',unlock:3,max:Array.from({length:15},(_,i)=>T.bunkerLimit(i+1))};
 const oldMax=maxCount;
 maxCount=function(k,l){return k==='wall'?T.wallLimit(oldMax(k,l)):oldMax(k,l);};
 const oldMaxLv=bMaxLv;
 bMaxLv=function(k,l){return k==='bunker'?Math.min(5,Math.max(1,l-2)):oldMaxLv(k,l);};
 const oldRing=rangeRing;
 rangeRing=function(b){if(b.k!=='mortar')return oldRing(b);const d=B.mortar,r=d.range,m=d.minRange;const p=T.mortarProfile(mortarAmmo(b),b.lv||1,TOASTER_LEVELS);d.range=p.range;d.minRange=p.min;try{return oldRing(b);}finally{d.range=r;d.minRange=m;}};
 const oldSelect=selectBuilding;
 selectBuilding=function(b){
   const ret=oldSelect.apply(this,arguments);
   if(b&&b.k==='bunker'&&screen==='home'){
     // Description also available from the normal building inspector.
     toast(tr('บังเกอร์: ที่พักทหารพันธมิตร 20 ความจุ · ไม่ยิงเอง','Bunker: 20 allied housing · no turret'));
   }
   if(b&&b.k==='mortar'&&b.lv&&screen==='home'&&!b.kit){const row=$('panel').querySelector('.p-row');if(row){const n=MORTAR_AMMO[mortarAmmo(b)],btn=h('button','btn gold',tr('กระสุน: ','Ammo: ')+tr(n[0],n[1]));btn.onclick=()=>ammoSheet(b);row.append(btn);}}
   return ret;
 };
 // No local/remote base migration: a bunker is an ordinary new, optional building.
 // Assign existing roster once to forward shelters. Overflow uses the original nest.
 const oldPrepare=prepareNestGuards, oldGuard=nestGuardTick;
 prepareNestGuards=function(online){
   oldPrepare.apply(this,arguments);
   if(!local()||!R.nestGuards)return;
   const g=R.nestGuards, bunkers=R.buildings.filter(b=>b.k==='bunker'&&!b.dead).sort((a,b)=>a.x-a.y-b.x+b.y||a.id-b.id);
   if(!bunkers.length)return;
   const allot=T.distribute(g.list,bunkers.map(()=>20),a=>U[a.k].space);
   g.groups=allot.bins.map((bin,i)=>({nest:bunkers[i],list:bin.units,out:false,housing:bin.used})).filter(b=>b.list.length);
   if(allot.left.length)g.groups.push({nest:g.nest,list:allot.left,out:false,housing:allot.left.reduce((n,a)=>n+U[a.k].space,0)});
 };
 nestGuardTick=function(){
   const g=R.nestGuards;if(!local()||!g||!g.groups)return oldGuard.apply(this,arguments);
   try{for(const sub of g.groups){if(sub.out)continue;R.nestGuards=sub;oldGuard();}}finally{R.nestGuards=g;}
   g.out=g.groups.some(x=>x.out);
 };
 const oldStart=startRaid;
 startRaid=function(n,online){
   oldStart.apply(this,arguments);
   if(online||n<2&&!R.drill)return;
   R.tacticsVersion=1;R.tacPack=newPack();R.tacZones=[];R.tacCasts=[];R.tacNext=0;R.tacMortarLog={};R.tacToastTrace={launched:0,landed:0,lockErrors:0,movingTargets:0,warningDraws:0,ammo:{}};
   for(const b of R.buildings)if(b.k==='mortar'&&!b.kit){b.tacMortar={phase:'hidden',next:0};b.veiled=true;}
   R.occupancy=null;
 };
 // Collision grid excludes hatches throughout the battle. It is rebuilt only when
 // the original engine invalidates it; no global path-cache resets per firing cycle.
 const oldGrid=grid;
 grid=function(){
   const fresh=!R.occupancy,g=oldGrid();
   if(local()&&fresh){R.buildings.forEach((b,i)=>{if(!b.tacMortar)return;const s=B[b.k].size;for(let x=b.x;x<b.x+s;x++)for(let y=b.y;y<b.y+s;y++)if(g[y*MAP+x]===i+1)g[y*MAP+x]=0;});}
   return g;
 };
 const oldDeployOk=canDeploy;
 canDeploy=function(x,y){
   if(!local())return oldDeployOk(x,y);
   const all=R.buildings;try{R.buildings=all.filter(b=>!buried(b));return oldDeployOk(x,y);}finally{R.buildings=all;}
 };
 const oldInBuilding=inBuilding;
 inBuilding=function(x,y){if(!local())return oldInBuilding(x,y);const all=R.buildings;try{R.buildings=all.filter(b=>!buried(b));return oldInBuilding(x,y);}finally{R.buildings=all;}};
 const oldAt=buildingAt;
 buildingAt=function(w,list){return oldAt(w,local()&&screen==='raid'?list.filter(b=>!buried(b)):list);};
 const oldOrder=applyFieldOrder;
 applyFieldOrder=function(e){if(local()&&e.cmd==='attack'&&R.buildings.some(b=>b.id===e.b&&buried(b)))return false;return oldOrder(e);};
 const oldTarget=chooseTarget;
 chooseTarget=function(t){
   if(local()&&buried(t.focus))t.focus=null;
   return oldTarget(t);
 };
 const oldTroop=troopTick;
 troopTick=function(t,dt){
   if(local()&&t.side==='duck'&&!t.dead&&(buried(t.target)||buried(t.focus))){t.target=t.focus=t.path=t.wall=null;}
   return oldTroop(t,dt);
 };
 const oldTurret=turretTick;
 turretTick=function(b,dt){
   if(!local()||!b.tacMortar||b.dead)return oldTurret(b,dt);
   const clock=R.aidClock,c=center(b),d=B.mortar,p=T.mortarProfile(mortarAmmo(b),b.lv,TOASTER_LEVELS),range=p.range,prev=b.tacMortar,foe=R.ducks||[];
   // A nearby close-range enemy or air unit still makes the hatch open so it
   // cannot become an unkillable last defense. Its core toast stays ground-only.
   const last=!R.buildings.some(x=>!x.dead&&x.k!=='wall'&&!x.tacMortar);
   let enemy=false,close=false,contacts=0;
   if(prev.phase==='hidden'&&clock>=(prev.scan||0)&&clock>=(prev.next||0)){
     for(const t of foe){if(t.dead||t.under)continue;const dd=(t.x-c.x)**2+(t.y-c.y)**2;if(dd<36)close=true;
       if(dd<=range*range&&dd>=p.min**2&&!flies(t)&&!(t.invis>R.now)&&!t.tacSmoke){enemy=true;contacts++;}
     }
     if(!enemy)enemy=close;
     if(!enemy)enemy=R.aidZones.some(z=>z.decoy&&!z.dead&&(z.x-c.x)**2+(z.y-c.y)**2<=range*range);
   }
   const frozen=b.frozenUntil>clock||b.ice>0;
   let next=T.mortarStep(prev,clock,dt,enemy,last,frozen);
   const log=R.tacMortarLog[b.id]||(R.tacMortarLog[b.id]={rises:0,hides:0,shots:0,mountWindowTicks:0});
   log.contacts=(log.contacts||0)+contacts;
   if(next.phase==='rise'&&prev.phase!=='rise'){log.rises++;next.riseAt=clock;b.press=0;}
   else if(prev.riseAt!==undefined)next.riseAt=prev.riseAt;
   if(next.phase==='hidden'&&prev.phase!=='hidden')log.hides++;
   b.tacMortar=next;b.veiled=!next.visible;
   // Hidden/rising/frozen artillery skips the normal turret loop; still
   // advance the original status timer exactly once, including burning damage.
   if(!next.visible||next.phase==='rise'||frozen){if(b.ice>0||b.burning)kitStatus(b,dt);return;}
   // One selected ammunition profile, no added mounts.
   // Respect the normal weapon implementation and range rules.
   const saved=[d.range,d.minRange,d.rate,d.splash,d.dmg],fire=b.fire;
   d.range=range;d.minRange=p.min;d.rate=p.rate;d.splash=p.splash;d.dmg=saved[4]*p.multiplier;
   try{
     b.cool=next.canFire?Math.min(b.cool||0,0):999;
     oldTurret(b,dt);log.mountWindowTicks++;
     if(b.fire!==fire){b.tacMortar=T.mortarFired(next,clock,p.id);log.shots++;}
   }finally{[d.range,d.minRange,d.rate,d.splash,d.dmg]=saved;b.cool=0;}
 };
 // Tac effects are one shared circle, not 480 particle emitters or additive buffs.
 const oldAid=troopAid, oldStep=step, oldDamage=damage;
 troopAid=function(t,dt){
   if(!local()||t.side!=='duck')return oldAid(t,dt);
   oldAid(t,dt);
   let heal=0,armor=0,attackPower=0,speed=0,smoke=false;
   for(const z of R.tacZones){
     if(z.until<=R.aidClock||(t.x-z.x)**2+(t.y-z.y)**2>z.radius*z.radius)continue;
     heal=Math.max(heal,z.fx.heal);armor=Math.max(armor,z.fx.armor);attackPower=Math.max(attackPower,z.fx.attack);speed=Math.max(speed,z.fx.speed);smoke=smoke||z.fx.smoke;
   }
   if(heal&&!R.aidZones.some(z=>z.key==='balm'&&(t.x-z.x)**2+(t.y-z.y)**2<=AID_RADIUS*AID_RADIUS))t.hp=Math.min(t.max,t.hp+t.max*heal*dt);
   t.tacArmor=armor;t.tacAttack=t.cola?0:attackPower;t.tacSpeed=t.peppered?0:speed;t.tacSmoke=smoke;
   if(t.tacSpeed)t.cool-=dt*t.tacSpeed;
   // Existing camouflaged character trait remains intact.
   if(smoke){if(!t.tacGlint){t.tacGlint={old:t.glint};t.glint=true;}}
   else if(t.tacGlint){t.glint=t.tacGlint.old;delete t.tacGlint;}
 };
 step=function(t,x,y,speed,dt){return oldStep(t,x,y,local()&&t.side==='duck'?speed*(1+(t.tacSpeed||0)):speed,dt);};
 damage=function(target,amount,from){
   if(local()){
     if(buried(target))return;
     if(target.side==='duck')amount*=1-(target.tacArmor||0);
     if(from&&from.side==='duck')amount*=1+(from.tacAttack||0);
   }
   return oldDamage(target,amount,from);
 };
 const oldTickAid=tickAid;
 tickAid=function(dt){oldTickAid(dt);if(local()&&R.tacZones.length)R.tacZones=R.tacZones.filter(z=>z.until>R.aidClock);};
 // Validate before spending. Offline stage only; server event schema must be
 // versioned and replay parity proven before any production use.
 function planCast(slot,x,y){
   if(!local()||R.over||!R.started||R.aidClock<R.tacNext||![x,y].every(Number.isFinite)||x<0||x>=MAP||y<0||y>=MAP)return null;
   const def=T.stats(slot.p,slot.rank,false),extra=slot.s?T.stats(slot.s,slot.rank,true):null;
   let targets=[];
   if(def.freeze){
     targets=R.buildings.filter(b=>!b.dead&&!buried(b)&&B[b.k].kind==='defense'&&rectDist(x,y,b)<=def.radius).sort((a,b)=>rectDist(x,y,a)-rectDist(x,y,b)||a.id-b.id).slice(0,def.targets);
     if(!targets.length)return null;
   }else if(!R.ducks?.some(t=>!t.dead&&(t.x-x)**2+(t.y-y)**2<=def.radius**2))return null;
   return {def,extra,targets};
 }
 function spend(slot){
   if(slot.free)return true;
   const a=book(),i=a&&a.stock.findIndex(x=>x.id===slot.id&&x.readyAt<=now());
   if(i==null||i<0)return false;
   const prev=D.tacticalLab;const next=JSON.parse(JSON.stringify(a));next.stock.splice(i,1);D.tacticalLab=next;
   if(!save()){D.tacticalLab=prev;return false;}return true;
 }
 function castTactical(key,x,y){
   if(!local())return false;
   const i=R.tacPack.findIndex(s=>s.key===key);if(i<0)return false;const slot=R.tacPack[i],plan=planCast(slot,x,y);
   if(!plan||!spend(slot))return false;
   const {def,extra,targets}=plan;R.tacPack.splice(i,1);
   targets.forEach(b=>b.frozenUntil=Math.max(b.frozenUntil||0,R.aidClock+def.duration));
   if(!def.freeze)R.tacZones.push({key:slot.p,fx:def,x,y,radius:def.radius,until:R.aidClock+def.duration});
   else R.tacZones.push({key:'freeze',fx:def,x,y,radius:def.radius,until:R.aidClock+def.duration});
   if(extra)R.tacZones.push({key:slot.s,fx:extra,x,y,radius:extra.radius,until:R.aidClock+extra.duration});
   R.tacNext=R.aidClock+8;R.tacCasts.push({key,p:slot.p,s:slot.s,rank:slot.rank,x,y,time:R.aidClock,frozen:targets.map(b=>b.id),free:!!slot.free});dirty=true;return true;
 }
 const oldCast=castAid, oldRelease=releaseAid, oldCards=aidRaidCards;
 castAid=function(key,x,y){
   if(local()&&R.aidClock<R.tacNext)return false;
   if(local()&&buried(R.buildings.find(b=>key==='ice'&&x>=b.x&&x<b.x+B[b.k].size&&y>=b.y&&y<b.y+B[b.k].size)))return false;
   const ok=oldCast(key,x,y);if(ok&&local())R.tacNext=R.aidClock+8;return ok;
 };
 releaseAid=function(x,y){
   if(!local())return oldRelease(x,y);
   if(R.aidClock<R.tacNext){toast(tr('รอน้ำยาชุดต่อไป','Aid cooldown'));return;}
   const key=R.aidPick;
   if(R.tacPack.some(s=>s.key===key)){
     if(!castTactical(key,x,y)){toast(tr('เลือกพื้นที่ที่มีทหารหรือป้อมที่เปิดอยู่','Target troops or an exposed defense'));return;}
     R.aidPick=null;raidBar();return;
   }
   if(key==='ice'&&R.buildings.some(b=>buried(b)&&x>=b.x&&x<b.x+B[b.k].size&&y>=b.y&&y<b.y+B[b.k].size)){toast(tr('ป้อมยังไม่โผล่','Defense is concealed'));return;}
   return oldRelease(x,y);
 };
 aidRaidCards=function(bar){
   oldCards(bar);if(!local())return;
   for(const slot of R.tacPack){
     const item=shop[slot.p],button=h('button','tcard aid-raid'+(R.aidPick===slot.key?' on':''));
     button.append(h('span','cnt',slot.free?tr('ฟรี','Free'):'Lv.'+slot.rank),h('b','',item.icon),h('small','',slot.name||tr(item.th,item.en)));
     button.onclick=()=>{if(R.manual)toggleRaidHand();R.aidPick=R.aidPick===slot.key?null:slot.key;raidBar();};bar.append(button);
   }
 };
 // The native shotTick follows living targets. Tactical artillery instead
 // locks the splash point at launch, so moving troops can leave the marked area.
 // This affects only the original toast shot in the explicitly local trial.
 const originalShoot=shoot,originalShotTick=shotTick,toastLocks=new WeakMap();
 shoot=function(from,to,kind){
   const before=local()?R.shots.length:0;
   const result=originalShoot.apply(this,arguments);
   if(local()&&from&&from.tacMortar&&kind==='toast'){
     for(let i=before;i<R.shots.length;i++){
       const s=R.shots[i];if(s.kind!=='toast'||s.from!==from||!s.splash||s.kit)continue;
       s.mortarAmmo=mortarAmmo(from);toastLocks.set(s,{x:s.tx,y:s.ty,target:s.target});
       s.target=null;R.tacToastTrace.launched++;const trace=R.tacToastTrace.ammo||(R.tacToastTrace.ammo={});const stat=trace[s.mortarAmmo]||(trace[s.mortarAmmo]={shots:0,minDamage:s.dmg,maxDamage:s.dmg,splash:s.splash});stat.shots++;stat.minDamage=Math.min(stat.minDamage,s.dmg);stat.maxDamage=Math.max(stat.maxDamage,s.dmg);
     }
   }
   return result;
 };
 shotTick=function(s,dt){
   const lock=local()?toastLocks.get(s):null;
   const result=originalShotTick.apply(this,arguments);
   if(lock){
     if(s.tx!==lock.x||s.ty!==lock.y)R.tacToastTrace.lockErrors++;
     if(result){
       R.tacToastTrace.landed++;
       if(lock.target&&Math.hypot(lock.target.x-lock.x,lock.target.y-lock.y)>.5)R.tacToastTrace.movingTargets++;
       toastLocks.delete(s);
     }
   }
   return result;
 };
 const oldZones=drawAidZones;
 drawAidZones=function(){
   oldZones();if(!local())return;
   for(const s of R.shots){
     const lock=toastLocks.get(s);if(!lock)continue;
     const p=toScreen(lock.x,lock.y),edge=toScreen(lock.x+s.splash,lock.y+s.splash),side=toScreen(lock.x+s.splash,lock.y-s.splash);
     const rx=Math.abs(side.x-p.x)/Math.SQRT2,ry=Math.abs(edge.y-p.y)/Math.SQRT2;
     if(rx<=0||ry<=0||p.x+rx<0||p.x-rx>view.w||p.y+ry<0||p.y-ry>view.h)continue;
     ctx.save();ctx.fillStyle='#ed713b';ctx.strokeStyle='#ffb74c';ctx.lineWidth=2;
     ctx.beginPath();ctx.ellipse(p.x,p.y,rx,ry,0,0,Math.PI*2);ctx.globalAlpha=.12;ctx.fill();ctx.globalAlpha=.85;ctx.stroke();ctx.restore();
     R.tacToastTrace.warningDraws++;
   }
   for(const z of R.tacZones){const p=toScreen(z.x,z.y),r=cam.s*z.radius,def=shop[z.key];ctx.save();ctx.fillStyle=def.color;ctx.strokeStyle=def.color;ctx.lineWidth=2;ctx.globalAlpha=.18;ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*ISO,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.85;ctx.stroke();ctx.font=Math.max(16,cam.s*.38)+'px sans-serif';ctx.textAlign='center';ctx.fillText(def.icon,p.x,p.y);ctx.restore();}
 };
 // Visual-only enlargement: keeping the 2x2 footprint is important for
 // existing packed bases. Scale the original art and all fitted attachments
 // around the same anchor; projectile hit position / damage are unchanged.
 const oldTurretArt=drawTurret,oldToastShot=drawShot;
 drawTurret=function(b,c,dead,atHome){
   if(b.k!=='mortar'||dead||screen==='raid'&&!local())return oldTurretArt.apply(this,arguments);
   const p=toScreen(c.x,c.y),scale=1.35;
   ctx.save();ctx.translate(p.x,p.y);ctx.scale(scale,scale);ctx.translate(-p.x,-p.y);
   try{return oldTurretArt.apply(this,arguments);}finally{ctx.restore();}
 };
 drawShot=function(s){
   if(s.kind!=='toast'||!local())return oldToastShot(s);
   if(s.mortarAmmo==='durian'||s.mortarAmmo==='watermelon'){
     const p=toScreen(s.x,s.y,s.z),g=toScreen(s.x,s.y),r=SHOT.toast[1]*1.7*cam.s/40;
     if(p.x<-3*r||p.y<-3*r||p.x>view.w+3*r||p.y>view.h+3*r)return;
     ctx.save();ctx.fillStyle='rgba(0,0,0,.18)';ctx.beginPath();ctx.ellipse(g.x,g.y,r,r*.5,0,0,Math.PI*2);ctx.fill();ctx.translate(p.x,p.y);ctx.rotate(s.t*3);ctx.beginPath();
     if(s.mortarAmmo==='durian'){ctx.fillStyle='#d1a64a';ctx.strokeStyle='#6b7627';for(let i=0;i<24;i++){const a=i*Math.PI/12,value=i%2?r*.76:r;i?ctx.lineTo(Math.cos(a)*value,Math.sin(a)*value):ctx.moveTo(Math.cos(a)*value,Math.sin(a)*value);}ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#82913f';ctx.fillRect(-r*.12,-r*1.1,r*.24,r*.35);}
     else{ctx.fillStyle='#61a745';ctx.strokeStyle='#225f32';ctx.ellipse(0,0,r,r*.78,0,0,Math.PI*2);ctx.fill();ctx.lineWidth=Math.max(1,r*.13);ctx.stroke();for(const x of [-.43,0,.43]){ctx.beginPath();ctx.ellipse(x*r,0,r*.14,r*.69,0,0,Math.PI*2);ctx.stroke();}}
     ctx.restore();return;
   }
   const prev=SHOT.toast[1];SHOT.toast[1]=prev*1.7;
   try{return oldToastShot(s);}finally{SHOT.toast[1]=prev;}
 };
 // Original native toast sprite animates up from its covered hatch. Owner can
 // see the normal tower; attacker cannot render or select a hidden one.
 const oldDraw=drawBuilding;
 function shelter(b){
   const p=toScreen(b.x+1,b.y+1),s=cam.s/35;
   ctx.save();ctx.translate(p.x,p.y);ctx.scale(s,s);
   const poly=(pts,color)=>{ctx.fillStyle=color;ctx.beginPath();pts.forEach((q,i)=>i?ctx.lineTo(...q):ctx.moveTo(...q));ctx.closePath();ctx.fill();};
   ctx.globalAlpha=b.dead?.42:1;
   poly([[-42,2],[0,23],[42,2],[0,-19]],'#624e35');
   poly([[-36,-12],[0,6],[36,-12],[0,-29]],'#b2ad76');
   poly([[-36,-12],[0,6],[0,22],[-36,3]],'#73794e');
   poly([[0,6],[36,-12],[36,3],[0,22]],'#414f3e');
   poly([[-29,-20],[0,-5],[29,-20],[0,-35]],'#d7d8a5');
   poly([[-29,-20],[0,-5],[0,6],[-29,-9]],'#9a9e64');
   poly([[0,-5],[29,-20],[29,-9],[0,6]],'#667556');
   poly([[-8,9],[8,1],[8,14],[-8,22]],'#263a37');
   poly([[-7,9],[7,2],[7,6],[-7,14]],'#e7be55');
   for(let i=0;i<3;i++)poly([[-25+i*9,-9],[-19+i*9,-6],[-19+i*9,-2],[-25+i*9,-5]],'#343c36');
   ctx.restore();
 }
 drawBuilding=function(b,scene){
   if(b.k==='bunker')return shelter(b);
   if(local()&&scene===R&&b.tacMortar&&!b.dead){
     if(buried(b))return;
     if(b.tacMortar.phase==='rise'){
       const q=Math.max(0,Math.min(1,(R.aidClock-(b.tacMortar.riseAt||0))/T.MORTAR.telegraph));
       ctx.save();ctx.translate(0,(1-q)*cam.s*.8);ctx.globalAlpha*=.25+.75*q;
       try{return oldDraw(b,scene);}finally{ctx.restore();}
     }
   }
   return oldDraw(b,scene);
 };
 const oldPreview=basePreview;
 basePreview=function(el,base){
   // A versioned server response must omit underground coordinates before they
   // reach the opponent. This only filters a staged visual preview.
   if(base.tacticsVersion===1)return oldPreview(el,{...base,layout:base.layout.filter(b=>b.k!=='mortar')});
   return oldPreview(el,base);
 };
 // Choose the existing map overview in battle; keep exact terrain and overlays.
 const oldGround=drawGround;
 drawGround=function(want){
   if(!local()||screen!=='raid')return oldGround(want);
   const art=CUR.art?landArt(CUR.art):null;
   if(art){const mid=toScreen(MAP/2,MAP/2),s=cam.s,w=LAND_WIDE*s,h=LAND_TALL*s;ctx.fillStyle=CUR.sky;ctx.fillRect(0,0,view.w,view.h);if(art.whole.ok)ctx.drawImage(art.whole,mid.x-w/2,mid.y-h/2,w,h);}
   else{const theme=groundTheme(),o=landSmall(theme),q=cam.s/o.s,ox=view.w/2+cam.x,oy=view.h/2+cam.y;ctx.fillStyle=CUR.sky||GROUNDS[theme].outer[1];ctx.fillRect(0,0,view.w,view.h);ctx.drawImage(o.cv,ox+o.x*q,oy+o.y*q,o.cv.width*q,o.cv.height*q);}
   drawLandOverlays();
 };
 window.DuckTacticsLab={version:1,mortarAmmo,setMortarAmmo,brew,research,capacity,available,cast:castTactical,inventory:()=>JSON.parse(JSON.stringify(book())),status:()=>local()?{toastTrace:{...R.tacToastTrace},mortar:R.tacMortarLog,bunkers:R.buildings.filter(b=>b.k==='bunker').length,guardGroups:R.nestGuards?.groups?.map(g=>({id:g.nest.id,housing:g.housing,out:g.out,ids:g.list.map(a=>a.id)})),casts:R.tacCasts,pack:R.tacPack.map(s=>({...s})),cooldown:Math.max(0,R.tacNext-R.aidClock)}:null};
})();
