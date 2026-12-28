'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=process.argv[2]||process.cwd();const {field,replay}=require(path.resolve(root,'functions/game'));const {bot}=require(path.resolve(root,'functions/bots'));const {RaidStore}=require(path.resolve(root,'vps/store.cjs'));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'duck-three-'));const s=new RaidStore(path.join(dir,'r.sqlite'));let t=1e12;
try {
const map=5, m=field.FIELDS[map], designs={maker:[10,13,16,4,0,60,0],maker2:[10,13,16,4,0,66,0],maker3:[10,13,16,4,0,64,0]};
for(const p of Object.values(designs))assert(field.kitLevel(p,false)<=11);
const flags={guardVersion:1,allianceVersion:1,carrotVersion:2,fitnessVersion:2,commandVersion:1,fieldVersion:1,landVersion:1,honeyVersion:1,jarVersion:1,kitVersion:1,specVersion:1,powerVersion:2,towerVersion:1,houseVersion:1};
let n=0,original;do original=bot(n++,t).layout.map(({id,k,x,y,lv})=>({id,k,x,y,lv}));while(original.find(b=>b.k==='hq').lv<13);
const base=(name)=>{
 let l=original.filter(b=>!field.B[b.k].retired).map(b=>({...b})); l.find(b=>b.k==='hq').lv=15;
 function level(k,lv,count=1){let matches=l.filter(b=>b.k===k);while(matches.length<count){const b={id:9000+l.length,k,x:0,y:0,lv};l.push(b);matches.push(b);}for(const b of matches)b.lv=lv;}
 level('studio',11);level('forge',11);level('camp',15,4);let seen={};l=l.map(b=>({...b,lv:Math.min(b.lv,field.bMaxLv(b.k,15))})).filter(b=>(field.B[b.k].unlock||1)<=15&&(seen[b.k]=(seen[b.k]||0)+1)<=field.maxCount(b.k,15));l=field.spreadLayout(l,map);
 return {...flags,layout:l,field:{v:1,map,guards:field.defaultPosts(map,15)},res:{honey:100000,veggie:0,syrup:0},seq:0,name,maker:designs.maker,makers:{maker2:designs.maker2,maker3:designs.maker3}};
};
const nearWet=[];for(const n of m.beach){const x=n%m.size+.5,y=Math.floor(n/m.size)+.5;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let X=x+dx,Y=y+dy;if(m.terrain[Math.floor(Y)*m.size+Math.floor(X)]===1&&!m.air?.[Math.floor(Y)*m.size+Math.floor(X)])nearWet.push([X,Y]);}}
const beaches=m.beach.map(n=>[n%m.size+.5,Math.floor(n/m.size)+.5]);assert(nearWet.length);
for(const [idx,k] of Object.keys(designs).entries()){
 const owner='owner'+idx,target='target'+idx;s.uploadBase(owner,base(owner),t);s.uploadBase(target,base(target),t);t+=200000;const a=s.startAttack(owner,{...flags,army:{[k]:45},nonce:'custom-'+idx,target},t);assert.equal(a.battle.army[k],45);assert.deepEqual(k==='maker'?a.battle.maker:a.battle.makers[k],designs[k]);
 const spotCandidates=(k==='maker3'?nearWet:beaches).slice().sort((a,b)=>Math.hypot(a[0]-m.main.x,a[1]-m.main.y)-Math.hypot(b[0]-m.main.x,b[1]-m.main.y));
 let spot;for(const p of spotCandidates){try{replay(a.battle,[{t:0,k,x:p[0],y:p[1]}],0,0);spot=p;break;}catch(e){if(e.message!=='deployment')throw e;}}
 assert(spot, k+' cannot deploy');if(k==='maker3'){assert.equal(m.terrain[Math.floor(spot[1])*m.size+Math.floor(spot[0])],1);const dryBattle={...a.battle,army:{maker:1,maker2:1}};for(const other of ['maker','maker2'])assert.throws(()=>replay(dryBattle,[{t:0,k:other,x:spot[0],y:spot[1]}],0,0),/deployment/);}
 const events=Array.from({length:45},()=>({t:0,k,x:spot[0],y:spot[1]}));const r=replay(a.battle,events,6000,300000);assert.deepEqual(replay(a.battle,events,6000,300000),r);assert(r.pct>0,k+' no damage'); console.log(JSON.stringify({k,design:designs[k],count:45,housing:45*field.U[k].space,spot,water:k==='maker3',pct:r.pct,stars:r.stars}));t+=400000;
}
} finally {s.db.close();fs.rmSync(dir,{recursive:true,force:true});}
