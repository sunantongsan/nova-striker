// The household update: ducks for land, water and air, dressed-up towers, and every trick seen happening in a battle.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'../features/duck-base'),game=fs.readFileSync(path.join(dir,'game.js'),'utf8');
const section=name=>{const a=game.indexOf('// ---- src/'+name+'.js ----\n');assert(a>0,name);return game.slice(a,game.indexOf('\n// ---- src/',a+10)+1);};
const e=new Function(`"use strict";
var stub=()=>new Proxy({},{get(t,k){if(!(k in t)){const a=Array.from({length:15},()=>({file:''}));a.byLevel=[null];t[k]={stages:a,rubble:{}};}return t[k];}});
var ART={buildings:stub(),turrets:stub(),walls:{},troops:{}},MAP=64,TEST=false,window={},renderFraction=null,duckText=v=>v,kitText=(a,b)=>b,now=()=>1e12,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),canvas={},dirty;
var noop=()=>{},sfx=noop,toast=noop,buzz=noop,burst=noop,crashFx=noop,muzzleFx=noop,meleeFx=noop,impactFx=noop,emitSmoke=noop,finishPlayerRaid=noop,heroCaption=noop,cancelCommandBox=noop,signalHqDefense=noop,equippedAids=()=>[],D;
`+['02-data','03-home','04-battle','08-field'].map(section).join('')+game.slice(game.indexOf('var KIT_NAMES='),game.indexOf('function kitPortrait('))+`
return{HOUSE_GUNS,HOUSE_WEAR,HOUSE_MOVES,HOUSE_TEXT,KIT_NEED,DESIGN_PRICE,kitLevel,kitRules,kitStats,kitName,kitTip,towerTip,designQuote,FIELDS,B,U,flies,onWater,kitGuns,
battle(base,ev,ticks,probe){D={buildings:[],army:{}};setField(base.field.map);startRaid(0,base);var i=0;for(var tick=0;tick<=ticks;tick++){while(i<ev.length&&ev[i].t===tick){var q=ev[i++];if(R.over)break;R.pick=q.k;if(!deploy(q.x,q.y))throw Error('deploy '+q.k);}if(tick===ticks||R.over)break;raidTick(.05);if(probe)probe(R,tick);R.fx.length=0;}var out={pct:R.pct||0,time:R.tick};R=null;return out;}};`)();
const all=[...e.HOUSE_GUNS,...e.HOUSE_WEAR,...e.HOUSE_MOVES];assert.equal(all.length,28);assert.equal(new Set(all).size,28);
for(const i of all){assert(e.KIT_NEED[i]>=1&&e.KIT_NEED[i]<=11);assert(e.HOUSE_TEXT[i].length===6&&e.kitName(i)&&e.kitTip(i)&&e.towerTip(i));assert(fs.existsSync(path.join(dir,'assets/maker_'+i+'.webp')));}
// Blueprints. Duck: suit, hat, pack, gun, colour, one or two ways to move in order. Tower: base, colour, four sockets, extra, foot.
for(const good of [[10,13,16,40],[50,53,56,46,3],[10,13,16,4,0,60,0],[31,55,58,48,7,62,66]])assert(e.kitLevel(good,false)<=11,String(good));
for(const bad of [[10,13,16,4,0,0,0],[10,13,16,4,0,66,62],[10,13,16,4,0,62,62],[10,13,16,4,8,62,0],[60,13,16,4],[10,13,16,4,0,50,0],[53,50,16,4]])assert.equal(e.kitLevel(bad,false),99,String(bad));
for(const good of [[0,1,46,0],[0,1,46,4,19],[0,1,4,0,0,0,50,0],[1,2,46,4,19,0,58,69]])assert(e.kitLevel(good,true)<=11,String(good));
for(const bad of [[0,1,46,46],[0,1,46,4,19,40],[0,1,4,0,0,0,0,0],[0,1,4,0,19,0,50,0],[0,1,0,0,0,0,50,0],[0,1,4,0,0,0,60,50]])assert.equal(e.kitLevel(bad,true),99,String(bad));
assert(e.kitRules([[0,1,46,0],[0,1,4,0,0,0,58,0],[0,1,4,0,0,0,58,0]]));assert(!e.kitRules([[0,1,46,0],[0,2,46,0]]));assert(!e.kitRules(Array(3).fill([0,1,4,0,0,0,58,0])));
assert(e.designQuote([10,13,16,4,0,62,66],5).price>e.designQuote([10,13,16,4],5).price);
// A small base on the crescent bay: the duck house, eight towers and a wall round the landing side of the middle camp.
const M=5,F=e.FIELDS[M],N=F.size,camp=z=>{const l=[];F.camp.forEach((c,n)=>{if(c===z&&!F.terrain[n])l.push([n%N,Math.floor(n/N)]);});return l;};
function layout(kits){
  const used=new Set(),list=[{id:1,k:'hq',x:Math.floor(F.main.x)-1,y:Math.floor(F.main.y)-1,lv:6}];const mark=(x,y,s)=>{for(let i=-1;i<=s;i++)for(let j=-1;j<=s;j++)used.add((x+i)+','+(y+j));};mark(list[0].x,list[0].y,3);let id=2,n=0;
  for(let z=1;z<10&&n<9;z++){const tiles=camp(z),set=new Set(tiles.map(String));for(const [x,y] of tiles){if(n>=9)break;if([[0,0],[1,0],[0,1],[1,1]].some(([i,j])=>used.has((x+i)+','+(y+j))||!set.has((x+i)+','+(y+j))))continue;const kit=kits&&kits[n%kits.length];list.push({id:id++,k:kit?'slingshot':n%3?'honeypump':'slingshot',x,y,lv:5,...(kit?{kit}:{})});mark(x,y,2);if(++n%2===0)break;}}
  return list;
}
function fight(parts,count,kits,probe,extra){
  const seen={},note=(k,v)=>{seen[k]=Math.max(seen[k]||0,v===undefined?1:v);},ev=[];for(let i=0;i<count;i++){const b=F.beach[(20+i*2)%F.beach.length];ev.push({t:4+i*2,k:'maker',x:b%N+.5,y:Math.floor(b/N)+.5});}
  if(extra)for(let i=0;i<8;i++)ev.push({t:30+i,k:extra,x:ev[0].x,y:ev[0].y});
  const list=layout(kits),base=()=>({buildings:list.map(b=>({...b})),field:{v:1,map:M,guards:[]},cats:[],heroes:{},aids:[],army:{maker:count,...(extra?{[extra]:8}:{})},maker:parts,makers:{},studioLevel:11,specVersion:1,fitnessVersion:2,fitness:{maker:4,[extra]:3},honeyVersion:1,commandVersion:1,loot:{honey:0,veggie:0,syrup:0},seed:3,startedAt:1e12});
  const r=e.battle(base(),ev,5400,(R,t)=>probe&&probe(R,note,t)),again=e.battle(base(),ev,5400);assert.deepEqual(r,again,'a battle replays the same: '+parts);return {...r,seen};
}
const D=(...m)=>[10,13,16,4,0,...m,...(m.length<2?[0]:[])],ducks=R=>R.ducks.filter(o=>!o.dead);
let r=fight(D(68),6,null,(R,s)=>{s('dived',ducks(R).filter(o=>o.under&&e.onWater(o.x,o.y)).length);R.shots.forEach(q=>{if(q.from.k&&q.target&&q.target.under)s('hitUnder');});});assert(r.seen.dived>0);
r=fight(D(66),4,null,(R,s)=>s('air',ducks(R).filter(e.flies).length));assert.equal(r.seen.air,4);assert(r.pct>0);
r=fight(D(65),4,null,(R,s)=>s('down',ducks(R).filter(o=>o.landed&&!e.flies(o)).length));assert(r.seen.down>0,'umbrellas land');
r=fight(D(69),2,null,(R,s)=>{s('aboard',R.troops.filter(o=>o.ride).length);s('fork',R.troops.filter(o=>o.kind==='giant'&&!o.dead&&!o.ride&&!o.under&&R.tick>900).length);},'giant');assert(r.seen.aboard>0,'the tub takes ducks');assert(r.seen.fork>0,'and puts them ashore');
r=fight([51,13,16,4],6,null,(R,s)=>s('giant',ducks(R).filter(o=>o.giant).length));assert(r.seen.giant>=1,'three make one');
r=fight([10,55,16,4],4,[[0,1,4,0]],(R,s)=>{ducks(R).forEach(o=>{if(o.spy)s('hidden');});R.shots.forEach(q=>{if(q.from.k&&q.target.spy)s('shotAtSpy');});});assert(r.seen.hidden&&!r.seen.shotAtSpy,'towers do not fire at a spy');
r=fight([10,13,16,45],6,[[0,1,2,0]],(R,s)=>ducks(R).forEach(o=>{if(o.copy===2)s('kept');}));assert(r.seen.kept,'the box keeps the weapon of a fallen tower');
r=fight([52,13,56,41],6,null,(R,s)=>{s('puddle',R.puddles.length);s('cover',ducks(R).filter(o=>o.shield>R.aidClock).length);});assert(r.seen.puddle>0);
r=fight([31,34,37,4],8,[[0,1,4,0,0,0,58,0]],(R,s)=>{s('veiled',R.buildings.filter(b=>!b.dead&&b.veiled).length);s('shown',R.buildings.filter(b=>!b.dead&&b.hide&&!b.veiled).length);ducks(R).forEach(o=>{if(o.target&&o.target.veiled&&!o.wasTarget)s('aimed');});});assert(r.seen.veiled>0&&r.seen.shown>0);
r=fight([31,34,37,4],8,[[0,1,46,0]],(R,s)=>R.shots.forEach(q=>{if(q.from.k){const d=Math.hypot(q.tx-q.fx,q.ty-q.fy);s('far',d);if(q.t===0)s('near',-d);}}));assert(r.seen.far>10,'the dragon jar outranges everything');
r=fight([31,34,37,4],8,[[0,1,48,0]],(R,s)=>s('sent',ducks(R).filter(o=>o.sentBack).length));assert(r.seen.sent>0,'the fridge sends raiders back');
r=fight([31,34,37,40],8,[[0,1,4,0,0,0,57,69]],(R,s)=>s('guards',R.troops.filter(o=>o.guardUnit).length));assert(r.seen.guards>=2,'the bathtub calls its crew');
console.log('PASS household: 28 parts, blueprints, land, water and air, merging, spying, keeping weapons, disguises, and identical replays');
