'use strict';
// Isolated visual-only trial. No change to movement, damage, targeting, saves or network.
const helper=`var raidFogByBattle=new WeakMap();
function makeRaidFog(size){var step=5,n=Math.ceil(size/step);return {size:size,step:step,n:n,seen:new Uint8Array(n*n),occupied:new Uint8Array(n*n),count:0,path:null};}
function revealRaidFog(fog,units){
 var n=fog.n,step=fog.step;fog.occupied.fill(0);
 for(var i=0;i<units.length;i++){
  var t=units[i];if(t.dead||t.gone||!Number.isFinite(t.x)||!Number.isFinite(t.y))continue;
  var cx=Math.floor(t.x/step),cy=Math.floor(t.y/step);if(cx<0||cy<0||cx>=n||cy>=n)continue;
  var k=cy*n+cx;if(fog.occupied[k])continue;fog.occupied[k]=1;
  for(var y=Math.max(0,cy-1);y<=Math.min(n-1,cy+1);y++)for(var x=Math.max(0,cx-1);x<=Math.min(n-1,cx+1);x++){
   var idx=y*n+x;if(!fog.seen[idx]){fog.seen[idx]=1;fog.count++;fog.path=null;}
  }
 }
}
function revealAllRaidFog(fog){fog.seen.fill(1);fog.count=fog.seen.length;fog.path=null;}
function raidFogSeen(fog,x,y,size){
 if(!fog||fog.count===fog.seen.length||!Number.isFinite(x)||!Number.isFinite(y))return true;
 var n=fog.n,s=fog.step,extent=Math.max(0,(size||0)-.00001),x0=Math.max(0,Math.floor(x/s)),y0=Math.max(0,Math.floor(y/s)),x1=Math.min(n-1,Math.floor((x+extent)/s)),y1=Math.min(n-1,Math.floor((y+extent)/s));
 if(x0>x1||y0>y1)return true;
 for(var j=y0;j<=y1;j++)for(var i=x0;i<=x1;i++)if(fog.seen[j*n+i])return true;return false;
}
function raidFogForDraw(){
 if(screen!=='raid'||!R||R.online||!R.started||R.over||!R.bodyPerfCandidate)return null;
 var fog=raidFogByBattle.get(R);if(!fog||fog.size!==MAP){fog=makeRaidFog(MAP);raidFogByBattle.set(R,fog);}
 if(R.qaRevealAllFog){if(fog.count!==fog.seen.length)revealAllRaidFog(fog);}else revealRaidFog(fog,R.ducks||R.troops.filter(function(t){return t.side==='duck';}));
 var m=R.guardRouteMetrics;m.fogFrames=(m.fogFrames||0)+1;m.fogRevealed=fog.count;m.fogTotal=fog.n*fog.n;
 return fog;
}
function paintRaidFog(fog){
 if(!fog||fog.count===fog.n*fog.n)return;
 if(!fog.path){var p=new Path2D(),s=fog.step,n=fog.n;
  for(var y=0;y<n;y++)for(var x=0;x<n;x++)if(!fog.seen[y*n+x])p.rect(x*s,y*s,Math.min(s,fog.size-x*s),Math.min(s,fog.size-y*s));
  fog.path=p;
 }
 var d=view.dpr,k=H*cam.s*d;ctx.save();ctx.setTransform(k,k*ISO,-k,k*ISO,(view.w/2+cam.x)*d,(view.h/2+cam.y)*d);
 ctx.fillStyle='rgba(14,23,39,.84)';ctx.fill(fog.path);ctx.restore();
}
function fogHideBuilding(fog,b){if(!fog||raidFogSeen(fog,b.x,b.y,B[b.k].size))return false;R.guardRouteMetrics.fogBuildingsSkipped=(R.guardRouteMetrics.fogBuildingsSkipped||0)+1;return true;}
`;
function patch(src){
 function once(a,b){if(src.split(a).length!==2)throw Error('Fog patch anchor mismatch: '+a);src=src.replace(a,b);}
 once('function drawScene(dt, terrainScale) {',helper+'\nfunction drawScene(dt, terrainScale) {');
 once('  drawGround(terrainScale);\n  if (screen === \'raid\' && R)',"  drawGround(terrainScale);\n  var raidFog=raidFogForDraw();paintRaidFog(raidFog);\n  if (screen === 'raid' && R)");
 once("    if (!b.dead || b.k === 'wall') return;\n    var elapsed = renderTime - b.fallStarted;","    if (!b.dead || b.k === 'wall' || fogHideBuilding(raidFog,b)) return;\n    var elapsed = renderTime - b.fallStarted;");
 once('sc.buildings.forEach(function (b) { if (b.dead) return; var s = B[b.k].size;','sc.buildings.forEach(function (b) { if (b.dead || fogHideBuilding(raidFog,b)) return; var s = B[b.k].size;');
 once('    R.troops.forEach(function (t) {\n      var p = toScreen(t.x, t.y);','    R.troops.forEach(function (t) {\n      if(raidFog&&t.side===\'cat\'&&!raidFogSeen(raidFog,t.x,t.y,0)){R.guardRouteMetrics.fogEnemiesSkipped=(R.guardRouteMetrics.fogEnemiesSkipped||0)+1;return;}\n      var p = toScreen(t.x, t.y);');
 once("if (!b.dead && b.hp < b.max && b.k !== 'wall') { var c = center(b); hpBar", "if (!b.dead && b.hp < b.max && b.k !== 'wall' && (!raidFog || raidFogSeen(raidFog,b.x,b.y,B[b.k].size))) { var c = center(b); hpBar");
 // Avoid hundreds of redundant shadow bitmap blends at crowded wide zoom;
 // the original unit sprite, animation, weapon, HP bar and simulation stay.
 once('ctx.globalAlpha = alpha * (u.air ? .3 : .28); ctx.drawImage(shadowImg(), p.x - rw, p.y - rw * .5, rw * 2, rw); ctx.globalAlpha = alpha;', 'if(!(raid&&R&&!R.online&&R.bodyPerfCandidate&&crowdedRaid&&cam.s<=40)){ctx.globalAlpha = alpha * (u.air ? .3 : .28); ctx.drawImage(shadowImg(), p.x - rw, p.y - rw * .5, rw * 2, rw);ctx.globalAlpha=alpha;}else{R.guardRouteMetrics.crowdShadowsSkipped=(R.guardRouteMetrics.crowdShadowsSkipped||0)+1;}');
 return src;
}
module.exports={helper,patch};
