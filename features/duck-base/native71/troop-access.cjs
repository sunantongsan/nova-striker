'use strict';
module.exports=function troopAccess(source){
  function swap(a,b){if(source.split(a).length!==2)throw Error('troop access anchor drift: '+a.slice(0,80));source=source.replace(a,()=>b);}
  swap("if (armyHeading) armyMenu(armyHeading.dataset.air==='true');","if (armyHeading) armyMenu(armyHeading.dataset.air==='air');");
  swap("armyBranch=typeof D.tut==='number'?'land':air==='water'?'water':showAir?'air':'land'","armyBranch=showAir?'air':'land'");
  swap("function inArmyBranch(k){if(isMaker(k))return assemblySupports(designOf(k),armyBranch);return armyBranch==='air'?!!U[k].air:armyBranch==='land'&&!U[k].air;}","function inArmyBranch(k){return armyBranch==='air'?!!U[k].air:!U[k].air;}");
  swap(`[[duckText('ทหารบก'),function(){armyMenu(false);}],[kitText('ทหารเรือ','Naval troops'),function(){armyMenu('water');}],[duckText('✈ ทหารอากาศ'),function(){armyMenu(true);}], [duckText('ของช่วยรบ'),function(){aidMenu(false);}]].forEach(function(entry,i){
    var button=h('button','btn'+((aids?3:armyBranch==='water'?1:showAir?2:0)===i?' green':''),entry[0]);
    button.setAttribute('aria-pressed',String((aids?3:armyBranch==='water'?1:showAir?2:0)===i)); button.onclick=entry[1]; nav.appendChild(button);
  });`,`[['land',duckText('ทหารบก'),function(){armyMenu(false);}],['air',duckText('✈ ทหารอากาศ'),function(){armyMenu(true);}],['aid',duckText('ของช่วยรบ'),function(){aidMenu(false);}]].forEach(function(entry){
    var selected=(aids?'aid':armyBranch)===entry[0],button=h('button','btn'+(selected?' green':''),entry[1]);
    button.dataset.branch=entry[0];button.setAttribute('aria-pressed',String(selected));button.onclick=entry[2];nav.appendChild(button);
  });`);
  swap("if(branch){slot=tab=5;}","if(branch&&!entryBody){slot=tab=5;}");
  swap("focus=branch?kitMoves(a)[0]||assemblyMovement(branch,factory.lv)||60:a[slot]||a[2]","focus=branch&&!entryBody?kitMoves(a)[0]||assemblyMovement(branch,factory.lv)||60:a[slot]||a[2]");
  swap("count.append(minus,amount,plus);side.append(title,model,count,buy,reason);body.append(side);",`var arm=h('button','btn gold unit-arm',kitText('เปลี่ยนอาวุธ','Change weapon'));
  arm.type='button';arm.style.cssText='width:97%;min-height:28px;flex:none;padding:4px 2px;font-size:12px';arm.hidden=typeof D.tut==='number';
  arm.onclick=function(){if(key)troopWeaponMenu(key);};
  count.append(minus,amount,plus);side.append(title,model,arm,count,buy,reason);body.append(side);`);
  swap("model.dataset.k=key;refresh();","model.dataset.k=key;arm.textContent=isMaker(key)?kitText('เปลี่ยนอาวุธ','Change weapon'):kitText('ประกอบอาวุธ','Assemble weapon');refresh();");
  swap("if(typeof D.tut==='number'||!recruitOpen(k))return original();","if(typeof D.tut==='number')return original();");
  swap(`      if(!isMaker(k)&&typeof D.tut!=='number'&&!locked){
        var assemble=h('button','btn troop-assemble','⚙');assemble.setAttribute('aria-label',kitText('ประกอบ ','Assemble ')+u.name);
        assemble.onclick=function(){var shop=assemblyWorkshop('studio');if(!shop){toast(kitText('สร้างโรงงานทหารก่อน','Build the troop workshop first'));return buildMenu();}closeSheet();kitLab(shop,null,armyBranch,k);};wrap.append(assemble);
      }
`,"");
  swap("Object.keys(ASSEMBLY_TROOPS).forEach(function(branch){","['land','air'].forEach(function(branch){");
  swap("detail:['ล้อ · สปริง · อาวุธ','Wheels · springs · weapons']","detail:['บก · ลงน้ำ · อาวุธ','Land · water movement · weapons']");
  swap("aux(tools,tr('ติดอาวุธทหารเดิม','Arm existing troops'),function(){if(studio&&valid(studio))armsMenu(studio);else explain('studio',1);});",`aux(tools,tr('เลือกทหาร / เปลี่ยนอาวุธ','Choose troops / change weapons'),function(){armyMenu(false);});
      aux(tools,tr('เครื่องปรุงและอาวุธเดิม','Seasonings and legacy weapons'),function(){if(studio&&valid(studio))armsMenu(studio);else explain('studio',1);});`);
  swap("var parts = designOf(k); if (!parts || D.playerAttack","var parts = designOf(k); if (!parts || designJob(k) || D.playerAttack");
  swap("function trainingDesk(body, grid, heading) {",`function troopWeaponQuote(id,level){
  if(!DUCK_GUNS.includes(id)||!KIT_NEED[id])return null;
  var n=KIT_NEED[id];return {price:DESIGN_PRICE[n],ms:Math.max(1,Math.ceil(DESIGN_MIN[n]*(1-.04*(Math.max(1,level)-1))))*60000};
}
function troopWeaponPlan(k,id){
  var old=designOf(k);if(!old||!DUCK_GUNS.includes(id)||old[3]===id)return null;
  var plan=old.slice();plan[3]=id;return plan;
}
function troopWeaponDuplicate(k,plan){
  return makerList(D).some(function(other){if(other===k)return false;var job=designJob(other);return String(designOf(other)||'')===String(plan)||!!job&&String(job.craft.p)===String(plan);});
}
function startTroopWeaponRefit(factory,k,id){
  if(!isMaker(k)||!recruitOpen(k)||D.playerAttack||designJob(k))return false;
  var plan=troopWeaponPlan(k,id);if(!plan||troopWeaponDuplicate(k,plan))return false;
  var need=kitLevel(plan,false),job=need<99&&freeStudio(factory,need),q=job&&troopWeaponQuote(id,job.lv);if(!q||!pay('honey',q.price))return false;
  var t=now();job.craft={k:'design',i:k,p:plan,n:designName(k),start:t,until:t+q.ms};
  if(writeSave()===false){delete job.craft;D.res.honey+=q.price;return false;}
  baseChanged();sfx('build');return true;
}
function troopWeaponMenu(k){
  if(!recruitOpen(k))return toast(recruitLock(k));
  var studio=assemblyWorkshop('studio');if(!studio){toast(kitText('สร้างโรงงานทหารก่อน','Build the troop workshop first'));return buildMenu();}
  if(isMaker(k))return troopWeaponRefitMenu(studio,k);
  var branch=U[k].air?'air':'land';
  if(branch==='air'&&!assemblyMovement('air',studio.lv))return toast(kitText('อัปเกรดโรงงานเพื่อประกอบทหารอากาศ','Upgrade the workshop to assemble air troops'));
  kitLab(studio,null,branch,k);
}
function troopWeaponRefitMenu(studio,k){
  var owner=D,old=designOf(k);if(!old)return;
  openSheet(kitText('เปลี่ยนอาวุธ','Change weapon')+' · '+U[k].name,function(body){
    body.style.cssText='display:block;overflow:auto;padding:8px';
    var tr=kitText,job=designJob(k);
    body.append(h('b','',tr('อาวุธปัจจุบัน: ','Current weapon: ')+kitName(old[3])),
      h('p','',tr('คงรูปร่าง เลเวล จำนวนทหาร และชิ้นส่วนอื่นไว้ วิจัยเสร็จจึงเปลี่ยนอาวุธ','Keeps the body, level, troops and other parts. Weapon changes after research.')));
    if(job)body.append(h('p','',tr('กำลังวิจัย: ','Researching: ')+kitName(job.craft.p[3])+' · '+clock(Math.max(0,job.craft.until-now()))));
    var back=h('button','btn',tr('กลับกองทัพ','Back to army'));back.onclick=function(){armyMenu(!!U[k].air);};body.append(back);
    var list=h('div','');list.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:8px';body.append(list);
    DUCK_GUNS.slice().sort(function(a,b){return KIT_NEED[a]-KIT_NEED[b];}).forEach(function(id){
      var plan=troopWeaponPlan(k,id),need=plan?kitLevel(plan,false):KIT_NEED[id],free=freeStudio(studio,need),q=troopWeaponQuote(id,free?free.lv:studio.lv);
      if(!q)return;
      var why=id===old[3]?tr('ใช้อยู่','Equipped'):job?tr('กำลังวิจัย','Research in progress'):need>stationLevel('studio',D.buildings)?tr('โรงงาน Lv.','Workshop Lv.')+need:!free?tr('โรงงานไม่ว่าง','Workshop busy'):troopWeaponDuplicate(k,plan)?tr('มีแบบนี้แล้ว','Design already exists'):D.res.honey<q.price?tr('น้ำผึ้งไม่พอ','Not enough honey'):'';
      var button=h('button','btn'+(id===old[3]?' green':''));button.dataset.part=id;button.style.cssText='display:flex;flex-direction:column;align-items:center;white-space:normal;min-height:70px;padding:6px;gap:3px';
      button.append(h('b','',kitName(id)),h('small','',kitTip(id)),h('small','',why||('🍯 '+fmt(q.price)+' · '+clock(q.ms))));
      button.disabled=!!why;
      button.onclick=function(){if(D!==owner)return;if(startTroopWeaponRefit(studio,k,id))troopWeaponRefitMenu(studio,k);else toast(tr('เริ่มวิจัยไม่ได้ โปรดตรวจโรงงานและน้ำผึ้ง','Cannot start research. Check the workshop and honey.'));};
      list.append(button);
    });
  });
}
function trainingDesk(body, grid, heading) {`);
  return source;
};

