'use strict';
// Local development only: copies a full base client including its available art,
// then appends the connected module. Never creates a patch manifest.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'../features/duck-base');
const variant=process.argv[2],url=process.argv[3];
if(!['legacy','native71'].includes(variant)||!/^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/duck-war\/v1$/.test(url||''))
 throw Error('Usage: node scripts/duck-island-connected-stage.cjs legacy|native71 http://127.0.0.1:PORT/duck-war/v1');
// Isolated QA candidate: push apart units without permitting land troops to end a frame in water.
// Deliberately leave versioned online replay unchanged until the server uses identical rules.
function installShorelineGuard(w) {
  if (!w.DUCK_ISLAND_CONNECTED_STAGE || typeof w.separate!=='function' || typeof w.terrainBlocks!=='function') return false;
  const raw=w.separate; let xs=new Float64Array(0),ys=new Float64Array(0),flags=new Uint8Array(0);
  function allowed(t,x,y){return !w.terrainBlocks(x,y)||!!(t.swim&&typeof w.onWater==='function'&&w.onWater(x,y));}
  function eligible(t){
    if(t.dead||t.ride||t.jump||t.under)return false;
    const u=w.U[t.kind]||{};
    const air=typeof w.flies==='function'?w.flies(t):!!u.air;
    return !air&&!u.burrow;
  }
  w.separate=function(){
    const r=w.R;
    if (!r||r.online||!Array.isArray(r.troops))return raw.apply(this,arguments);
    const list=r.troops,n=list.length;
    if(xs.length<n){xs=new Float64Array(n*2);ys=new Float64Array(n*2);flags=new Uint8Array(n*2);}
    for(let i=0;i<n;i++){const t=list[i];xs[i]=t.x;ys[i]=t.y;flags[i]=eligible(t)&&allowed(t,t.x,t.y)?1:0;}
    const result=raw.apply(this,arguments);
    for(let i=0;i<n;i++){
      if(!flags[i])continue;
      const t=list[i],x=t.x,y=t.y,ox=xs[i],oy=ys[i];
      if(Math.floor(x)===Math.floor(ox)&&Math.floor(y)===Math.floor(oy)||allowed(t,x,y))continue;
      // Slide parallel to the shoreline where possible. The original legal point is the final fallback.
      if(allowed(t,x,oy))t.y=oy;
      else if(allowed(t,ox,y))t.x=ox;
      else {t.x=ox;t.y=oy;}
    }
    return result;
  };
  return true;
}
// Small regression gates run each time the isolated QA bundle is built.
{
 const assert=require('node:assert/strict');
 for(const type of ['land','swim','air','cliff','online','jump','ride','burrow']){
   const t={kind:type==='air'?'air':type==='burrow'?'burrow':'duck',x:2.05,y:2.05,swim:type==='swim',jump:type==='jump',ride:type==='ride'};
   const w={DUCK_ISLAND_CONNECTED_STAGE:true,U:{air:{air:true},burrow:{burrow:true},duck:{}},R:{troops:[t],online:type==='online'},terrainBlocks:(x,y)=>y<2||x<0,onWater:(x,y)=>y<2&&type!=='cliff',separate(){t.x+=.06;t.y-=.1;}};
   assert.equal(installShorelineGuard(w),true);w.separate();
   assert.equal(t.y>=2,['land','cliff'].includes(type),type);
 }
}
const output=fs.mkdtempSync(path.join(os.tmpdir(),'duck-island-stage-'));
const workshop=require('../features/duck-base/clan-island/workshop-icons.js');
const src=variant==='native71'?path.join(root,'native71'):root;
for(const name of ['index.html','game.js','bridge.js','services.js','transition.js'])fs.copyFileSync(path.join(src,name),path.join(output,name));
if(fs.existsSync(path.join(root,'assets')))fs.cpSync(path.join(root,'assets'),path.join(output,'assets'),{recursive:true});
fs.mkdirSync(path.join(output,'assets'),{recursive:true});
fs.copyFileSync(path.join(root,'clan-island/island.webp'),path.join(output,'assets/clan_island.webp'));
for(const name of ['kit_inventions_icons.webp','kit_classic_icons.webp','kit_household_icons.webp'])fs.copyFileSync(path.join(root,'clan-island',name),path.join(output,'assets',name));
const file=path.join(output,'game.js'),code=fs.readFileSync(file,'utf8');
if(!code.includes('var RAID_SERVER='))throw Error('Unsupported client');
const replaced=code.replace(/var RAID_SERVER=\{[^\n]+\};/, 'var RAID_SERVER='+JSON.stringify({enabled:true,url})+';');
if(replaced===code)throw Error('Could not configure local test endpoint');
fs.writeFileSync(file,workshop.inject(replaced)+'\n;'+fs.readFileSync(path.join(root,'clan-island/workshop-icons.js'),'utf8')+'\n;window.DUCK_ISLAND_CONNECTED_STAGE=true;\n'+fs.readFileSync(path.join(root,'clan-island/connected.js'),'utf8')+'\n;('+installShorelineGuard.toString()+')(window);');
// Load compatibility only in the staged bundle. Do not change the source or live manifest.
const compat='webview-compat.js';
fs.copyFileSync(path.join(root,'clan-island',compat),path.join(output,compat));
const html=path.join(output,'index.html');
const original=fs.readFileSync(html,'utf8');
if(!original.includes('<head>'))throw Error('Missing staging page head');
fs.writeFileSync(html,require('./duck-webview-css.cjs').withFallbacks(original).replace('<head>','<head><script src="'+compat+'"></script>'));
console.log(output);
