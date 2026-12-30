/* Connected island client — local staging only. Do not append to live manifests.
   Deliberately separate from D, the existing save, wallet, normal raid and nest. */
(function(root,make){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=make;
  else {
    root.DuckIslandConnected=make;
    if(root.DUCK_ISLAND_CONNECTED_STAGE===true)make.install(root);
  }
})(typeof window==='object'?window:globalThis,(function(){
  'use strict';
  const writeOps=new Set(['islandDonate','islandHoney','islandUpgrade','islandWithdraw','islandRecall','islandWarStart']);
  const copy=o=>JSON.parse(JSON.stringify(o));
  function create({call,storage,key,nonce}){
    const empty=()=>({op:null,battle:null,result:null});
    function load(){const raw=storage.getItem(key);return raw?JSON.parse(raw):empty();}
    function save(x){storage.setItem(key,JSON.stringify(x));}
    let busy=false;
    async function once(fn){if(busy)throw Error('Request in progress');busy=true;try{return await fn();}finally{busy=false;}}
    async function sendPending(s){
      const op=s.op;
      const value=await call(op.name,op.payload);
      if(op.name==='islandWarStart'){
        if(!value?.id||!value.battle?.islandWar||!Number.isFinite(value.remaining))throw Error('Invalid war ticket');
        s.battle={id:value.id,battle:value.battle,deadline:Date.now()+value.remaining-3500,events:[],ticks:0,submitted:false};
      }
      s.op=null;save(s);return value;
    }
    return {
      state:()=>call('islandState',{}), journal:load,
      async mutate(name,payload={}){
        if(!writeOps.has(name))throw Error('Unsupported operation');
        return once(async()=>{const s=load();if(s.op)throw Error('Retry or resolve the previous request first');
          if(name==='islandWarStart'&&s.battle)throw Error('Previous battle not settled');
          s.op={name,payload:{...copy(payload),nonce:nonce()}};save(s);
          return sendPending(s);
        });
      },
      retry:()=>once(async()=>{const s=load();if(!s.op)return null;return sendPending(s);}),
      // A client-only discard loses the nonce and can duplicate a committed
      // donation after a timeout. Resolve or cancel it atomically at server.
      discard:()=>once(async()=>{const s=load();if(!s.op)return null;
        if(s.op.name==='islandWarStart')throw Error('War ticket must be recovered');
        const outcome=await call('islandCancelOp',{name:s.op.name,nonce:s.op.payload.nonce});
        if(outcome?.cancelled!==true&&outcome?.committed!==true)throw Error('Unknown cancellation receipt');
        s.op=null;save(s);return outcome;
      }),
      link:prove=>once(async()=>{
        if(typeof prove!=='function')throw Error('Account proof unavailable');
        const c=await call('islandLinkChallenge',{});
        if(c?.linked===true)return c;
        if(!/^[a-f0-9]{64}$/.test(c?.challenge||'')||!Number.isFinite(c.expires)||c.expires<=Date.now())throw Error('Invalid or expired account challenge');
        await prove(c.challenge);
        const linked=await call('islandLinkComplete',{challenge:c.challenge});
        if(linked?.linked!==true)throw Error('Account link not confirmed');
        return linked;
      }),
      queue:size=>once(()=>call('islandWarQueue',{size})),
      claim:id=>once(()=>call('islandWarClaim',{id})),
      record(events,ticks){
        const s=load();if(!s.battle||s.battle.submitted)return;
        if(!Array.isArray(events)||events.length>5000||!Number.isSafeInteger(ticks)||ticks<0)throw Error('Invalid replay');
        s.battle.events=copy(events);s.battle.ticks=ticks;save(s);
      },
      finish:()=>once(async()=>{
        const s=load(),b=s.battle;if(!b)return s.result;
        const result=await call('islandWarFinish',b.submitted?{id:b.id}:{id:b.id,events:b.events,ticks:b.ticks});
        if(result.pending){b.submitted=true;save(s);return result;}
        if(!Number.isInteger(result.points)||result.points<0||result.points>100)throw Error('Invalid result');
        s.result=result;s.battle=null;save(s);return result;
      })
    };
  }
  function install(w){
    // No live endpoint, test-device origin only. Refuse production even if this
    // file were accidentally included in the public client.
    const loopback=url=>/^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?(?:\/|$)/.test(String(url));
    if(!loopback(w.location.href)||!loopback(w.RAID_SERVER?.url)||w.DUCK_ISLAND_CONNECTED_STAGE!==true)return false;
    if(!['allyProfile','allianceCall','saveRaidProgress','flushRaidProgress','finishPlayerRaid','enterRaid','goHome','allyRoster','raidHud'].every(k=>typeof w[k]==='function'))return false;
    const t=(th,en)=>typeof w.kitText==='function'?w.kitText(th,en):en;
    const ctl=create({call:(n,p)=>w.allianceCall(n,p),storage:w.localStorage,
      key:w.SAVE_KEY+'.island-connected-stage.v1',nonce:()=>w.crypto.randomUUID()});
    const isWar=()=>!!w.R?.online?.islandWar;
    const rawRoster=w.allyRoster,rawEnter=w.enterRaid,rawSave=w.saveRaidProgress,rawFlush=w.flushRaidProgress,rawFinish=w.finishPlayerRaid,rawGo=w.goHome,rawHud=w.raidHud,rawProfile=w.allyProfile;
    let bigRoster=false,busy=false,opened=0,notice='',runningFinish=false;
    // The newer normal-raid ticket can also reserve a clan loan. Preserve old
    // personal nest inventory when the attacking group belongs to the island.
    const rawCall=w.raidCall,rawSpend=w.allianceSpendNest;
    if(typeof rawCall==='function')w.raidCall=function(name,data){return rawCall.call(this,name,name==='startAttack'?{...data,islandVersion:1}:data);};
    if(typeof rawSpend==='function')w.allianceSpendNest=function(){if(w.R?.online?.islandLoan)return;return rawSpend.apply(this,arguments);};
    // Keep decoding old in-flight tickets at their original size; the new server
    // caps new loans at 80 and returns unused overflow without deleting it.
    w.allyRoster=function(list){return bigRoster?(Array.isArray(list)?list:[]).filter(x=>x&&Object.hasOwn(w.U,x.k)&&!w.U[x.k].hero&&!w.U[x.k].hidden).slice(0,120):rawRoster.apply(this,arguments);};
    w.enterRaid=function(n,online){bigRoster=!!(online?.islandWar||online?.islandSupport);try{return rawEnter.apply(this,arguments);}finally{bigRoster=false;}};
    // Never use normal playerAttack, normal finishAttack, raid loot, medals,
    // personal-nest settlement, or D.army for an island war.
    function checkpoint(){
      try{ctl.record(w.R.events,w.R.tick);}
      catch(e){notice=t('บันทึกผลชั่วคราวไม่ได้','Could not save the replay');w.toast(notice);}
    }
    w.saveRaidProgress=function(){if(isWar())checkpoint();else return rawSave.apply(this,arguments);};
    w.flushRaidProgress=function(){if(isWar())checkpoint();else return rawFlush.apply(this,arguments);};
    w.duckPause=w.flushRaidProgress;
    w.goHome=function(){if(isWar()){checkpoint();w.R.drill=true;}return rawGo.apply(this,arguments);};
    w.raidHud=function(){
      if(!isWar())return rawHud.apply(this,arguments);
      const r=w.R,top=w.$('raid-top'),txt=t('สงครามพันธมิตร · ทำลาย ','Alliance war · Damage ')+Math.floor((r.pct||0)*100)+'% · '+w.clock(Math.max(0,r.time)*1000);
      if(top.textContent!==txt)top.textContent=txt;
      w.refreshCommandButton();
    };
    function showResult(v){
      w.openSheet(t('ผลสงครามพันธมิตร','Alliance war result'),body=>{
        line(body,v?.pending?t('กำลังตรวจสอบผล ลองใหม่ได้โดยไม่เสียสิทธิ์','Verifying battle. Retry without spending another attempt.'):v?t('คะแนนที่ตรวจสอบแล้ว: ','Verified score: ')+v.points+'/100':notice);
        if(v&&!v.pending&&v.breakdown)for(const [k,th,en,max] of [['structures','สิ่งปลูกสร้าง','Buildings',40],['hq','กองบัญชาการ','HQ',30],['towers','ป้อม','Towers',20],['guards','ทหารรักษาเกาะ','Guards',10]])line(body,t(th,en)+' '+v.breakdown[k]+'/'+max);
        if(!v||v.pending)button(body,t('ตรวจผลอีกครั้ง','Check again'),()=>finish(),false);
        button(body,t('กลับฐาน','Return home'),()=>{w.goHome();open();},false);
      });
    }
    async function finish(){
      if(runningFinish)return;runningFinish=true;
      try{const value=await ctl.finish();if(isWar()&&w.R.over)showResult(value);else open();}
      catch(e){notice=t('บันทึกผลไว้แล้ว ลองตรวจอีกครั้ง','Replay saved. Check again.');if(isWar())showResult(null);else open();}
      finally{runningFinish=false;}
    }
    w.finishPlayerRaid=function(){
      if(!isWar())return rawFinish.apply(this,arguments);
      checkpoint();w.adsBattle(false);w.interruptGesture();w.canvas.inert=true;w.$('raid-ui').inert=true;finish();
    };
    function element(tag,txt,cls){const x=w.document.createElement(tag);if(txt!==undefined)x.textContent=String(txt);if(cls)x.className=cls;return x;}
    function line(body,txt){body.appendChild(element('p',txt,'note'));}
    function button(body,txt,action,disabled=false){
      const b=element('button',txt,'btn green');b.type='button';b.disabled=disabled;b.style.margin='4px';b.onclick=action;body.appendChild(b);return b;
    }
    function number(body,min,max,initial){const n=element('input');n.type='number';n.min=min;n.max=max;n.value=initial;n.style.cssText='width:70px;padding:6px;margin:4px';body.appendChild(n);return n;}
    function qty(n,min,max){const v=Number(n.value);if(!Number.isSafeInteger(v)||v<min||v>max)throw Error(t('จำนวนไม่ถูกต้อง','Invalid quantity'));return v;}
    const title=()=>t('🏝 เกาะพันธมิตร (ทดสอบ)','🏝 Alliance island (staging)');
    const live=stamp=>stamp===opened&&w.screen==='home'&&w.sheetOpen()&&w.$('sheet').dataset.title===title();
    function launch(){
      const b=ctl.journal().battle;
      if(!b||b.submitted||b.deadline<=Date.now()||w.D.playerAttack||w.screen!=='home'){finish();return;}
      if(!w.FIELDS[b.battle.field?.map])throw Error(t('แผนที่ไม่รองรับ','Unsupported map'));
      w.closeSheet();w.enterRaid(0,{...b.battle,localDeadline:b.deadline});
    }
    async function action(fn,start=false){
      if(busy)return;busy=true;
      try{await fn();notice='';if(start)launch();else open();}
      catch(e){notice=String(e.message||e);open();}
      finally{busy=false;}
    }
    function draw(body,s){
      body.style.cssText='overflow-y:auto;display:block;overscroll-behavior:contain;padding:8px 12px';
      if(notice)line(body,notice);
      const j=ctl.journal(),limits=s.limits,war=s.war,off=!!j.op||!!j.battle;
      const visual=element('img');visual.src='assets/clan_island.webp';visual.alt=t('เกาะพันธมิตร','Alliance island');visual.style.cssText='display:block;width:100%;max-height:220px;object-fit:contain;border-radius:12px';body.appendChild(visual);
      line(body,t('เลเวลเกาะ ','Island level ')+s.level+' · 🍯 '+s.honey);
      line(body,t('กำลังพลบนเกาะ ','Island housing ')+limits.stock+'/'+limits.capacity+' · '+t('สำรอง ','Reserve ')+limits.reserve);
      line(body,t('ขอทหารได้อีก ','Trips remaining ')+limits.remaining+'/'+limits.trips+' · '+t('พื้นที่ต่อครั้ง ','Housing per trip ')+limits.housing);
      button(body,t('ดูแผนที่สนามจริง','Scout the actual island'),()=>{
        w.closeSheet();const el=w.scoutFrame('base visiting');w.basePreview(el,{layout:s.map.buildings,field:s.map.field,ground:0});},false);
      if(j.op){
        line(body,t('คำขอเดิมยังไม่ยืนยัน กรุณาตรวจสอบก่อนส่งใหม่','Previous request not confirmed. Retry before another action.'));
        button(body,t('ลองคำขอเดิม','Retry same request'),()=>action(()=>ctl.retry(),j.op.name==='islandWarStart'));
        button(body,t('ยกเลิกการลองซ้ำและโหลดสถานะ','Stop retrying and refresh'),()=>action(()=>ctl.discard()),j.op.name==='islandWarStart');
      }
      if(j.battle)button(body,t('ส่งผลการบุกที่บันทึกไว้','Settle saved war replay'),()=>finish());
      if(j.result)line(body,t('ผลล่าสุด ','Last verified score ')+j.result.points+'/100');
      body.appendChild(element('h3',t('กำลังสนับสนุน','Reinforcements')));
      for(const [k,n] of Object.entries(s.stock||{})){
        if(n<=0||!Object.hasOwn(w.U,k))continue;
        const row=element('div');line(row,w.U[k].name+' × '+n);
        const cap=Math.max(0,Math.min(n,80,Math.floor(Math.min(80,limits.housing,limits.available??limits.housing)/(w.U[k].space||1))));
        const count=number(row,1,Math.max(1,cap),1);
        for(const purpose of ['attack','defense'])button(row,purpose==='attack'?t('ขอไปบุก','Borrow for attack'):t('ขอไปป้องกัน','Borrow for defense'),()=>action(()=>ctl.mutate('islandWithdraw',{k,qty:qty(count,1,cap),purpose})),off||!limits.remaining||cap<1);
        body.appendChild(row);
      }
      for(const loan of s.loans||[]){
        line(body,(loan.purpose==='attack'?t('ช่วยบุก','Attack'):t('ป้องกัน','Defense'))+' · '+loan.troops.length);
        button(body,t('เรียกกลับเกาะ','Recall to island'),()=>action(()=>ctl.mutate('islandRecall',{id:loan.id})),off||loan.inBattle);
      }
      body.appendChild(element('h3',t('คลังทหารที่ยืนยันแล้ว (ทดสอบ)','Verified troop allocation (staging)')));
      const armyInputs=[];
      for(const [k,n] of Object.entries(s.inventory?.troops||{})){
        if(!n||!Object.hasOwn(w.U,k))continue;
        const row=element('div');line(row,w.U[k].name+' × '+n);
        const count=number(row,0,Math.min(n,360),Math.min(n,1));armyInputs.push([k,count,Math.min(n,360)]);
        button(row,t('ส่งไปเกาะ','Donate'),()=>action(()=>ctl.mutate('islandDonate',{k,qty:qty(count,1,Math.min(n,120))})),off);body.appendChild(row);
      }
      if(s.inventory?.honey){const n=number(body,1,Math.min(s.inventory.honey,1000000),1);button(body,t('มอบน้ำผึ้ง','Contribute honey'),()=>action(()=>ctl.mutate('islandHoney',{amount:qty(n,1,Math.min(s.inventory.honey,1000000))})),off);}
      if(['leader','co'].includes(s.role)&&s.level<15)button(body,t('อัปเกรดเกาะ','Upgrade island'),()=>action(()=>ctl.mutate('islandUpgrade')),off);
      body.appendChild(element('h3',t('สงครามพันธมิตร','Alliance war')));
      line(body,({idle:t('รอเปิดจับคู่','Waiting to match'),queued:t('กำลังจับคู่','Matchmaking'),active:t('กำลังแข่งขัน','War active'),ended:t('สงครามสิ้นสุด','War ended')})[war.status]||war.status);
      if(war.end)line(body,new Date(war.end).toLocaleString());
      if(war.enemy)line(body,war.enemy.name+' · '+war.myScore+' : '+war.enemyScore+' · '+t('เหลือ ','Attacks left ')+war.remaining+'/'+war.quota);
      if(['leader','co'].includes(s.role)&&['idle','queued','ended'].includes(war.status)){
        const size=number(body,3,10,3);button(body,t('จับคู่สงคราม','Find war'),()=>action(()=>ctl.queue(qty(size,3,10))),off);
      }
      if(war.status==='active'&&war.eligible&&war.remaining>0)button(body,t('เปิดสนามรบ','Attack island'),()=>action(()=>ctl.mutate('islandWarStart',{army:Object.fromEntries(armyInputs.map(([k,n,max])=>[k,qty(n,0,max)]))}),true),off||!armyInputs.length);
      if(typeof w.DuckIslandAccountProof==='function')button(body,t('เชื่อมบัญชีรับรางวัล','Link reward account'),()=>action(()=>ctl.link(w.DuckIslandAccountProof)),off);
      if(war.status==='ended'&&war.eligible)button(body,t('ตรวจสิทธิ์รางวัล','Check reward entitlement'),()=>action(async()=>{
        const v=await ctl.claim(war.id);
        w.toast((v.diamondDelivered?t('โอนเพชรเข้าบัญชีแล้ว','Diamonds delivered to account'):t('บันทึกสิทธิ์แล้ว รอการโอน','Reward recorded, awaiting delivery'))+' 💎 '+v.diamonds+(v.itemPending?t(' · อุปกรณ์รอส่งมอบ',' · Items pending'):''));
      }),off);
      button(body,t('อัปเดตข้อมูล','Refresh'),open);
      button(body,t('กลับพันธมิตร','Back to clan'),w.allianceMenu);
    }
    function open(){
      const stamp=++opened;w.openSheet(title(),body=>line(body,t('กำลังโหลดเกาะ…','Loading island…')));
      ctl.state().then(s=>{if(live(stamp))w.openSheet(title(),body=>draw(body,s));},e=>{if(live(stamp))w.openSheet(title(),body=>{line(body,e.message);button(body,t('ลองใหม่','Retry'),open);button(body,t('กลับ','Back'),w.allianceMenu);});});
    }
    w.allyProfile=function(body,a,mine){rawProfile.apply(this,arguments);if(mine)button(body,t('🏝 เกาะพันธมิตร','🏝 Alliance island'),open);};
    return true;
  }
  return Object.assign(create,{install});
})());
