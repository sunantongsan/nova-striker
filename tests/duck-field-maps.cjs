// The big maps: an old base moves over complete, every building stands on a plot, and every plot can be reached.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'../features/duck-base'),game=fs.readFileSync(path.join(dir,'game.js'),'utf8'),bridge=fs.readFileSync(path.join(dir,'bridge.js'),'utf8');
function section(name){const a=game.indexOf('// ---- src/'+name+'.js ----\n');assert(a>0,name);return game.slice(a,game.indexOf('\n// ---- src/',a+10)+1);}
const engine=new Function(`"use strict";
var stub=()=>new Proxy({},{get(t,k){if(!(k in t)){const a=Array.from({length:15},()=>({file:''}));a.byLevel=[null];t[k]={stages:a,rubble:{}};}return t[k];}});
var ART={buildings:stub(),turrets:stub(),walls:{},troops:{}},MAP=64,TEST=false,window={},duckText=v=>v,now=Date.now,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
`+['02-data','03-home','04-battle','08-field'].map(section).join('')+`return{B,FIELDS,maxCount,spreadLayout,plotFor,plotCap,defaultPosts,validField,postCap,landingTile,campTile,setField,onWater};`)();
const {B,FIELDS,maxCount,spreadLayout,plotFor,plotCap,landingTile,campTile}=engine;
FIELDS.forEach((m,f)=>{
  assert.equal(m.terrain.length,m.size*m.size);
  const N=m.size,seen=new Uint8Array(N*N),todo=[];
  for(let i=0;i<N*N;i++) if((m.camp?landingTile(m,i%N,Math.floor(i/N)):i%N-Math.floor(i/N)<m.landing) && !m.terrain[i]){seen[i]=1;todo.push(i);}
  while(todo.length){const c=todo.pop(),x=c%N,y=Math.floor(c/N);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Y=y+b,n=Y*N+X;if(X<0||Y<0||X>=N||Y>=N||seen[n]||(m.terrain[n]&&m.terrain[n]<4))continue;seen[n]=1;todo.push(n);}}
  for(const p of m.points.concat(m.main)) assert(seen[Math.floor(p.y)*N+Math.floor(p.x)],m.name+' can be reached on foot');
  if(m.camp){ // raiders can reach every camp over ground nobody can build on, and nobody builds on a beach
    assert(m.beach.length>100);const free=new Uint8Array(N*N),q=m.beach.slice();q.forEach(i=>free[i]=1);
    while(q.length){const c=q.pop();for(const d of[1,-1,N,-N]){const n=c+d;if(free[n]||(m.terrain[n]&&m.terrain[n]<4)||m.camp[n]&&m.camp[n]<10)continue;free[n]=1;q.push(n);}}
    for(let z=1;z<=9;z++){let edge=0;m.camp.forEach((k,n)=>{if(k===z){assert(!m.terrain[n]);assert(seen[n],m.name+' camp '+z);if([1,-1,N,-N].some(d=>free[n+d]))edge++;}});assert(edge>=4,m.name+' camp '+z+' has a way in');assert(m.caps[z]>=(z===8||z===9?7:9),m.name+' camp '+z+' '+m.caps[z]);}
    m.points.forEach((p,i)=>{assert.equal(campTile(m,p.x,p.y),i+2);assert.equal(plotFor(m,'wall',Math.floor(p.pole.x),Math.floor(p.pole.y))>=0,true);assert.equal(m.camp[Math.floor(p.pole.y)*N+Math.floor(p.pole.x)]%10,0,'the lamp is not in the way');});
  }
  for(let hq=1;hq<=15;hq++){
    let id=1;const old=[];
    for(const k of Object.keys(B)){const n=k==='hq'?1:Math.max(0,maxCount(k,hq));for(let i=0;i<n;i++)old.push({id:id++,k,x:1,y:1,lv:k==='hq'?hq:1,up:i?undefined:{to:2,until:9}});}
    if(hq>=5)for(let i=0;i<Math.min(7,hq-3);i++)old.push({id:id++,k:"slingshot",lv:1,x:1,y:1,kit:[0,0,4,0]});
    const now=spreadLayout(old,f),used=new Set(),load={};
    assert.deepEqual(now,spreadLayout(old,f),'the same on every device');
    assert.deepEqual(now.map(({id,k,lv,up})=>({id,k,lv,up})),old.map(({id,k,lv,up})=>({id,k,lv,up})),'nothing lost or changed');
    for(const b of now){const z=plotFor(m,b.k,b.x,b.y);assert(z,m.name+' hq '+hq+' '+b.k+' stands on a plot');if(b.k!=='hq'&&b.k!=='wall')load[z]=(load[z]||0)+1;
      for(let j=0;j<B[b.k].size;j++)for(let i=0;i<B[b.k].size;i++){const t=(b.y+j)*N+b.x+i;assert(!used.has(t),'no overlap');used.add(t);}}
    for(const z of Object.keys(load)) assert(load[z]<=plotCap(m,+z,hq),m.name+' hq '+hq+' plot '+z+' has room');
    engine.validField({v:1,map:f,guards:engine.defaultPosts(f,hq)},hq);
  }
});
// Beyond the cliffs is sky, not sea: water ducks swim in the ponds and rivers only.
assert.equal(FIELDS.length,25);assert.equal(FIELDS.filter(m=>m.air).length,13);
FIELDS.forEach((m,f)=>{if(!m.art)return;engine.setField(f);let wet=0;m.terrain.forEach((k,n)=>{const w=engine.onWater(n%m.size+.5,Math.floor(n/m.size)+.5);if(m.air&&m.air[n]){assert.equal(k,1);assert(!w);}else assert.equal(w,k===1);wet+=w;});assert(wet>60,m.name+' has water');for(const p of[...m.points,m.main])assert(!engine.onWater(p.x,p.y));});
// Every Thai line of the new screens is translated.
const ui=game.slice(game.indexOf('// ---- src/08-field.js ----'));
for(const m of ui.matchAll(/duckText\('([^']+)'\)/g)){const key=(/[ก-๙]+(?:[^\n<>"'=ก-๙]*[ก-๙]+)*/.exec(m[1])||[])[0];assert(!key||bridge.includes('"'+m[1]+'":')||bridge.includes('"'+key+'":')||bridge.includes('"'+m[1].trim()+'":')||bridge.includes("'"+m[1]+"':")||bridge.includes("'"+key+"':"),'missing translation: '+m[1]);}
console.log('PASS big maps: every base level moves over complete on all '+FIELDS.length+' maps');
