// ---- src/068-starter-duck.js ----
// First minute: a new player assembles a duck for free, takes three of them into the first cat raid and keeps the design.
// It is saved as an ordinary design (D.maker). All parts here are level 0, so it can be trained, redressed and taken
// online before the player owns a workshop. The last tile of each row shows what the workshop unlocks later.
var STARTER_COUNT=3, STARTER_FEE=500, STARTER_PICKS=[
  {slot:3,name:['อาวุธ','Weapon'],ids:[90,91,92],tease:27},
  {slot:1,name:['หมวก','Hat'],ids:[33,14,13],tease:35},
  {slot:0,name:['ชุด','Suit'],ids:[30,11,10],tease:32}
], STARTER_EL=null;
function starterWaiting(){ return !!D&&!D.starterDuck&&!designOf('maker')&&!D.hasReturnedFromRaid&&!D.playerAttack&&!Object.prototype.hasOwnProperty.call(D.catStars||{},1); }
// Below the workshop the first design can be redressed from the army menu. Later the workshop takes over.
function starterCan(){ return !!D&&!D.playerAttack&&!stationLevel('studio',D.buildings)&&(!designOf('maker')||kitLevel(designOf('maker'),false)<1); }
function starterClose(){ if(STARTER_EL){ cancelAnimationFrame(STARTER_EL.frame); STARTER_EL.remove(); STARTER_EL=null; dirty=true; } }
function starterOpen(first){
  if(STARTER_EL)return;
  var old=designOf('maker'), fee=first||!old?0:STARTER_FEE;
  tutHide(); closeSheet();
  var a=old?old.slice():[30,33,16,90], tiles=[], fired=-1e9, bump=performance.now(), root=h('div','');
  root.id='starter-duck'; root.setAttribute('role','dialog'); root.setAttribute('aria-modal','true'); root.setAttribute('aria-label',kitText('ประกอบเป็ดตัวแรก','Build your first duck'));
  var stage=h('div','sd-stage'), title=h('div','sd-title'), canvas2=h('canvas',''), name=h('div','sd-name'), side=h('div','sd-side'), foot=h('div','sd-foot');
  title.append(h('b','',old?kitText('แต่งเป็ดใหม่','Redress your duck'):kitText('ประกอบเป็ดตัวแรกของคุณ','Build your first duck')),h('i','',fee?'🍯 '+fee:kitText('ฟรี!','Free!')));
  canvas2.width=720; canvas2.height=640; var g=canvas2.getContext('2d'); g.imageSmoothingQuality='high';
  stage.append(title,canvas2,name);
  var hint=0;
  function locked(id){ name.textContent='🔒 '+kitName(id)+' · '+kitText('ปลดล็อกที่โรงงานประดิษฐ์ทหาร','Unlocks at the troop workshop'); clearTimeout(hint); hint=setTimeout(function(){if(STARTER_EL===root)mark();},1800); sfx('tap'); }
  function choose(slot,id){ a[slot]=id; bump=performance.now(); if(slot===3)fired=bump+120; mark(); sfx('tap'); }
  STARTER_PICKS.forEach(function(row){
    var line=h('div','sd-row'); line.append(h('span','',kitText(row.name[0],row.name[1])));
    row.ids.concat(row.tease).forEach(function(id){
      var lock=id===row.tease;
      var b=h('button',''), c=h('canvas',''); c.width=150; c.height=120; b.type='button'; b.setAttribute('aria-label',kitName(id));
      b.append(c); if(lock){b.className='lock';b.append(h('i','','🔒'));} b.onclick=function(){if(lock)locked(id);else choose(row.slot,id);}; line.append(b); tiles.push({b:b,c:c,id:id,slot:row.slot,ready:false});
    });
    side.append(line);
  });
  var dice=h('button','sd-dice','🎲'), go=h('button','sd-go',first?kitText('⚔ ไปถล่มฐานแมว!','⚔ Raid the cats!'):fee?kitText('ใช้แบบนี้','Use this')+' · 🍯 '+fee:kitText('รับเป็ดตัวนี้ฟรี','Take this duck'));
  dice.type=go.type='button'; dice.setAttribute('aria-label',kitText('สุ่ม','Random'));
  dice.onclick=function(){ STARTER_PICKS.forEach(function(row){var rest=row.ids.filter(function(i){return i!==a[row.slot];});a[row.slot]=rest[Math.floor(Math.random()*rest.length)];}); bump=performance.now(); fired=bump+120; mark(); sfx('tap'); };
  go.onclick=function(){
    if(!STARTER_EL||go.disabled)return; go.disabled=true;
    var step=D.tut, army=D.army.maker, before=old&&designName('maker'), mark0=D.starterDuck;
    if(!starterCan()){ starterClose(); return; }
    if(fee&&!pay('honey',fee)){ go.disabled=false; return; }
    setDesign('maker',a.slice(0,4),before||'');
    // The first raid is offline and may be over the camp limit; coming home settles that.
    if(!old)D.army.maker=(army||0)+(first?STARTER_COUNT:Math.max(0,Math.min(STARTER_COUNT,Math.floor((armySpace()-armyUsed(true))/U.maker.space))));
    D.starterDuck=mark0||{on:1};
    if(first){ D.tut=6; TUT_SHOWN=-1; }
    if(writeSave()===false){
      if(old)setDesign('maker',old,before);else setDesign('maker',null);
      if(army===undefined)delete D.army.maker;else D.army.maker=army;
      if(mark0===undefined)delete D.starterDuck;
      if(fee)D.res.honey+=fee; D.tut=step; go.disabled=false; return;
    }
    starterClose(); baseChanged();
    if(first){ enterRaid(1); return; }
    sfx('build'); toast(kitText('ได้เป็ดแบบใหม่แล้ว ฝึกเพิ่มได้ที่เมนูกองทัพ','New duck ready. Train more in the army menu.'),true); armyMenu();
  };
  // Returning players on a new phone can go straight to the base and link their account.
  var skip=h('button','sd-skip',first?kitText('ข้าม','Skip'):kitText('ปิด','Close')); skip.type='button';
  skip.onclick=function(){ if(!first){starterClose();return;} D.starterDuck={skip:1,taught:1}; if(writeSave()===false){delete D.starterDuck;return;} starterClose(); TUT_SHOWN=-1; };
  foot.append(skip,dice,go); side.append(foot); root.append(stage,side); document.body.append(root); STARTER_EL=root;
  function mark(){
    tiles.forEach(function(t){var on=a[t.slot]===t.id;t.b.classList.toggle('on',on);t.b.setAttribute('aria-pressed',String(on));});
    name.textContent=kitName(a[3])+' · '+kitName(a[1])+' · '+kitName(a[0]);
  }
  function paint(){
    if(STARTER_EL!==root)return; root.frame=requestAnimationFrame(paint);
    var t=performance.now(), pop=Math.max(0,1-(t-bump)/260), since=t-fired, rec=since>=0&&since<420?1-since/420:0;
    g.clearRect(0,0,720,640);
    g.save(); g.translate(335,560); g.scale(1+pop*.07,1-pop*.06);
    if(!kitModel(g,a,false,0,0,330,.6,rec,false,t)){ g.fillStyle='#fff'; g.font='700 34px sans-serif'; g.textAlign='center'; g.fillText(kitText('กำลังเรียกเป็ด…','Calling the duck…'),0,-260); }
    g.restore();
    tiles.forEach(function(k){
      if(k.ready)return; var x=k.c.getContext('2d'); x.clearRect(0,0,150,120); kitArt(x,k.id,75,60,138);
      k.ready=x.getImageData(75,60,1,1).data[3]>0||x.getImageData(60,45,30,30).data.some(function(v){return v>0;});
    });
  }
  mark(); paint(); sfx('colonel');
}
// Step 0 was an unused introduction step, so saved step numbers keep their meaning.
TUT_STEPS[0]={hidden:true,skip:function(){return !starterWaiting();},enter:function(){},done:function(){
  if(starterWaiting()&&screen==='home'&&!sheetOpen()&&!placing&&!POP_OPEN)starterOpen(true);
  return false;
}};
// Back from the free battle the usual building and training lesson runs once, without a second forced raid.
TUT_STEPS[5].skip=function(){return !!(D.starterDuck&&D.starterDuck.taught&&D.starterDuck.on);};
TUT_STEPS[7]={hidden:true,done:function(){
  if(screen!=='home')return false;
  if(D.starterDuck&&!D.starterDuck.taught){
    D.starterDuck.taught=1; D.tut=1;
    // As many as the first camp holds come home, whatever happened to them, and the rest of the army fits around them.
    if(designOf('maker')){
      var size=U.maker.space;
      D.army.maker=Math.min(STARTER_COUNT,Math.floor(armySpace()/size));
      if(armyUsed(true)>armySpace()&&D.army.fork)D.army.fork=Math.max(0,D.army.fork-Math.ceil((armyUsed(true)-armySpace())/U.fork.space));
    }
    toast(kitText('เป็ดของคุณเข้าค่ายแล้ว! ฝึกเพิ่มหรือแต่งใหม่ได้ที่เมนูกองทัพ','Your ducks joined the camp! Train more or redress them in the army menu.'),true);
  }
  return true;
}};
startRaid=(function(raw){return function(n,online){
  var out=raw(n,online);
  if(!online&&n===1&&D.starterDuck&&!D.starterDuck.taught&&R.army.maker)R.pick='maker';
  return out;
};})(startRaid);
armyMenu=(function(raw){return function(air){
  raw(air);
  var grid=$('sheet').querySelector('.army-catalog .cards');
  if(air===true||!grid||grid.querySelector('.design-add')||!starterCan()||typeof D.tut==='number'&&D.tut<TUT_STEPS.length&&!designOf('maker'))return;
  var has=!!designOf('maker'), plus=h('button','design-add','<i>'+(has?'🎨':'＋')+'</i><b>'+(has?kitText('แต่งเป็ดใหม่','Redress duck'):kitText('ประกอบเป็ด','Build a duck'))+'</b><small>'+(has?'🍯 '+STARTER_FEE:kitText('ฟรี','Free'))+'</small>'), cell=h('div','troop-wrap');
  plus.onclick=function(){closeSheet();starterOpen(false);};
  cell.append(plus); grid.prepend(cell);
  var card=grid.querySelector('.troop[data-k="maker"]'); if(card)grid.prepend(card.parentNode);
};})(armyMenu);
(function(){
  var css=document.createElement('style');
  css.textContent='#starter-duck{position:fixed;inset:0;z-index:66;display:flex;gap:1.5vw;padding:max(2vh,env(safe-area-inset-top)) max(2vw,env(safe-area-inset-right)) max(2vh,env(safe-area-inset-bottom)) max(2vw,env(safe-area-inset-left));background:url(assets/kit_hall.webp) center/cover,#7fc3df;font-family:inherit;color:#3b2a14;touch-action:manipulation}'+
  '#starter-duck .sd-stage{flex:1 1 46%;min-width:0;display:flex;flex-direction:column;align-items:center}'+
  '#starter-duck .sd-title{display:flex;align-items:center;gap:1vw;background:#fffaf0;border:3px solid #ffc83d;border-radius:3vh;padding:.6vh 2vw;font-size:clamp(14px,5vh,30px);white-space:nowrap}'+
  '#starter-duck .sd-title i{font-style:normal;font-weight:800;background:#e42f1e;color:#fff;border-radius:2vh;padding:0 1vw}'+
  '#starter-duck canvas{display:block}#starter-duck .sd-stage>canvas{flex:1 1 0;min-height:0;max-width:100%;object-fit:contain}'+
  '#starter-duck .sd-name{background:#1d1230cc;color:#fff;border-radius:2vh;padding:.4vh 1.4vw;font-size:clamp(11px,3.6vh,20px);font-weight:700;text-align:center}'+
  '#starter-duck .sd-side{flex:1 1 54%;min-width:0;display:flex;flex-direction:column;gap:1.6vh}'+
  '#starter-duck .sd-row{flex:1 1 0;min-height:0;display:grid;grid-template-columns:4.2em repeat(4,1fr);gap:.8vw;align-items:stretch;background:#fffaf0ee;border-radius:2.4vh;padding:1vh .8vw;font-size:clamp(12px,3.8vh,20px)}'+
  '#starter-duck .sd-row span{align-self:center;font-weight:800;text-align:center}'+
  '#starter-duck .sd-row button{min-width:0;min-height:0;border:3px solid #d8cdb5;border-radius:2vh;background:radial-gradient(circle at 50% 36%,#fff,#e8f3e4);padding:.4vh;display:flex;align-items:center;justify-content:center}'+
  '#starter-duck .sd-row button.lock{position:relative;filter:grayscale(.75);opacity:.8}#starter-duck .sd-row button.lock i{position:absolute;right:4%;bottom:2%;font-style:normal;font-size:clamp(12px,4.4vh,24px)}'+
  '#starter-duck .sd-row button.on{border-color:#ff9d1e;background:radial-gradient(circle at 50% 36%,#fff,#ffe39a);box-shadow:0 0 0 2px #ff9d1e}'+
  '#starter-duck .sd-row canvas{max-width:100%;max-height:100%;object-fit:contain}'+
  '#starter-duck .sd-foot{flex:0 0 auto;display:flex;gap:1vw}'+
  '#starter-duck .sd-foot button{height:clamp(46px,15vh,84px);border:0;border-radius:2.6vh;font:inherit;font-weight:800;color:#fff;box-shadow:inset 0 -5px 0 #0003}'+
  '#starter-duck .sd-skip{padding:0 1.4vw;background:#0006;font-size:clamp(12px,3.6vh,18px)!important}'+
  '#starter-duck .sd-dice{width:clamp(56px,10vw,110px);background:#4ba8ef;font-size:clamp(22px,7vh,40px)!important}'+
  '#starter-duck .sd-go{flex:1;background:#ff7a1a;font-size:clamp(17px,6vh,34px)!important;text-shadow:0 2px 0 #0004}';
  document.head.append(css);
})();

