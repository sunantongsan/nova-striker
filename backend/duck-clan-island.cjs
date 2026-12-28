/* Isolated domain engine. Invoke inside a DB transaction using authenticated member IDs,
 * server time, and validated combat receipts only. Do not expose these functions verbatim as HTTP endpoints.
 * The current VPS has not been wired to this module. */
'use strict';
const R=require('../features/duck-base/clan-island/rules.js');
const copy=structuredClone;
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
const own=(o,k)=>Object.hasOwn(o,k);
function clan({id,level=1,members,stock={},honey=0}){
  R.limits(level);need(Array.isArray(members)&&members.length>=1&&members.length<=30,'member count');
  need(new Set(members.map(m=>m.id)).size===members.length,'duplicate member');
  return {id,level,members:copy(members),stock:copy(stock),honey,lent:[],usage:[],operations:[],contribution:[],reserve:30};
}
function member(c,actor){const m=c.members.find(x=>x.id===actor);need(m,'not a member');return m;}
function officer(c,actor){need(['leader','co'].includes(member(c,actor).role),'officer only');}
function validUnit(catalog,k){need(own(catalog,k)&&Number.isSafeInteger(catalog[k])&&catalog[k]>0,'invalid troop');return catalog[k];}
function countSpace(list,catalog){return Object.entries(list).reduce((a,[k,n])=>a+validUnit(catalog,k)*R.int(n,0,100000),0);}
function stockSpace(c,catalog){return countSpace(c.stock,catalog);}
function outstanding(c,catalog){return c.lent.filter(l=>!l.closed).reduce((a,l)=>a+countSpace(l.troops,catalog),0);}
function receipt(c,actor,op,id,fn){
  member(c,actor);need(typeof id==='string'&&id.length>=8&&id.length<=128,'invalid operation');
  const prev=c.operations.find(x=>x.id===id);
  if(prev){need(prev.actor===actor&&prev.op===op,'operation conflict');return {state:c,result:prev.result,replayed:true};}
  const next=copy(c),result=fn(next);
  next.operations.push({id,actor,op,result:copy(result)});return {state:next,result,replayed:false};
}
function giveHoney(c,actor,id,amount,privateBalance){
  R.int(amount,1,100000000);return receipt(c,actor,'honey',id,n=>{
    need(privateBalance>=amount,'not enough honey');n.honey+=amount;
    n.contribution.push({actor,honey:amount});return {debitHoney:amount};
  });
}
function upgrade(c,actor,id){return receipt(c,actor,'upgrade',id,n=>{
  officer(n,actor);need(n.level<15,'max level');const cost=R.upgradeCost(n.level);
  need(n.honey>=cost,'not enough donated honey');n.honey-=cost;n.level++;return {level:n.level,cost};
});}
function donate(c,actor,id,troops,army,catalog){return receipt(c,actor,'donate',id,n=>{
  const space=countSpace(troops,catalog);need(space>0,'empty donation');
  need(stockSpace(n,catalog)+outstanding(n,catalog)+space<=R.limits(n.level).capacity,'island full');
  for(const [k,q] of Object.entries(troops)){need(own(army,k)&&army[k]>=q,'not enough trained troops');n.stock[k]=(n.stock[k]||0)+q;}
  n.contribution.push({actor,space});return {debitTroops:copy(troops),space};
});}
function available(c,catalog,now,actor){
  const cap=R.limits(c.level),used=c.usage.filter(x=>x.actor===actor&&x.day===R.day(now)).length;
  const total=stockSpace(c,catalog),allocated=outstanding(c,catalog);
  const reserved=Math.ceil((total+allocated)*c.reserve/100);
  return {...cap,used,remaining:Math.max(0,cap.withdrawals-used),stock:total,allocated,reserved,free:Math.max(0,total-reserved)};
}
function withdraw(c,actor,id,mode,troops,now,catalog){return receipt(c,actor,'withdraw',id,n=>{
  need(['attack','defense'].includes(mode),'bad purpose');
  const a=available(n,catalog,now,actor),space=countSpace(troops,catalog);
  need(a.remaining>0,'daily limit');need(space>0&&space<=a.housing,'housing limit');need(space<=a.free,'reserved island guards');
  need(!n.lent.some(x=>x.actor===actor&&x.mode===mode&&!x.closed),'existing assignment');
  for(const [k,q] of Object.entries(troops)){need(own(n.stock,k)&&n.stock[k]>=q,'not in stock');n.stock[k]-=q;}
  n.usage.push({actor,day:R.day(now)});const assignment={id,actor,mode,troops:copy(troops),issued:now,closed:false};
  n.lent.push(assignment);return copy(assignment);
});}
// Must be issued by trusted combat/recovery worker. No client-supplied survivor totals.
function closeAssignment(c,id,survivors,catalog){
  const n=copy(c),loan=n.lent.find(x=>x.id===id);need(loan,'unknown assignment');
  if(loan.closed)return n;
  countSpace(survivors,catalog);
  for(const [k,q] of Object.entries(survivors)){need(own(loan.troops,k)&&q<=loan.troops[k],'invalid survivors');n.stock[k]=(n.stock[k]||0)+q;}
  loan.closed=true;return n;
}
function match(a,b,now,selectedA,selectedB,targetsA,targetsB){
  const w=R.windowAt(now);need(w,'war rest day');need(a.id!==b.id,'same clan');
  need(R.limits(a.level).attacks===R.limits(b.level).attacks&&Math.abs(a.level-b.level)<=2,'unbalanced tier');
  const size=selectedA.length;need(size>=3&&size<=15&&size===selectedB.length,'same roster size 3–15');
  need(new Set(selectedA).size===size&&new Set(selectedB).size===size,'duplicate roster');
  const ha=selectedA.map(x=>R.int(member(a,x).hq,3,25)),hb=selectedB.map(x=>R.int(member(b,x).hq,3,25));
  need(Math.abs(ha.reduce((m,n)=>m+n,0)-hb.reduce((m,n)=>m+n,0))<=2*size,'unbalanced house strength');
  need(R.score(targetsA,[]).total===0&&R.score(targetsB,[]).total===0,'invalid target snapshot');
  for(const targets of [targetsA,targetsB])for(const k of Object.keys(R.weights))need(targets.some(t=>t.category===k),'missing category');
  return {id:w.id+':'+[a.id,b.id].sort().join(':'),start:w.start,end:w.end,cap:R.limits(a.level).attacks,
    teams:[{id:a.id,members:[...selectedA],targets:copy(targetsA)},{id:b.id,members:[...selectedB],targets:copy(targetsB)}],
    attacks:[],claims:[]};
}
function begin(w,clanId,actor,id,now){
  need(now>=w.start&&now<w.end,'war closed');
  const team=w.teams.find(x=>x.id===clanId);need(team&&team.members.includes(actor),'not in locked roster');
  const old=w.attacks.find(x=>x.id===id);
  if(old){need(old.clanId===clanId&&old.actor===actor,'attack ID conflict');return {state:w,attack:old};}
  need(typeof id==='string'&&id.length>=8,'invalid attack ID');
  need(!w.attacks.some(x=>x.actor===actor&&!x.completed&&x.expires>now),'battle already active');
  need(w.attacks.filter(x=>x.clanId===clanId&&x.actor===actor&&x.day===R.day(now)).length<w.cap,'daily attacks used');
  const n=copy(w),enemy=n.teams.find(x=>x.id!==clanId);
  const attack={id,clanId,actor,day:R.day(now),started:now,expires:Math.min(now+8*60000,w.end),targets:copy(enemy.targets),completed:false,points:0};
  n.attacks.push(attack);return {state:n,attack};
}
// trusted receipt only: server's existing replay validator must produce destroyed IDs.
function complete(w,id,evidence,now){
  const n=copy(w),a=n.attacks.find(x=>x.id===id);need(a,'unknown attack');
  if(a.completed)return n;
  need(now<=a.expires&&now<w.end,'attack expired');
  need(evidence.attackId===id&&evidence.actor===a.actor,'mismatched battle receipt');
  const result=R.score(a.targets,evidence.destroyed);a.completed=true;a.points=result.total;a.breakdown=result.points;return n;
}
function total(w,clanId){return w.attacks.filter(x=>x.clanId===clanId&&x.completed).reduce((s,x)=>s+x.points,0);}
function claim(w,clanId,actor,now){
  need(now>=w.end,'war active');const team=w.teams.find(x=>x.id===clanId);
  need(team&&team.members.includes(actor),'not in roster');
  const old=w.claims.find(x=>x.actor===actor);if(old)return {state:w,reward:old.reward,replayed:true};
  const results=w.attacks.filter(x=>x.clanId===clanId&&x.completed);
  need(results.some(x=>x.actor===actor),'no completed battle');
  const sums=team.members.map(x=>({id:x,score:results.filter(y=>y.actor===x).reduce((s,y)=>s+y.points,0)})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
  const enemy=w.teams.find(x=>x.id!==clanId),r=R.reward(total(w,clanId),total(w,enemy.id),sums[0].id===actor&&sums[0].score>0);
  const n=copy(w);n.claims.push({actor,reward:r});return {state:n,reward:r,replayed:false};
}
module.exports={clan,available,giveHoney,upgrade,donate,withdraw,closeAssignment,match,begin,complete,total,claim};
