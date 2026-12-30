'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=process.argv[2]||process.cwd();const {field,replay}=require(path.resolve(root,'functions/game'));const {bot}=require(path.resolve(root,'functions/bots'));const {RaidStore}=require(path.resolve(root,'vps/store.cjs'));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'duck-three-'));const s=new RaidStore(path.join(dir,'r.sqlite'));let t=1e12;
try {
const map=5,m=field.FIELDS[map],guns=[4,1,2,3,5,8,20,23,21,22,25,24,28,26,27,29,43,40,47,41,44,45,42,46,48],moves=[60,61,62,63,64,65,66,67,68,69],suits=[10,11,12,30,31,32,50,51,52],hats=[13,14,15,33,34,35,53,54,55],packs=[16,17,18,36,37,38,56,57,58];
const designs=guns.map((g,i)=>[suits[i%9],hats[(i+3)%9],packs[(i+6)%9],g,i%8,moves[i%10],0]);
for(const p of designs)assert(field.kitLevel(p,false)<=11);
const covered=new Set(designs.flatMap(p=>[...p.slice(0,4),p[5]]));assert.equal(covered.size,62);assert.equal(new Set(designs.map(p=>p[4])).size,8);
const flags={guardVersion:1,allianceVersion:1,carrotVersion:2,fitnessVersion:2,commandVersion:1,fieldVersion:1,landVersion:1,honeyVersion:1,jarVersion:1,kitVersion:1,specVersion:1,powerVersion:2,towerVersion:1,houseVersion:1};
let n=0,original;do original=bot(n++,t).layout.map(({id,k,x,y,lv})=>({id,k,x,y,lv}));while(original.find(b=>b.k==='hq').lv<13);
const base=(name,parts)=>{
 let l=original.filter(b=>!field.B[b.k].retired).map(b=>({...b})); l.find(b=>b.k==='hq').lv=15;
 function level(k,lv,count=1){let matches=l.filter(b=>b.k===k);while(matches.length<count){const b={id:9000+l.length,k,x:0,y:0,lv};l.push(b);matches.push(b);}for(const b of matches)b.lv=lv;}
 level('studio',11);level('forge',11);level('camp',15,4);let seen={};l=l.map(b=>({...b,lv:Math.min(b.lv,field.bMaxLv(b.k,15))})).filter(b=>(field.B[b.k].unlock||1)<=15&&(seen[b.k]=(seen[b.k]||0)+1)<=field.maxCount(b.k,15));l=field.spreadLayout(l,map);
 return {...flags,layout:l,field:{v:1,map,guards:field.defaultPosts(map,15)},res:{honey:100000,veggie:0,syrup:0},seq:0,name,maker:parts};
};
const nearWet=[];for(const n of m.beach){const x=n%m.size+.5,y=Math.floor(n/m.size)+.5;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let X=x+dx,Y=y+dy;if(m.terrain[Math.floor(Y)*m.size+Math.floor(X)]===1&&!m.air?.[Math.floor(Y)*m.size+Math.floor(X)])nearWet.push([X,Y]);}}
const beaches=m.beach.map(n=>[n%m.size+.5,Math.floor(n/m.size)+.5]);assert(nearWet.length);
let destroyed=0,zero=0;
for(const [idx,parts] of designs.entries()){
 const k='maker',wet=[62,63,64,68,69].includes(parts[5]),owner='owner'+idx,target='target'+idx;
 s.uploadBase(owner,base(owner,parts),t);s.uploadBase(target,base(target,parts),t);t+=200000;
 const a=s.startAttack(owner,{...flags,army:{maker:45},nonce:'equipment-'+idx,target},t);
 assert.equal(a.battle.army.maker,45);assert.equal(a.battle.army.maker*field.U.maker.space,360);assert.deepEqual(a.battle.maker,parts);
 const spots=(wet?nearWet:beaches).slice().sort((a,b)=>Math.hypot(a[0]-m.main.x,a[1]-m.main.y)-Math.hypot(b[0]-m.main.x,b[1]-m.main.y));
 let spot;for(const p of spots){try{replay(a.battle,[{t:0,k,x:p[0],y:p[1]}],0,0);spot=p;break;}catch(e){if(e.message!=='deployment')throw e;}}
 assert(spot,'Cannot deploy '+idx);if(wet)assert.equal(m.terrain[Math.floor(spot[1])*m.size+Math.floor(spot[0])],1);
 const events=Array.from({length:45},()=>({t:0,k,x:spot[0],y:spot[1]}));const r=replay(a.battle,events,6000,300000);
 assert.deepEqual(replay(a.battle,events,6000,300000),r);assert(Number.isFinite(r.pct)&&r.pct>=0&&r.pct<=1);
 if(r.pct>0)destroyed++;else zero++;
 console.log('EQUIPMENT REPLAY',JSON.stringify({idx,parts,count:45,housing:360,water:wet,pct:r.pct,stars:r.stars}));t+=400000;
}
console.log('EQUIPMENT SERVER COVERAGE',JSON.stringify({designs:designs.length,partIds:covered.size,dyes:8,destroyed,zero,deterministic:true}));
} finally {s.db.close();fs.rmSync(dir,{recursive:true,force:true});}
