'use strict';
// Isolated design prototype. Not imported by the game or server.
// All progression is additive. Existing b.k/b.kit and troop blueprint IDs never change.
const tiers = Object.freeze([
  Object.freeze({hq:5, tower:5, forge:1, share:0.12, research:0.18, hours:2}),
  Object.freeze({hq:8, tower:8, forge:4, share:0.10, research:0.24, hours:6}),
  Object.freeze({hq:11,tower:11,forge:7, share:0.08, research:0.32, hours:12}),
  Object.freeze({hq:14,tower:14,forge:10,share:0.05, research:0.40, hours:24})
]);
const needs = Object.freeze({4:1,19:1,20:1,1:2,23:2,2:3,21:3,3:4,22:4,5:5,25:5,8:6,24:6,28:7,26:8,27:9,29:10,43:2,40:2,47:3,41:3,44:4,45:5,42:6,46:8,48:9});
const defenses = new Set(['slingshot','boxtower','carrottower','mortar','watergun','chili','flamecrew','popcorn','microwave','dryer']);
const int = n => Number.isSafeInteger(n) && n >= 0;
function slots({hq,forge,tower}){
  if (![hq,forge,tower].every(int)) throw new TypeError('invalid levels');
  return tiers.filter(t=>hq>=t.hq && forge>=t.forge && tower>=t.tower).length;
}
function check(b, guns, levels){
  if (!b || !defenses.has(b.k) || b.kit || b.up || !b.lv || !Array.isArray(guns)) return 'unavailable';
  if (!guns.every(id=>int(id) && Object.hasOwn(needs,id))) return 'unknown-part';
  if (new Set(guns).size!==guns.length) return 'duplicate';
  if (guns.some(id=>needs[id]>levels.forge)) return 'research-locked';
  // Honor existing dragon jar's two-socket weight; maximum 4 physical sockets.
  if (guns.length+Number(guns.includes(46))>slots({hq:levels.hq,forge:levels.forge,tower:b.lv})) return 'socket-locked';
  return null;
}
function preview(b, guns, levels, honeyLimit){
  const error=check(b,guns,levels);
  if (error) return {ok:false,error};
  if (!int(honeyLimit) || !honeyLimit) throw new TypeError('invalid economy tier');
  const mounted = guns.slice().sort((a,b)=>a-b);
  const structural = mounted.length+Number(mounted.includes(46));
  const addedShare = Math.round(mounted.reduce((sum,_,i)=>sum+tiers[i].share,0)*100);
  let paid=0,hours=0;
  for(let i=0;i<structural;i++){
    paid += Math.ceil(honeyLimit*tiers[i].research);
    hours += tiers[i].hours;
  }
  // This is a preview of a wholly new loadout, not a charge/transaction.
  // The live implementation must calculate only new research/parts from a server-owned ledger.
  return {ok:true, original:b.k, weapons:mounted, housing:structural, max:slots({hq:levels.hq,forge:levels.forge,tower:b.lv}),
    normalDamagePct:100, supplementalDpsBudgetPct:addedShare, honey:paid, hours, silhouette:mounted.length?'integrated-'+b.k+'-'+mounted.join('-'):'original-'+b.k};
}
const moveForms = Object.freeze({60:'wheeled-chassis',61:'spring-strider',62:'armored-hull',63:'amphibious-hull',64:'oar-skiff',65:'glider-wing',66:'rotor-body',67:'balloon-pod',68:'dive-shell',69:'ferry-deck'});
const suits = new Set([10,11,12,30,31,32,50,51,52]);
const hats = new Set([13,14,15,33,34,35,53,54,55]);
const packs = new Set([16,17,18,36,37,38,56,57,58]);
function duckForm(parts){
  if (!Array.isArray(parts) || ![4,5,7].includes(parts.length) || !parts.every(int) || !suits.has(parts[0]) || !hats.has(parts[1]) || !packs.has(parts[2]) || !Object.hasOwn(needs,parts[3]) || parts[3]===19 ||
    (parts.length===5 && (parts[4]<1||parts[4]>7)) || (parts.length===7 && (parts[4]>7||!Object.hasOwn(moveForms,parts[5])||parts[6]&&(!Object.hasOwn(moveForms,parts[6])||parts[6]<=parts[5])))) throw new TypeError('invalid duck blueprint');
  const moves=parts.length===7?parts.slice(5).filter(Boolean):[];
  const air=moves.some(i=>i>=65&&i<=67), water=moves.some(i=>i>=62&&i<=64||i>=68);
  const domain=air?'air':water?'water':'land'; // matches native71 tuneMakers/outfit precedence
  return {domain, amphibious:water, shape:moves.map(i=>moveForms[i]).join('+')||'walking-duck',
    body:'body-'+parts[0], head:'head-'+parts[1], back:'back-'+parts[2], weapon:'integrated-'+parts[3],
    dye:parts[4]||0, key:['fusion-v1',parts.join('-')].join(':')};
}
module.exports={tiers,slots,check,preview,duckForm,needs};
