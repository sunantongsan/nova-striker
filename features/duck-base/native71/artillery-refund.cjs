'use strict';
module.exports=function artilleryRefundPatch(source){
 function replace(a,b){const n=source.split(a).length-1;if(n!==1)throw Error('artillery refund anchor drift '+a.slice(0,100)+' '+n);source=source.replace(a,b);}
 replace('function artilleryReserve(b){',`// Surplus guns and earned diamonds are recorded in the same save transaction.
function artilleryCompensationFor(level){return Math.min(300,50*Math.ceil(Math.max(1,Number(level)||1)/3));}
function settleArtilleryCap(d,commit,t){
  var guns=d.buildings.filter(function(b){return b.k==='mortar'&&!b.kit;});
  function rank(b){return b.up&&!b.up.spec&&b.up.until<=t?Math.max(b.lv,b.up.to||0):b.lv;}
  guns.sort(function(a,b){return rank(b)-rank(a)||a.id-b.id;});
  var surplus=guns.slice(2),removed=surplus.map(function(b){return b.id;}),ids=new Set(removed);
  var oldBuildings=d.buildings,oldCoin=d.res.coin,oldNotices=d.diamondNotices,oldReceipt=d.artilleryRefund;
  var credited=new Set(oldReceipt&&Array.isArray(oldReceipt.ids)?oldReceipt.ids:[]);
  var records=oldReceipt&&Array.isArray(oldReceipt.records)?oldReceipt.records.slice():[];
  var legacyCount=0,newCount=0,amount=0;
  if(oldReceipt&&oldReceipt.version===1){
    credited.forEach(function(id){records.push({id:id,level:null,amount:300,prior:50});legacyCount++;amount+=250;});
  }
  surplus.forEach(function(b){
    if(credited.has(b.id))return;
    var level=Math.max(1,rank(b)||1),coins=artilleryCompensationFor(level);
    credited.add(b.id);records.push({id:b.id,level:level,amount:coins});newCount++;amount+=coins;
  });
  if(!removed.length&&!legacyCount)return {removed:[],amount:0,legacyCount:0};
  var balance=Number.isSafeInteger(oldCoin)?oldCoin:0;
  if(!Number.isSafeInteger(balance+amount))return null;
  d.buildings=oldBuildings.filter(function(b){return !ids.has(b.id);});
  d.res.coin=balance+amount;
  d.artilleryRefund={version:2,ids:Array.from(credited),total:(oldReceipt&&Number.isSafeInteger(oldReceipt.total)?oldReceipt.total:0)+amount,records:records};
  if(amount){
    // Include any still-unread 212 notice, without adding its coins to the wallet again.
    var pending=(oldNotices||[]).filter(function(n){return n.key==='artillery-cap-compensation';}).reduce(function(sum,n){return sum+(Number.isSafeInteger(n.amount)?n.amount:0);},0);
    d.diamondNotices=(oldNotices||[]).filter(function(n){return n.key!=='artillery-cap-compensation';}).concat([{amount:amount+pending,key:'artillery-cap-compensation-v2',newCount:newCount,legacyCount:legacyCount,previousNotice:pending}]);
  }
  if(!commit()){
    d.buildings=oldBuildings;d.res.coin=oldCoin;
    if(oldNotices===undefined)delete d.diamondNotices;else d.diamondNotices=oldNotices;
    if(oldReceipt===undefined)delete d.artilleryRefund;else d.artilleryRefund=oldReceipt;
    return null;
  }
  return {removed:removed,amount:amount,legacyCount:legacyCount};
}
var artilleryCompensationChecked=false,artilleryCompensationRetry=0;
function artilleryCompensationTick(t){
  if(artilleryCompensationChecked||!window.duckReady||screen!=='home'||D.playerAttack||D.duckPurchase||moving||placing||assembly||t<artilleryCompensationRetry)return;
  var result=settleArtilleryCap(D,writeSave,t);
  if(!result){artilleryCompensationRetry=t+5000;return;}
  artilleryCompensationChecked=true;
  if(result.removed.length){
    if(selected||group)selectBuilding(null);
    if(result.removed.some(function(id){return String(id)===$('sheet').dataset.artilleryId;}))closeSheet();
    baseChanged();dirty=true;hud();
  }
  if(result.amount){
    if(window.duckRefreshTotal)window.duckRefreshTotal();
    toast(kitText('ชดเชยจากการอัปเดตเกม ','Game update compensation: ')+result.amount+kitText(' เพชร',' diamonds'));
  }
}
function artilleryReserve(b){`);
 replace('  artilleryTimer(t);','  artilleryCompensationTick(t);\\n  artilleryTimer(t);'.replace('\\n','\n'));
 replace('function showDiamondNotice() {',`// The update explanation stays visible until acknowledged. The wallet was already credited.
function showArtilleryCompensationNotice(notice){
  var layer=h('div','diamond-notice'),card=h('div','diamond-notice-card');
  layer.style.pointerEvents='auto';layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');layer.setAttribute('aria-label',kitText('ชดเชยจากการอัปเดตเกม','Game update compensation'));
  card.style.cssText='max-width:min(88vw,560px);max-height:90vh;overflow:auto;padding:16px;gap:12px;border-radius:18px;background:#173149;border:1px solid #f0bb65;box-sizing:border-box;pointer-events:auto';
  var title=h('strong','',kitText('ชดเชยจากการอัปเดตเกม','Game update compensation'));title.style.fontSize='clamp(18px,4vh,25px)';
  var amount=h('span','', '+'+fmt(notice.amount)+kitText(' เพชร',' diamonds'));
  var reason=h('p','',kitText('เพื่อปรับสมดุลเกม เราจำกัดปืนใหญ่ขนมปังสูงสุด 2 ป้อม ป้อมส่วนเกินจึงถูกนำออกและชดเชยตามเลเวล','To balance the game, Bread Artillery is now limited to two guns. Surplus guns have been removed and compensated according to level.'));
  reason.style.cssText='font-size:clamp(13px,3.2vh,17px);line-height:1.4;margin:0;font-weight:500';
  card.append(title,amount,reason);
  if(notice.legacyCount){
    var extra=h('p','',kitText('ป้อมที่เคยได้รับ 50 เพชรและไม่ทราบเลเวลเดิม ได้รับเพิ่ม 250 เพชรต่อป้อม รวมเป็น 300 เพชรต่อป้อม เพื่อไม่ให้ผู้เล่นเสียเปรียบ','Guns previously compensated with 50 diamonds whose levels are unknown receive another 250 each, for 300 diamonds per gun in total.'));
    extra.style.cssText=reason.style.cssText;card.append(extra);
  }
  var done=h('button','btn green',kitText('รับทราบ','OK'));done.type='button';done.style.pointerEvents='auto';card.append(done);
  layer.append(card);activeDiamondNotice=layer;document.body.append(layer);document.body.classList.add('diamond-arrival');
  done.onclick=function(){
    var old=D.diamondNotices;D.diamondNotices=old.filter(function(n){return n!==notice;});
    if(!writeSave()){D.diamondNotices=old;toast(kitText('บันทึกไม่ได้ กรุณาลองอีกครั้ง','Could not save. Please retry.'));return;}
    layer.remove();activeDiamondNotice=null;document.body.classList.remove('diamond-arrival');
    if(window.duckRefreshTotal)window.duckRefreshTotal();showDiamondNotice();
  };
}
function showDiamondNotice() {`);
 replace('  var notice = D.diamondNotices[0], amount = notice.amount;',`  var notice = D.diamondNotices[0], amount = notice.amount;
  if(notice.key==='artillery-cap-compensation'||notice.key==='artillery-cap-compensation-v2'){showArtilleryCompensationNotice(notice);return;}`);
 return source;
};
