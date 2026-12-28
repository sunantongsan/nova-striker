'use strict';
// Candidate server-only caps, not enabled in production.
// Ordinary capacity must be calculated from the verified layout, never supplied by clients.
function limits(islandLevel,ordinaryHousing){
  if(!Number.isSafeInteger(islandLevel)||islandLevel<1||islandLevel>15||!Number.isSafeInteger(ordinaryHousing)||ordinaryHousing<0||ordinaryHousing>360)throw Error('invalid verified capacity');
  const trips=islandLevel===15?6:Math.floor((islandLevel-1)/3)+1;
  const support=Math.min(20*trips,Math.floor(ordinaryHousing/3));
  return {trips,attackHousing:support,defenseHousing:support,attackTotal:ordinaryHousing+support,bodyCap:24};
}
function verifyRoster(roster,catalog,cap,{ids=new Set()}={}){
  if(!Array.isArray(roster)||roster.length>cap.bodyCap)throw Error('body cap');
  let housing=0;
  for(const t of roster){
    if(!t||typeof t.id!=='string'||!t.id.length||ids.has(t.id))throw Error('duplicate/missing unit');
    const def=Object.hasOwn(catalog,t.k)&&catalog[t.k];
    if(!def||!Number.isSafeInteger(def.space)||def.space<=0||def.hidden||def.hero||!Number.isSafeInteger(t.rank)||t.rank<0||t.rank>5)throw Error('invalid donated unit');
    ids.add(t.id);housing+=def.space;
  }
  if(housing>cap.housing)throw Error('housing cap');
  return housing;
}
module.exports={limits,verifyRoster};
