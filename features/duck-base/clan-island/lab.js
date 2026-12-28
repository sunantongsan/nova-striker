/* Lab ONLY. The patch builder appends rules and domain fixtures when DUCK_ISLAND_LAB=1.
   No player save, real army, wallet, alliance endpoint, or ad is written by this module. */
(function(root){
  'use strict';
  const rules=root.DuckIslandRules, domain=root.DuckIslandDomain;
  if(!rules||!domain||!root.DUCK_ISLAND_LAB)return;
  const lang=()=>document.documentElement.lang==='th', t=(th,en)=>lang()?th:en;
  const num=n=>Number(n).toLocaleString(lang()?'th-TH':'en-US');
  const catalog={fork:1,sling:1,balloon:5};
  const troops=[
    {k:'fork',th:'เป็ดส้อม',en:'Fork duck',art:'p_fork_pot.webp'},
    {k:'sling',th:'เป็ดหนังสติ๊ก',en:'Sling duck',art:'p_sling_pot.webp'},
    {k:'balloon',th:'เป็ดบอลลูน',en:'Balloon duck',art:'p_balloon.webp'}
  ];
  const facilities=[
    {id:'barracks',th:'กองฝึก',en:'Barracks',art:'b_barracks_1.webp',x:35,y:18,category:'structures',hp:22},
    {id:'forge',th:'โรงวิจัย',en:'Workshop',art:'b_workshop_1.webp',x:65,y:18,category:'structures',hp:22},
    {id:'tower1',th:'ป้อมฉีดน้ำ',en:'Water tower',art:'upgrade_watergun.webp',sheet:true,x:20,y:40,category:'towers',hp:26},
    {id:'hq',th:'กองบัญชาการ',en:'Headquarters',art:'b_alliance_1.webp',x:50,y:37,category:'hq',hp:36},
    {id:'tower2',th:'ป้อมพ่นไฟ',en:'Flame tower',art:'upgrade_flamecrew.webp',sheet:true,x:80,y:40,category:'towers',hp:26},
    {id:'camp',th:'ค่ายทหาร',en:'Garrison',art:'b_camp_1.webp',x:32,y:66,category:'structures',hp:22},
    {id:'honey',th:'คลังน้ำผึ้ง',en:'Honey supply',art:'b_honeypump_1.webp',x:68,y:66,category:'structures',hp:22},
    {id:'guards',th:'ทหารรักษาเกาะ',en:'Island guards',art:'p_fork_pot.webp',x:50,y:58,category:'guards',hp:18}
  ];
  const targets=facilities.map(({id,category})=>({id,category}));
  const style=document.createElement('style');style.textContent=`
  #duck-island-lab{position:fixed;inset:0;z-index:2147483000;background:#f5f4de;color:#294235;display:flex;flex-direction:column;overflow:hidden;font:600 14px system-ui,sans-serif;touch-action:auto;user-select:none}
  #duck-island-lab *{box-sizing:border-box}
  #duck-island-lab button{font:inherit;cursor:pointer;min-height:38px;border:1px solid #c8cf9e;border-bottom:3px solid #baae80;border-radius:10px;color:#264335;background:#fff9e8;padding:6px 10px}
  #duck-island-lab button:active{transform:translateY(2px);border-bottom-width:1px}
  #duck-island-lab button:disabled{opacity:.42;cursor:default}
  #duck-island-lab button.good{background:#81d19b;border-color:#55966a;color:#173d27}
  #duck-island-lab button.gold{background:#ffe18c;border-color:#d3a54f;color:#553d19}
  #duck-island-lab .il-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px max(12px,env(safe-area-inset-left));background:#fff8dc;border-bottom:2px solid #e6c487;flex:none}
  #duck-island-lab .il-head strong{font-size:18px;display:block}
  #duck-island-lab .il-head small{color:#926127;font-size:11px}
  #duck-island-lab .il-head button{min-width:44px}
  #duck-island-lab .il-layout{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1.5fr) minmax(260px,1fr);overflow:hidden}
  #duck-island-lab .il-map-wrap{display:flex;align-items:center;background:#169cba;justify-content:center;min-height:0;position:relative}
  #duck-island-lab .il-map{width:100%;max-height:100%;aspect-ratio:3/2;background:url(assets/clan_island.webp) center/100% 100% no-repeat;position:relative;overflow:hidden}
  #duck-island-lab .il-site{position:absolute;width:15%;height:25%;min-height:0;padding:0;transform:translate(-50%,-50%);background:none;border:none;display:flex;align-items:center;justify-content:center;flex-direction:column}
  #duck-island-lab .il-site:active{transform:translate(-50%,-47%)}
  #duck-island-lab .il-site.hq{width:23%;height:35%}
  #duck-island-lab .il-site.guard{width:8%;height:15%}
  #duck-island-lab .il-site img,.il-sprite{width:100%;height:90%;object-fit:contain;filter:drop-shadow(0 2px 1px #43381166)}
  #duck-island-lab .il-sprite{aspect-ratio:1;background-size:100% 700%;background-position:top center;background-repeat:no-repeat;width:85%;height:auto}
  #duck-island-lab .il-site span.il-name{color:#253b31;background:#fff9e8e8;border:1px solid #d1be80;border-radius:6px;white-space:nowrap;max-width:200%;font-size:clamp(8px,1.4vw,12px);line-height:1.25;padding:2px 4px}
  #duck-island-lab .il-site.dead{opacity:.3;filter:grayscale(1)}
  #duck-island-lab .il-site.hit{filter:drop-shadow(0 0 7px #fff18d)}
  #duck-island-lab .il-map-label{position:absolute;top:6px;left:7px;padding:5px 9px;border-radius:9px;color:white;background:#155c77dc;font-size:12px}
  #duck-island-lab .il-panel{overflow:auto;overscroll-behavior:contain;touch-action:pan-y;min-width:0;padding:10px 12px;background:#fff9e8}
  #duck-island-lab .il-nav{display:flex;gap:5px;position:sticky;top:0;z-index:1;background:#fff9e8;padding-bottom:8px}
  #duck-island-lab .il-nav button{flex:1;font-size:12px;min-width:0;padding:5px}
  #duck-island-lab h3{font-size:17px;margin:10px 0 5px}
  #duck-island-lab p{font-weight:500;line-height:1.4;margin:5px 0}
  #duck-island-lab .il-cards{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:7px 0}
  #duck-island-lab .il-card{background:white;border:1px solid #e3d8ad;border-radius:10px;padding:8px;min-width:0}
  #duck-island-lab .il-card small{color:#607861;font-size:11px;display:block}
  #duck-island-lab .il-card b{font-size:20px;display:block;margin-top:1px}
  #duck-island-lab .il-actions{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
  #duck-island-lab .il-actions button{flex:1}
  #duck-island-lab .il-troops{display:grid;gap:6px}
  #duck-island-lab .il-troop{background:white;display:grid;grid-template-columns:38px 1fr auto;align-items:center;gap:6px;padding:6px;border:1px solid #e3d8ad;border-radius:10px}
  #duck-island-lab .il-troop img{width:36px;height:42px;object-fit:contain}
  #duck-island-lab .il-troop small{display:block;font-weight:500}
  #duck-island-lab .il-troop input{width:52px;height:36px;border:1px solid #b5c6a1;border-radius:8px;padding:5px;font:inherit;color:#294235;background:#f7fbed}
  #duck-island-lab .il-notice{margin-top:8px;background:#edf3d4;border:1px solid #d3e3ae;border-radius:8px;padding:8px;line-height:1.3;font-size:12px}
  #duck-island-lab .il-meter{height:8px;border-radius:6px;background:#e4e8c8;overflow:hidden;margin:4px 0}
  #duck-island-lab .il-meter i{display:block;height:100%;background:#79c48f}
  #duck-island-lab .il-choice{border-left:3px solid #7fb49d;padding-left:8px}
  @media(max-aspect-ratio: 1/1){#duck-island-lab .il-layout{display:flex;flex-direction:column}#duck-island-lab .il-map-wrap{flex:none;width:100%;max-height:43dvh;aspect-ratio:3/2}#duck-island-lab .il-map{height:100%;width:auto;max-width:100%}#duck-island-lab .il-panel{flex:1}#duck-island-lab .il-site span.il-name{font-size:9px}}
  @media(min-aspect-ratio: 1/1) and (max-height:500px){#duck-island-lab .il-map{width:auto;height:100%;max-width:100%}#duck-island-lab .il-head{padding-block:3px}#duck-island-lab .il-panel{padding:6px 9px}}
  `;document.head.append(style);
  let state=null,rootEl=null,panel=null,tab='island',notice='',selection='hq',battle=null,seq=0;
  const newId=()=> 'test-op-'+Date.now()+'-'+(++seq);
  const members=(name)=>[{id:name,role:'leader',hq:5},{id:name+'2',role:'member',hq:5},{id:name+'3',role:'member',hq:5}];
  function reset(){
    const time=Date.UTC(2026,11,28,9);
    const a=domain.clan({id:'gold',level:1,members:members('me'),stock:{fork:30,sling:20,balloon:6},honey:10000});
    const b=domain.clan({id:'blue',level:1,members:members('rival'),stock:{fork:30,sling:20,balloon:6},honey:10000});
    state={a,b,now:time,army:{fork:30,sling:25,balloon:4},privateHoney:20000,war:null,mode:'attack',reward:null};
    tab='island';notice='';selection='hq';battle=null;seq=0;
  }
  function el(tag,cls,txt){const o=document.createElement(tag);if(cls)o.className=cls;if(txt!==undefined)o.textContent=txt;return o;}
  function btn(txt,fn,cls='',disabled=false){const b=el('button',cls,txt);b.type='button';b.disabled=disabled;b.onclick=()=>{try{fn();}catch(e){notice=t('ดำเนินการไม่ได้: ','Cannot complete: ')+e.message;render();}};return b;}
  function stat(parent,label,value){const e=el('div','il-card');e.append(el('small','',label),el('b','',value));parent.append(e);}
  function cards(parent,arr){const e=el('div','il-cards');arr.forEach(([l,v])=>stat(e,l,v));parent.append(e);}
  function meter(parent,a,b){const m=el('div','il-meter'),i=el('i');i.style.width= Math.min(100,b?100*a/b:0)+'%';m.append(i);parent.append(m);}
  function note(txt){notice=txt;render();}
  function update(c){state.a=c.state;}
  function drawMap(map){
    map.append(el('div','il-map-label',battle?t('เกาะคู่แข่ง • ซ้อมจำลอง','Rival island • Practice'):t('เกาะพันธมิตร • Lv ','Alliance island • Lv ')+state.a.level));
    facilities.forEach(f=>{
      const destroyed=battle&&battle.hp[f.id]===0;
      const b=btn('',()=>{if(battle){strike(f.id);return;}selection=f.id;tab='island';render();},'il-site '+(f.id==='hq'?'hq ':'')+(f.id==='guards'?'guard ':'')+(destroyed?'dead':'')+(selection===f.id&&!battle?' hit':''),!!destroyed);
      b.style.left=f.x+'%';b.style.top=f.y+'%';b.setAttribute('aria-label',t(f.th,f.en));
      const pic=f.sheet?el('div','il-sprite'):el('img','');
      if(f.sheet)pic.style.backgroundImage='url(assets/'+f.art+')';else{pic.src='assets/'+f.art;pic.alt='';pic.draggable=false;}
      b.append(pic,el('span','il-name',t(f.th,f.en)+(battle?' '+battle.hp[f.id]+'/'+f.hp:'')));map.append(b);
    });
  }
  function island(){
    const l=rules.limits(state.a.level),a=domain.available(state.a,catalog,state.now,'me');
    cards(panel,[[t('ระดับเกาะ','Island level'),state.a.level+'/15'],[t('น้ำผึ้งส่วนกลาง','Clan honey'),num(state.a.honey)],[t('กำลังพลในเกาะ','Garrison capacity'),a.stock+'/'+l.capacity],[t('กำลังสำรอง','Guard reserve'),a.reserved]]);
    meter(panel,a.stock,l.capacity);const f=facilities.find(x=>x.id===selection);
    panel.append(el('h3','',t(f.th,f.en)));
    const descriptions={hq:t('อัปเกรดเกาะเพื่อเพิ่มความจุและสิทธิ์เบิกกำลัง','Upgrade the island to increase housing and daily support.'),camp:t('รวมกำลังจากสมาชิกและส่งไปช่วยรบหรือป้องกันฐาน','Pool donations and deploy attack or defense support.'),honey:t('น้ำผึ้งบริจาคใช้สำหรับอัปเกรดเกาะ','Donated honey pays for island upgrades.'),forge:t('พิมพ์เขียวจากสงครามจะส่งเข้าคลังวิจัย','War blueprints will go to the research inventory.')};
    panel.append(el('p','il-choice',descriptions[f.id]||t('สิ่งก่อสร้างส่วนกลางและเป้าหมายในสงคราม','Shared facility and war target.')));
    if(state.a.level<15){const cost=rules.upgradeCost(state.a.level);panel.append(btn(t('อัปเกรดเกาะ · ','Upgrade island · ')+num(cost)+' 🍯',()=>{update(domain.upgrade(state.a,'me',newId()));note(t('อัปเกรดสำเร็จ','Island upgraded'));},'gold',state.a.honey<cost));}
    const actions=el('div','il-actions');actions.append(btn(t('บริจาค 5,000 🍯','Donate 5,000 🍯'),()=>{const x=domain.giveHoney(state.a,'me',newId(),5000,state.privateHoney);update(x);state.privateHoney-=x.result.debitHoney;note(t('บริจาคสำเร็จ','Donation recorded'));},'',state.privateHoney<5000),btn(t('จัดการกำลังพล','Manage troops'),()=>{tab='troops';render();},'good'));panel.append(actions);
    panel.append(el('p','',t('น้ำผึ้งส่วนตัวทดลอง ','Test personal honey ')+num(state.privateHoney)));
  }
  function troopPanel(){
    const a=domain.available(state.a,catalog,state.now,'me');
    cards(panel,[[t('สิทธิ์วันนี้','Daily withdrawals'),a.remaining+'/'+a.withdrawals],[t('ต่อครั้ง','Housing per trip'),a.housing],[t('เบิกได้จากเกาะ','Available housing'),a.free],[t('สำรองป้องกัน','Reserved guards'),a.reserved]]);
    panel.append(el('h3','',t('ส่งหรือเบิกกำลังพล','Transfer troops')));
    const rows=el('div','il-troops'),inputs={};
    troops.forEach(u=>{const r=el('div','il-troop'),im=el('img',''),v=el('div','');im.src='assets/'+u.art;im.alt='';v.append(el('b','',t(u.th,u.en)),el('small','',t('ค่าย ','Camp ')+(state.army[u.k]||0)+' · '+t('เกาะ ','Island ')+(state.a.stock[u.k]||0)+' · '+catalog[u.k]+' '+t('ช่อง','space')));
      const q=el('input','');q.type='number';q.min='0';q.max='120';q.step='1';q.value='0';q.setAttribute('aria-label',t(u.th,u.en));inputs[u.k]=q;r.append(im,v,q);rows.append(r);});panel.append(rows);
    const quantities=()=>Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,Number(v.value)]).filter(([,q])=>q!==0));
    const actions=el('div','il-actions');actions.append(btn(t('ส่งเข้าเกาะ','Donate'),()=>{const x=domain.donate(state.a,'me',newId(),quantities(),state.army,catalog);update(x);Object.entries(x.result.debitTroops).forEach(([k,q])=>state.army[k]-=q);note(t('เพิ่มกำลังในเกาะแล้ว','Garrison reinforced'));},'good'),
      ...['attack','defense'].map(mode=>btn(mode==='attack'?t('เบิกช่วยรบ','Borrow attack'):t('เบิกป้องกัน','Borrow defense'),()=>{update(domain.withdraw(state.a,'me',newId(),mode,quantities(),state.now,catalog));note(t('จัดกำลังสำเร็จ','Support assigned'));},'gold',a.remaining===0)));panel.append(actions);
    for(const l of state.a.lent.filter(x=>!x.closed)){const row=el('div','il-card');row.append(el('b','',l.mode==='attack'?t('กำลังช่วยรบ','Attack support'):t('กำลังป้องกัน','Defense support')),el('p','',Object.entries(l.troops).map(([k,q])=>k+' ×'+q).join(' · ')),btn(t('เรียกกลับ (ทดสอบ)','Recall (lab)'),()=>{state.a=domain.closeAssignment(state.a,l.id,l.troops,catalog);note(t('ทหารกลับเกาะแล้ว','Troops returned'));}));panel.append(row);}
    panel.append(btn(t('เลื่อนไปวันถัดไป (ทดสอบ)','Next day (lab)'),()=>{state.now+=rules.DAY;note(t('เปลี่ยนวันจำลอง','Lab day advanced'));}));
  }
  function warPanel(){
    if(battle){
      cards(panel,[[t('พลังโจมตีที่เหลือ','Attack orders'),battle.orders],[t('กำลังรบที่เหลือ','Combat strength'),battle.strength],[t('คะแนน','Score'),rules.score(targets,Object.keys(battle.hp).filter(k=>!battle.hp[k])).total+'/100']]);
      panel.append(el('p','',t('แตะสิ่งก่อสร้างหรือกองทหารบนแผนที่เพื่อโจมตี ทดสอบระบบนับคะแนนเท่านั้น','Tap a facility or guards on the map to strike. This is a score-system test, not the live RTS.')));
      panel.append(btn(t('จบการซ้อม','Finish practice'),finish,'gold'));return;
    }
    const w=state.war;
    if(!w){panel.append(el('h3','',t('สงครามชิงเกาะ','Island war')),el('p','',t('สงคราม 3 วัน · 2 รอบ/สัปดาห์ · จับคู่กำลังใกล้เคียงกัน','3-day wars · twice a week · balanced rosters')),btn(t('จับคู่ทดลอง 3 ต่อ 3','Test match 3 vs 3'),()=>{state.war=domain.match(state.a,state.b,state.now,state.a.members.map(m=>m.id),state.b.members.map(m=>m.id),targets,targets);note(t('จับคู่สำเร็จ','Practice match found'));},'good',!rules.windowAt(state.now)||rules.limits(state.a.level).attacks!==rules.limits(state.b.level).attacks));return;}
    const used=w.attacks.filter(a=>a.actor==='me'&&a.day===rules.day(state.now)).length;
    const active=state.now<w.end,ours=domain.total(w,'gold'),their=domain.total(w,'blue');
    cards(panel,[[t('เป็ดทอง','Gold ducks'),ours],[t('เป็ดฟ้า','Blue ducks'),their],[t('สิทธิ์โจมตีวันนี้','Attacks today'),Math.max(0,w.cap-used)+'/'+w.cap],[t('เวลาสงคราม','War time'),active?Math.ceil((w.end-state.now)/rules.DAY)+'d':t('จบแล้ว','Ended')]]);
    const ratio=ours+their;meter(panel,ours,ratio||1);
    panel.append(el('p','',t('สิ่งก่อสร้าง 40 · HQ 30 · ป้อม 20 · ทหาร 10','Structures 40 · HQ 30 · Towers 20 · Guards 10')));
    if(active){panel.append(btn(t('บุกเกาะคู่แข่ง (ทดลอง)','Practice raid'),start,'good',used>=w.cap),btn(t('เลื่อนไปวันถัดไป','Next day'),()=>{state.now+=rules.DAY;note(t('เปลี่ยนวันจำลอง','Lab day advanced'));}));}
    else if(!state.reward){panel.append(btn(t('ตรวจรางวัลทดลอง','Preview reward'),()=>{const v=domain.claim(state.war,'gold','me',state.now);state.war=v.state;state.reward=v.reward;render();},'gold',!w.attacks.some(a=>a.actor==='me'&&a.completed)));}
    if(state.reward)cards(panel,[[t('เพชรจำลอง','Test diamonds'),state.reward.diamonds],[t('ชิ้นส่วน / พิมพ์เขียว','Parts / blueprints'),state.reward.parts+' / '+state.reward.blueprints]]);
  }
  function start(){
    const tx=domain.begin(state.war,'gold','me',newId(),state.now);state.war=tx.state;
    battle={id:tx.attack.id,hp:Object.fromEntries(facilities.map(f=>[f.id,f.hp])),orders:10,strength:50};render();
  }
  function strike(id){
    if(!battle||!battle.orders||!battle.hp[id])return;
    const b=battle,tower=b.hp.tower1>0||b.hp.tower2>0,damage=Math.max(7,Math.round(b.strength*.32));
    b.hp[id]=Math.max(0,b.hp[id]-damage);b.orders--;b.strength=Math.max(0,b.strength-(tower?4:1));
    if(!b.orders||!b.strength||Object.values(b.hp).every(h=>!h))finish();else render();
  }
  function finish(){
    if(!battle)return;
    const killed=Object.keys(battle.hp).filter(k=>battle.hp[k]===0);
    // Local lab evidence only. Real server must derive this from validated raid replay.
    state.war=domain.complete(state.war,battle.id,{attackId:battle.id,actor:'me',destroyed:killed},state.now+60000);
    const score=rules.score(targets,killed).total;
    battle=null;note(t('ผลซ้อม: ','Practice score: ')+score+'/100');
  }
  function close(){if(battle)finish();if(rootEl)rootEl.remove();rootEl=null;panel=null;}
  function render(){
    if(!rootEl)return;const previousScroll=panel?.scrollTop||0;
    rootEl.replaceChildren();
    const head=el('div','il-head'),label=el('div','');
    label.append(el('strong','',t('เกาะพันธมิตร','Alliance island')),el('small','',t('รุ่นทดสอบ • ไม่ใช้ทหารหรือเพชรจริง','LAB · No real troops or diamonds')));
    head.append(label,btn(t('ปิด','Close'),close));rootEl.append(head);
    const layout=el('div','il-layout'),wrap=el('div','il-map-wrap'),map=el('div','il-map');drawMap(map);wrap.append(map);layout.append(wrap);
    panel=el('section','il-panel');const nav=el('div','il-nav');
    [['island',t('เกาะ','Island')],['troops',t('กำลังพล','Troops')],['war',t('สงคราม','War')]].forEach(([k,label])=>nav.append(btn(label,()=>{tab=k;notice='';render();},tab===k?'good':'',!!battle&&k!=='war')));
    panel.append(nav);if(tab==='island')island();else if(tab==='troops')troopPanel();else warPanel();
    if(notice)panel.append(el('div','il-notice',notice));layout.append(panel);rootEl.append(layout);panel.scrollTop=previousScroll;
  }
  function open(){if(!state)reset();if(rootEl)return;rootEl=el('div','');rootEl.id='duck-island-lab';rootEl.setAttribute('role','dialog');rootEl.setAttribute('aria-label',t('เกาะพันธมิตรทดลอง','Alliance island lab'));document.body.append(rootEl);render();}
  root.DuckIslandLab=Object.freeze({open,close});
  // Attach to existing clan profile. No mutation of the existing membership, save or raid service.
  if(typeof root.allyProfile==='function'){
    const raw=root.allyProfile;root.allyProfile=function(body,a,mine){
      const v=raw.apply(this,arguments);if(mine){const enter=btn(t('🏝 เกาะพันธมิตร (ทดลอง)','🏝 Alliance island (LAB)'),open,'btn green');enter.style.width='100%';enter.dataset.islandLab='';body.prepend(enter);}return v;
    };
  }
})(window);
