// Versioned, dependency-free tactical rules. Shared rules candidate; not enabled in PvP.
(function(root,build){const api=build();if(typeof module==='object'&&module.exports)module.exports=api;else root.DuckTacticsRules=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const EFFECTS=Object.freeze({
  heal:{th:'น้ำยารวงทอง',en:'Honey recovery',icon:'🍯',color:'#ffc650',price:1600,level:1},
  speed:{th:'น้ำยาพริกสายฟ้า',en:'Pepper rush',icon:'🌶️',color:'#ff724d',price:1800,level:1},
  freeze:{th:'น้ำยาเยือกแข็ง',en:'Frost',icon:'🧊',color:'#94e9ff',price:3200,level:3},
  smoke:{th:'น้ำยาหมอกฟองสบู่',en:'Soap mist',icon:'🫧',color:'#c6afff',price:2600,level:3},
  attack:{th:'น้ำยาพลังทุเรียน',en:'Durian power',icon:'⚡',color:'#ff9852',price:3800,level:5},
  armor:{th:'น้ำยาเกราะมุก',en:'Pearl armor',icon:'🛡️',color:'#64dfb1',price:3500,level:5}
 });
 const SUPPORT=['heal','speed','smoke','attack','armor'];
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function capacity(level){return level>=5?4:level>=3?3:level>=1?2:0;}
 function rankCap(level){return level>=6?3:level>=4?2:1;}
 function name(s){return String(s||'').replace(/[<>\x00-\x1f\x7f]/g,'').trim().slice(0,24);}
 function recipe(p,s,n,rank,level){
  if(!Object.hasOwn(EFFECTS,p)||level<EFFECTS[p].level||!Number.isInteger(rank)||rank<1||rank>rankCap(level))return null;
  if(s&&(!SUPPORT.includes(s)||s===p||level<EFFECTS[s].level))return null;
  return {p,s:s||'',name:name(n),rank};
 }
 function price(p,s,rank){return Math.floor((EFFECTS[p].price+(s?EFFECTS[s].price*.55:0))*(1+(rank-1)*.65));}
 function brewTime(rank){return 30*rank*1000;}
 function researchCost(p,next){return EFFECTS[p].price*next*6;}
 function stats(p,rank,secondary){
  const strength=secondary?.45:1, dur=secondary?4:8+rank*2, radius=secondary?4:4.5;
  return {duration:p==='freeze'?3+rank*.75:dur,radius,heal:p==='heal'?(.05+rank*.012)*strength:0,speed:p==='speed'?(.20+rank*.05)*strength:0,
   armor:p==='armor'?(.22+rank*.04)*strength:0,attack:p==='attack'?(.22+rank*.06)*strength:0,smoke:p==='smoke',freeze:p==='freeze',targets:p==='freeze'?2:0};
 }
 function mortarRange(lv,maxLv){return 12+8*clamp((lv-1)/Math.max(1,maxLv-1),0,1);}
 const MORTAR={min:5,rate:7,splash:2,telegraph:.7,exposure:2.3,timeout:3.6,scan:.2};
 // State is battle-only. No wall-clock time, no random numbers.
 function mortarStep(state,now,dt,enemy,forced,frozen){
  let phase=state.phase||'hidden',until=state.until||0,next=state.next||0,scan=state.scan||0;
  if(forced&&phase==='hidden'){phase='rise';until=now+MORTAR.telegraph;}
  if(phase==='hidden'&&now>=next&&now>=scan){scan=now+MORTAR.scan;if(enemy&&!frozen){phase='rise';until=now+MORTAR.telegraph;}}
  if(phase==='rise'&&now>=until){phase='open';until=now+MORTAR.timeout;}
  if(phase==='open'&&now>=until&&!forced&&!frozen){phase='hidden';next=now+1.0;}
  if(phase==='fired'&&now>=until&&!forced&&!frozen){phase='hidden';}
  if(phase==='fired'&&now>=next&&forced){phase='open';until=now+MORTAR.timeout;}
  return {phase,until,next,scan,visible:phase!=='hidden',canFire:(phase==='open'||phase==='fired'&&now>=next)&&!frozen&&now>=next};
 }
 function mortarFired(state,now){return {...state,phase:'fired',until:now+MORTAR.exposure,next:now+MORTAR.rate,visible:true,canFire:false};}
 function bunkerLimit(hq){return hq>=15?6:hq>=12?5:hq>=9?4:hq>=7?3:hq>=5?2:hq>=3?1:0;}
 function wallLimit(oldLimit){return Math.floor(oldLimit/2);}
 // No unit duplication or splitting: original roster IDs retained, overflow stays with nest.
 function distribute(roster,capacityList,housing){
  const bins=capacityList.map(cap=>({cap,used:0,units:[]})),left=[];
  const sorted=roster.slice().sort((a,b)=>housing(b)-housing(a));
  for(const u of sorted){const size=housing(u);if(!Number.isFinite(size)||size<=0){left.push(u);continue;}
   const choice=bins.find(b=>b.cap-b.used>=size);if(choice){choice.units.push(u);choice.used+=size;}else left.push(u);}
  return {bins,left};
 }
 return {EFFECTS,SUPPORT,capacity,rankCap,name,recipe,price,brewTime,researchCost,stats,mortarRange,MORTAR,mortarStep,mortarFired,bunkerLimit,wallLimit,distribute};
});
