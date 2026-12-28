'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const {install}=require('./shop.cjs'),{limits,verifyRoster}=require('./support.cjs');
const t=Date.UTC(2026,11,28),DAY=86400000;
const catalog={prop:{space:10},kite:{space:20},giant:{space:5},plane:{space:2},fork:{space:1},hero:{space:5,hero:true}};
const body=(p,k,n)=>Array.from({length:n},(_,i)=>({id:p+k+i,k,rank:0}));
const full=p=>[...body(p,'prop',5),...body(p,'kite',2),...body(p,'giant',4),...body(p,'plane',5)];
function fixture(){
 const db=new DatabaseSync(':memory:');
 db.exec('CREATE TABLE players(id TEXT PRIMARY KEY, bot INTEGER, medals INTEGER, state TEXT, layout TEXT); CREATE TABLE alliance_members(player TEXT PRIMARY KEY, alliance TEXT, role TEXT, joined INTEGER); CREATE TABLE attacks(id TEXT PRIMARY KEY,owner TEXT,target TEXT,expires INTEGER,battle TEXT,input TEXT,submitted INTEGER,result TEXT);');
 const p=db.prepare('INSERT INTO players VALUES(?,?,?,?,?)');
 const m=db.prepare('INSERT INTO alliance_members VALUES(?,?,?,?)');
 for(const [id,bot,medals,clan,role] of [['lead',0,250,'a','leader'],['co',0,270,'a','co'],['member',0,100,'a','member'],['other',0,400,'b','leader'],['helper',1,100000,'a','member']]){
  p.run(id,bot,medals,JSON.stringify({coins:77,builders:5}),JSON.stringify([{id:1,k:'hq',lv:15}]));
  m.run(id,clan,role,t-3*DAY);
 }
 for(let i=0;i<40;i++)p.run('enemy'+i,0,100,'{}','[]');
 const before=db.prepare('SELECT * FROM players ORDER BY id').all();
 const shop=install(db);
 const open=(id,owner='lead',target='enemy0',at=t)=>{
  db.prepare('INSERT INTO attacks VALUES(?,?,?,?,?,?,?,?)').run(id,owner,target,at+10000,'{}',null,null,null);
  return shop.capture(id,at);
 };
 const close=(id,at=t,r={stars:5,medalsEarned:5,expired:false})=>{
  db.prepare('UPDATE attacks SET submitted=?,result=? WHERE id=?').run(at+1000,JSON.stringify(r),id);
  return shop.credit(id);
 };
 const fund=(n=12)=>{
  for(let i=0;i<n;i++){const at=t+Math.floor(i/5)*DAY;assert(open('raid'+i,'lead','enemy'+i,at));assert.equal(close('raid'+i,at),5);}
 };
 return {db,shop,before,open,close,fund};
}
test('clan tiers and player cap: 360+120 = 480, defense 120; smaller base limited',()=>{
 assert.equal(limits(15,360).attackTotal,480);assert.equal(limits(15,360).defenseHousing,120);
 assert.deepEqual([1,4,7,10,13,15].map(l=>limits(l,360).attackHousing),[20,40,60,80,100,120]);
 assert.equal(limits(15,70).attackHousing,23);assert.throws(()=>limits(16,360));assert.throws(()=>limits(15,481));
});
test('120 attack and 120 guard housing with 16 units each; no repeated IDs or overcapacity',()=>{
 const ids=new Set(),cap={housing:120,bodyCap:24};
 assert.equal(verifyRoster(full('a'),catalog,cap,{ids}),120);assert.equal(verifyRoster(full('g'),catalog,cap,{ids}),120);
 assert.throws(()=>verifyRoster(full('a'),catalog,cap,{ids}),/duplicate/);
 assert.throws(()=>verifyRoster([...full('b'),...body('b','fork',1)],catalog,cap),/housing/);
 assert.throws(()=>verifyRoster(body('x','fork',25),catalog,cap),/body/);
 assert.throws(()=>verifyRoster(body('x','hero',1),catalog,cap),/invalid/);
});
test('rank is sum of real existing membership medals, without retroactive currency mint or changes to old data',()=>{
 const f=fixture();assert.equal(f.shop.view('lead').combinedMedals,620);assert.equal(f.shop.view('lead').balance,0);
 assert.deepEqual(f.db.prepare('SELECT * FROM players ORDER BY id').all(),f.before);install(f.db);
 assert.equal(f.shop.view('co').balance,0);f.db.close();
});
test('only captured verified actual PvP receipts credited exactly once; expired, bot and clanmate ignored',()=>{
 const f=fixture();assert(f.open('valid'));assert.equal(f.close('valid'),5);assert.equal(f.shop.credit('valid'),5);
 assert(f.open('again'));assert.equal(f.close('again'),0);
 assert.equal(f.open('bot','lead','helper'),false);assert.equal(f.open('same','lead','co'),false);
 assert(f.open('expired','lead','enemy1'));assert.equal(f.close('expired',t,{stars:5,medalsEarned:5,expired:true}),0);
 assert.equal(f.shop.view('lead').balance,5);assert.deepEqual(f.db.prepare('SELECT * FROM players ORDER BY id').all(),f.before);f.db.close();
});
test('daily cap cannot be bypassed by repeated opponents or leaving clan',()=>{
 const f=fixture();for(let i=0;i<6;i++){assert(f.open('r'+i,'lead','enemy'+i));assert.equal(f.close('r'+i),i<5?5:0);}
 f.db.prepare('UPDATE alliance_members SET alliance=? WHERE player=?').run('b','lead');
 assert(f.open('r7','lead','enemy7'));assert.equal(f.close('r7'),0);
 assert.equal(f.shop.view('lead').balance,0);assert.equal(f.shop.view('co').balance,25);f.db.close();
});
test('leader/co redemption checks role, clan, rank, spendable balance, nonce and receipt; old saves untouched',()=>{
 const f=fixture();f.fund();const req={recipient:'member',sku:'standard',nonce:'shop-0001'};
 assert.throws(()=>f.shop.redeem('member',req,t+3*DAY),/authorized/);
 assert.throws(()=>f.shop.redeem('lead',{...req,recipient:'other'},t+3*DAY),/authorized/);
 assert.throws(()=>f.shop.redeem('lead',{...req,sku:'elite'},t+3*DAY),/rank/);
 assert.throws(()=>f.shop.redeem('lead',{...req,sku:'rare'},t+3*DAY),/insufficient/);
 const r=f.shop.redeem('lead',req,t+3*DAY);assert.equal(r.pendingDelivery,true);assert.deepEqual(r.grant,{v:1,kind:'weapon-blueprint',partId:23,minWorkshop:2,quantity:1});assert.equal(f.shop.view('co').balance,0);
 assert.deepEqual(f.shop.redeem('lead',req,t+3*DAY),r);
 assert.throws(()=>f.shop.redeem('lead',{...req,recipient:'co'},t+3*DAY),/nonce/);
 assert.equal(f.db.prepare('SELECT COUNT(*) n FROM clan_medal_delivery').get().n,1);assert.deepEqual(f.db.prepare('SELECT * FROM players ORDER BY id').all(),f.before);f.db.close();
});
test('redemption throttles rewards and rejects invalid SKU without debiting',()=>{
 const f=fixture();f.fund(24);
 const req={recipient:'member',sku:'standard',nonce:'receipt-1'};
 f.shop.redeem('lead',req,t+5*DAY);
 assert.throws(()=>f.shop.redeem('co',{...req,nonce:'receipt-2'},t+5*DAY),/weekly/);
 assert.throws(()=>f.shop.redeem('co',{...req,sku:'__proto__',nonce:'receipt-3'},t+5*DAY),/invalid/);
 assert.equal(f.shop.view('lead').balance,60);f.db.close();
});
