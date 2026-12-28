'use strict';
// Additive isolated lab. Call capture() at ticket issuance and credit() at
// authoritative settlement. Do not expose either operation to a client.
// This module never writes players, memberships or existing weapon/save tables.
// No real weapon delivery until authenticated inventory ledger integration.
const {randomUUID}=require('node:crypto');
const DAY=86400000,WEEK=7*DAY;
const CATALOG=Object.freeze({
  standard:Object.freeze({name:'พิมพ์เขียวปืนป๊อปคอร์น',tier:1,cost:60,memberMedals:100,partId:23,workshopLevel:2}),
  rare:Object.freeze({name:'พิมพ์เขียวปืนแตงโม',tier:2,cost:180,memberMedals:500,partId:24,workshopLevel:6}),
  elite:Object.freeze({name:'พิมพ์เขียวลำแสงสายรุ้ง',tier:3,cost:360,memberMedals:1500,partId:26,workshopLevel:8})
});
function install(db){
 db.exec(`CREATE TABLE IF NOT EXISTS clan_medal_capture(raid TEXT PRIMARY KEY,clan TEXT NOT NULL,owner TEXT NOT NULL,target TEXT NOT NULL,created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS clan_medal_credit(raid TEXT PRIMARY KEY,clan TEXT NOT NULL,owner TEXT NOT NULL,target TEXT NOT NULL,day INTEGER NOT NULL,amount INTEGER NOT NULL CHECK(amount BETWEEN 0 AND 5));
 CREATE INDEX IF NOT EXISTS clan_medal_credit_owner ON clan_medal_credit(owner,day,target);
 CREATE TABLE IF NOT EXISTS clan_medal_redemption(receipt TEXT PRIMARY KEY,clan TEXT NOT NULL,actor TEXT NOT NULL,recipient TEXT NOT NULL,nonce TEXT NOT NULL,sku TEXT NOT NULL,cost INTEGER NOT NULL,at INTEGER NOT NULL,UNIQUE(actor,nonce));
 CREATE TABLE IF NOT EXISTS clan_medal_delivery(receipt TEXT PRIMARY KEY,recipient TEXT NOT NULL,sku TEXT NOT NULL,grant_json TEXT NOT NULL,state TEXT NOT NULL CHECK(state IN ('pending','delivered')));`);
 const sql=q=>db.prepare(q);
 const atomic=fn=>{db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}};
 const member=uid=>sql('SELECT m.* FROM alliance_members m JOIN players p ON p.id=m.player WHERE m.player=? AND p.bot=0').get(uid);
 function rankTotal(clan){return sql('SELECT COALESCE(SUM(p.medals),0) n FROM alliance_members m JOIN players p ON p.id=m.player WHERE m.alliance=? AND p.bot=0').get(clan).n;}
 function balance(clan){return sql('SELECT COALESCE(SUM(amount),0) n FROM clan_medal_credit WHERE clan=?').get(clan).n-sql('SELECT COALESCE(SUM(cost),0) n FROM clan_medal_redemption WHERE clan=?').get(clan).n;}
 function capture(raid,t){
  return atomic(()=>{
   if(!Number.isSafeInteger(t))throw Error('invalid time');
   const previous=sql('SELECT * FROM clan_medal_capture WHERE raid=?').get(raid);if(previous)return true;
   const a=sql('SELECT a.*,p.bot ownerbot,q.bot targetbot FROM attacks a JOIN players p ON p.id=a.owner JOIN players q ON q.id=a.target WHERE a.id=?').get(raid);
   if(!a||a.ownerbot||a.targetbot||a.owner===a.target||a.submitted!==null||a.result!==null||a.expires<=t)return false;
   const m=member(a.owner),opponent=member(a.target);if(!m||opponent?.alliance===m.alliance)return false;
   sql('INSERT INTO clan_medal_capture VALUES(?,?,?,?,?)').run(raid,m.alliance,a.owner,a.target,t);return true;
  });
 }
 function credit(raid){
  return atomic(()=>{
   const prior=sql('SELECT amount FROM clan_medal_credit WHERE raid=?').get(raid);if(prior)return prior.amount;
   const c=sql('SELECT * FROM clan_medal_capture WHERE raid=?').get(raid);
   const a=sql('SELECT * FROM attacks WHERE id=?').get(raid);
   if(!c||!a||a.result===null||a.submitted===null||a.owner!==c.owner||a.target!==c.target)return 0;
   const r=JSON.parse(a.result);const day=Math.floor(a.submitted/DAY);
   const daily=sql('SELECT COALESCE(SUM(amount),0) n FROM clan_medal_credit WHERE owner=? AND day=?').get(c.owner,day).n;
   const repeat=sql('SELECT 1 FROM clan_medal_credit WHERE owner=? AND target=? AND day=? AND amount>0').get(c.owner,c.target,day);
   // Only verified normal raid medals, one eligible result per real opponent/day,
   // max 25 clan currency per player/day. No videos or offline/bot awards.
   const valid=!r.expired&&a.submitted<a.expires&&Number.isSafeInteger(r.stars)&&r.stars>=1&&r.stars<=5&&Number.isSafeInteger(r.medalsEarned)&&r.medalsEarned>0;
   const amount=valid&&!repeat?Math.max(0,Math.min(r.stars,r.medalsEarned,5,25-daily)):0;
   sql('INSERT INTO clan_medal_credit VALUES(?,?,?,?,?,?)').run(raid,c.clan,c.owner,c.target,day,amount);
   return amount;
  });
 }
 function view(uid){const m=member(uid);if(!m)throw Error('membership required');return {clan:m.alliance,combinedMedals:rankTotal(m.alliance),balance:balance(m.alliance),items:CATALOG};}
 function redeem(actor,{recipient,sku,nonce},t){
  return atomic(()=>{
   if(!Number.isSafeInteger(t)||typeof nonce!=='string'||!/^[a-zA-Z0-9_-]{8,128}$/.test(nonce)||!Object.hasOwn(CATALOG,sku))throw Error('invalid request');
   const old=sql('SELECT * FROM clan_medal_redemption WHERE actor=? AND nonce=?').get(actor,nonce);
   if(old){if(old.recipient!==recipient||old.sku!==sku)throw Error('nonce conflict');const delivery=sql('SELECT state,grant_json FROM clan_medal_delivery WHERE receipt=?').get(old.receipt);return {receipt:old.receipt,recipient:old.recipient,sku:old.sku,cost:old.cost,grant:JSON.parse(delivery.grant_json),pendingDelivery:delivery.state==='pending'};}
   const m=member(actor),target=member(recipient),item=CATALOG[sku];
   if(!m||!['leader','co'].includes(m.role)||!target||target.alliance!==m.alliance)throw Error('not authorized');
   if(rankTotal(m.alliance)<item.memberMedals)throw Error('clan rank threshold');
   if(balance(m.alliance)<item.cost)throw Error('insufficient clan medals');
   if(sql('SELECT 1 FROM clan_medal_redemption WHERE recipient=? AND at>?').get(recipient,t-WEEK))throw Error('recipient weekly cap');
   const n=sql('SELECT COUNT(*) n FROM clan_medal_redemption WHERE clan=? AND at>?').get(m.alliance,t-WEEK).n;
   if(n>=5)throw Error('clan weekly cap');
   const receipt=randomUUID();
   sql('INSERT INTO clan_medal_redemption VALUES(?,?,?,?,?,?,?,?)').run(receipt,m.alliance,actor,recipient,nonce,sku,item.cost,t);
   const grant={v:1,kind:'weapon-blueprint',partId:item.partId,minWorkshop:item.workshopLevel,quantity:1};
   sql('INSERT INTO clan_medal_delivery VALUES(?,?,?,?,?)').run(receipt,recipient,sku,JSON.stringify(grant),'pending');
   return {receipt,recipient,sku,cost:item.cost,grant,pendingDelivery:true};
  });
 }
 return {capture,credit,view,redeem};
}
module.exports={install,CATALOG};
