'use strict';
// Isolated QA-only patch. A* has an admissible, consistent lower bound:
// Euclidean distance to the goal disk, scaled below the cheapest diagonal
// cost per unit (1.414 / sqrt(2)). The old grid, costs and corner rules stay.
function patch(src){
 function once(a,b){if(src.split(a).length!==2)throw Error('Optimization anchor mismatch: '+a);src=src.replace(a,b);}
 once('  var g = grid(), N = MAP * MAP;\n  if (!PATHBUF', '  var g = grid(), N = MAP * MAP;\n  var fast=!!(R.bodyPerfFastPath&&!R.online&&toUnit&&!jumping), expanded=0;\n  function heuristic(x,y){return fast?Math.max(0,Math.hypot(x+.5-target.x,y+.5-target.y)-range-.45)*.999:0;}\n  if (!PATHBUF');
 once('var start = sy * MAP + sx; cost[start] = 0; push(start, 0);','var start = sy * MAP + sx; cost[start] = 0; push(start, heuristic(sx,sy));');
 once('var c = pop(); if (done[c]) continue; done[c] = 1;\n    var cx = c % MAP, cy = (c / MAP) | 0;','var c = pop(); if (done[c]) continue; done[c] = 1; if(fast)expanded++;\n    var cx = c % MAP, cy = (c / MAP) | 0;');
 once('cost[n] = cost[c] + step; prev[n] = c; push(n, cost[n]);','cost[n] = cost[c] + step; prev[n] = c; push(n, cost[n]+heuristic(nx,ny));');
 once('  if (goal < 0) return null;\n  var path = []; for (var p = goal;', '  if(fast&&R.guardRouteMetrics){R.guardRouteMetrics.astarCalls=(R.guardRouteMetrics.astarCalls||0)+1;R.guardRouteMetrics.expanded=(R.guardRouteMetrics.expanded||0)+expanded;}\n  if (goal < 0) return null;\n  var path = []; for (var p = goal;');
 // Old dead structures bypassed the viewport check for live buildings and
 // were redrawn on every frame. Keep the fall effect and use the same generous
 // margin as turret attachments. Only cull settled, off-screen rubble.
 once('    var elapsed = renderTime - b.fallStarted;\n    if (b.k === \'hq\'', '    var elapsed = renderTime - b.fallStarted;\n    if(screen===\'raid\'&&R&&R.bodyPerfFastPath&&!R.online&&elapsed>=1320){var rp=toScreen(b.x+B[b.k].size/2,b.y+B[b.k].size/2),rm=12*cam.s;if(rp.x<-rm||rp.y<-rm||rp.x>view.w+rm||rp.y>view.h+rm){R.guardRouteMetrics.rubbleCulled=(R.guardRouteMetrics.rubbleCulled||0)+1;return;}}\n    if (b.k === \'hq\'');
 return src;
}
module.exports={patch};
