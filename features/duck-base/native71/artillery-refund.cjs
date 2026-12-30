'use strict';
module.exports=function artilleryRefundPatch(source){
 function replace(a,b){const n=source.split(a).length-1;if(n!==1)throw Error('artillery refund anchor drift '+a.slice(0,100)+' '+n);source=source.replace(a,b);}
 replace('function artilleryReserve(b){',`// Remove surplus buildings and credit earned base diamonds in one save transaction.
function settleArtilleryCap(d,commit,t){
  var guns=d.buildings.filter(function(b){return b.k==='mortar'&&!b.kit;});
  if(guns.length<=2)return {removed:[],amount:0};
  function rank(b){return b.up&&!b.up.spec&&b.up.until<=t?Math.max(b.lv,b.up.to||0):b.lv;}
  guns.sort(function(a,b){return rank(b)-rank(a)||a.id-b.id;});
  var removed=guns.slice(2).map(function(b){return b.id;}),ids=new Set(removed);
  var oldBuildings=d.buildings,oldCoin=d.res.coin,oldNotices=d.diamondNotices,oldReceipt=d.artilleryRefund;
  var credited=new Set(oldReceipt&&Array.isArray(oldReceipt.ids)?oldReceipt.ids:[]);
  var amount=0;removed.forEach(function(id){if(!credited.has(id)){credited.add(id);amount+=50;}});
  var balance=Number.isSafeInteger(oldCoin)?oldCoin:0;
  if(!Number.isSafeInteger(balance+amount))return null;
  d.buildings=oldBuildings.filter(function(b){return !ids.has(b.id);});
  d.res.coin=balance+amount;
  d.artilleryRefund={version:1,ids:Array.from(credited),total:(oldReceipt&&Number.isSafeInteger(oldReceipt.total)?oldReceipt.total:0)+amount};
  if(amount)d.diamondNotices=(oldNotices||[]).concat([{amount:amount,key:'artillery-cap-compensation'}]);
  if(!commit()){
    d.buildings=oldBuildings;d.res.coin=oldCoin;
    if(oldNotices===undefined)delete d.diamondNotices;else d.diamondNotices=oldNotices;
    if(oldReceipt===undefined)delete d.artilleryRefund;else d.artilleryRefund=oldReceipt;
    return null;
  }
  return {removed:removed,amount:amount};
}
var artilleryCompensationChecked=false,artilleryCompensationRetry=0;
function artilleryCompensationTick(t){
  if(artilleryCompensationChecked||!window.duckReady||screen!=='home'||D.playerAttack||D.duckPurchase||moving||placing||assembly||t<artilleryCompensationRetry)return;
  var result=settleArtilleryCap(D,writeSave,t);
  if(!result){artilleryCompensationRetry=t+5000;return;}
  artilleryCompensationChecked=true;
  if(!result.removed.length)return;
  if(selected||group)selectBuilding(null);
  if(result.removed.some(function(id){return String(id)===$('sheet').dataset.artilleryId;}))closeSheet();
  baseChanged();dirty=true;hud();
  if(window.duckRefreshTotal)window.duckRefreshTotal();
  if(result.amount)toast(kitText('ชดเชยปืนใหญ่ขนมปัง ','Bread Artillery compensation: ')+result.amount+kitText(' เพชร',' diamonds'));
}
function artilleryReserve(b){`);
 replace('  artilleryTimer(t);','  artilleryCompensationTick(t);\\n  artilleryTimer(t);'.replace('\\n','\n'));
 return source;
};
