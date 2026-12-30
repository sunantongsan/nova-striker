/* Duck Clans island rules. Pure helpers shared by the test client and server module. */
(function(root,factory){
  const rules=factory();
  if(typeof module==='object'&&module.exports)module.exports=rules;
  else root.DuckIslandRules=rules;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const DAY=86400000, MAX_LEVEL=15, RESERVE=.30;
  const int=(x,lo,hi)=>{if(!Number.isSafeInteger(x)||x<lo||x>hi)throw Error('invalid quantity');return x;};
  function limits(level){
    int(level,1,15);
    const tier=level===15?6:Math.floor((level-1)/3)+1;
    return {withdrawals:tier,housing:Math.min(80,20*tier),bodyCap:80,attacks:Math.ceil(level/5)+1,
      capacity:Math.max(100,100*level),reserve:RESERVE};
  }
  // Global UTC day and fixed 3-day war windows (Mon–Thu and Thu–Sun UTC).
  function day(now){return Math.floor(now/DAY);}
  function windowAt(now){
    const d=day(now),weekday=((d+3)%7+7)%7, monday=d-weekday;
    if(weekday===6)return null;
    const start=(monday+(weekday>=3?3:0))*DAY;
    return {start,end:start+3*DAY,id:'war-'+start};
  }
  const weights={structures:40,hq:30,towers:20,guards:10};
  function score(snapshot,destroyed){
    const killed=new Set(destroyed), ids=new Set(), count={}, dead={};
    for(const k of Object.keys(weights)){count[k]=0;dead[k]=0;}
    for(const target of snapshot){
      if(!Object.hasOwn(weights,target.category)||typeof target.id!=='string'||ids.has(target.id))throw Error('invalid target snapshot');
      ids.add(target.id);count[target.category]++;if(killed.has(target.id))dead[target.category]++;
    }
    if([...killed].some(id=>!ids.has(id)))throw Error('unknown target');
    if(count.hq!==1)throw Error('no unique headquarters');
    const points={};for(const k of Object.keys(weights))points[k]=count[k]?Math.floor(weights[k]*dead[k]/count[k]):0;
    return {points,total:Object.values(points).reduce((a,b)=>a+b,0)};
  }
  function upgradeCost(level){int(level,1,14);return 10000*level*level;}
  function reward(my,enemy,best=false){
    return {diamonds:my>enemy?300:my===enemy?150:50,parts:my>enemy?1:0,blueprints:my>enemy&&best?1:0};
  }
  return Object.freeze({DAY,MAX_LEVEL,limits,day,windowAt,weights,score,upgradeCost,reward,int});
});
