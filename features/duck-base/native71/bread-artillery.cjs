// Native 71 bread artillery visuals, deliberately independent of authoritative combat replay.
// Existing save key, cooldown, pathfinding, target rules and damage remain untouched.
'use strict';
module.exports = function breadArtillery(source) {
  function replace(old, next) {
    const count=source.split(old).length-1;
    if(count!==1) throw Error('Bread artillery anchor drift: '+old.slice(0,80)+' ('+count+')');
    source=source.replace(old,next);
  }
  replace("function drawBuilding(b, scene) {", `// Bread artillery is an appearance-only state derived from existing simulated shot times.
function breadArtillery(b) { return b.k === 'mortar' && !b.kit; }
function breadExposure(b, raid, at) {
  if (!breadArtillery(b) || b.dead) return 1;
  if (!raid || raid.over) return 0;
  var age = b.fire ? at - b.fire : Infinity;
  if (age >= 0 && age < 1000) return age <= 260 ? 1 : age < 760 ? (760-age)/500 : 0;
  // A decoy shot can retain press while cooling. Never leave a gun up between shots.
  return b.press > .10 && (!Number.isFinite(b.cool) || b.cool <= .38) ? Math.min(1,(b.press-.10)/.28) : 0;
}
function breadLid(b, raid, at) {
  if (!breadArtillery(b) || b.dead || !raid || raid.over) return 0;
  var age = b.fire ? at-b.fire : Infinity;
  if (age >= 0 && age < 1000) return age <= 760 ? 1 : Math.max(0,(1000-age)/240);
  return b.press > 0 && (!Number.isFinite(b.cool) || b.cool <= .38) ? Math.min(1,b.press/.10) : 0;
}
function breadOwnerView(raid) { return !raid || !!(raid.drill || raid.replay); }
function breadHatchVisible(b, raid, at) {
  return breadArtillery(b) && !b.dead && (breadOwnerView(raid) || breadLid(b,raid,at)>0 || breadExposure(b,raid,at)>0);
}
function breadHidden(b) {
  return screen === 'raid' && R && breadArtillery(b) && !b.dead && !breadOwnerView(R) && breadExposure(b,R,R.now || battleClock()) === 0;
}
function breadConcealed(b) {
  return screen === 'raid' && R && breadArtillery(b) && !b.dead && !breadHatchVisible(b,R,R.now || battleClock());
}
// Bounded immutable hatch frames: the GPU atlas uploads only 13 distinct textures.
// All paths and gradients are painted offscreen once, not during a battle.
var breadHatches = [];
function breadHatchFrame(open) {
  var frame=Math.max(0,Math.min(12,Math.round(open*12)));
  if(breadHatches[frame])return breadHatches[frame];
  var cv=document.createElement('canvas');cv.width=240;cv.height=120;
  var g=cv.getContext('2d'),half=frame/12,dx=48*half;
  function poly(points,fill,stroke,width){
    g.beginPath();g.moveTo(points[0][0],points[0][1]);for(var i=1;i<points.length;i++)g.lineTo(points[i][0],points[i][1]);g.closePath();
    g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=width||2;g.stroke();}
  }
  // Low, chamfered steel collar and dark underground shaft.
  poly([[20,55],[120,12],[220,55],[220,64],[120,109],[20,64]],'#263642','#16242e',3);
  poly([[20,55],[120,12],[220,55],[120,99]],'#70838a','#d0b88b',3);
  poly([[34,55],[120,20],[206,55],[120,91]],'#17232b','#3e5159',3);
  poly([[45,55],[120,25],[195,55],[120,85]],'#08131a');
  // Two sliding armoured leaves; clipped to the collar so they never float over nearby tiles.
  g.save();g.beginPath();g.moveTo(20,55);g.lineTo(120,12);g.lineTo(220,55);g.lineTo(120,99);g.closePath();g.clip();
  for(var side of [-1,1]){
    g.save();g.translate(side*dx,0);
    if(side===1){g.translate(240,0);g.scale(-1,1);}
    poly([[28,55],[120,16],[120,94]],'#6b808a','#d2bb85',3);
    var shade=g.createLinearGradient(28,28,120,86);shade.addColorStop(0,'#b6c7c8');shade.addColorStop(.5,'#637e88');shade.addColorStop(1,'#3e525c');
    poly([[38,55],[113,24],[113,85]],shade,'#354650',2);
    poly([[96,34],[108,29],[108,81],[96,76]],'#dfac43','#67502a',1.5);
    for(var y of [45,65]){g.fillStyle='#d8e2df';g.beginPath();g.arc(78,y,2.6,0,Math.PI*2);g.fill();}
    g.restore();
  }
  g.restore();
  if(frame===0){g.strokeStyle='#172b34';g.lineWidth=3;g.beginPath();g.moveTo(120,18);g.lineTo(120,92);g.stroke();}
  return breadHatches[frame]=cv;
}
function drawBreadHatch(p,open) {
  var w=cam.s*4.0,h=w*.5;
  ctx.drawImage(breadHatchFrame(open),p.x-w/2,p.y-h/2+cam.s*.16,w,h);
}
function drawBuilding(b, scene) {
  if (breadArtillery(b) && !b.dead && scene === R && breadConcealed(b)) return;`);
  replace("if (st.toaster) {\n    var elapsed", "if (st.toaster) {\n    k *= 1.4;\n    var breadRaid=screen === 'raid' && R ? R : null,breadAt=breadRaid?(breadRaid.now||battleClock()):now();\n    if(!dead&&breadHatchVisible(b,breadRaid,breadAt))drawBreadHatch(p,breadLid(b,breadRaid,breadAt));\n    var elapsed");
  replace("ctx.drawImage(im, (pose % 3) * cs, Math.floor(pose / 3) * cs, cs, cs, -st.ax * k, -st.ay * k, cs * k, cs * k);", `// Crop the rising sheet at the ground line; no clip(), extra canvas or per-frame readback.
    var raid = screen === 'raid' && R ? R : null, clock=raid?(raid.now||battleClock()):now();
    var exposed=dead?1:breadExposure(b,raid,clock);
    var offset = Math.round(cs * (1-Math.round(exposed*12)/12)), height = cs-offset;
    if (height > 0) ctx.drawImage(im, (pose % 3) * cs, Math.floor(pose / 3) * cs, cs, height, -st.ax * k, (-st.ay+offset) * k, cs * k, height * k);`);
  replace("var pose = dead ? 5 : b.press > .20 ? 2 : b.press > 0 ? 1 : elapsed < 130 ? 3 : elapsed < 300 ? 4 : 0;", "var pose = dead ? 5 : elapsed >= 0 && elapsed < 130 ? 3 : elapsed >= 0 && elapsed < 300 ? 4 : b.press > .20 ? 2 : b.press > 0 ? 1 : 0;");
  replace("toast: ['#ffcb74', 11]", "toast: ['#ffcb74', 19.8]");
  replace("sc.buildings.forEach(function (b) { if (b.dead) return; var s = B[b.k].size;", "sc.buildings.forEach(function (b) { if (b.dead || breadConcealed(b)) return; var s = B[b.k].size;");
  replace("if (!b.dead && b.hp < b.max && b.k !== 'wall') { var c = center(b); hpBar", "if (!b.dead && !breadHidden(b) && b.hp < b.max && b.k !== 'wall') { var c = center(b); hpBar");
  replace("R.commandMark && !R.commandMark.dead && renderTime", "R.commandMark && !R.commandMark.dead && !breadHidden(R.commandMark) && renderTime");
  replace("if (b.kit || b.dead || b.hp < b.max * .5 || b.press", "if (breadArtillery(b) || b.kit || b.dead || b.hp < b.max * .5 || b.press");
  replace("buildings.forEach(function (b) { drawBuilding(b,scene); });", "buildings.forEach(function (b) { if (!breadArtillery(b)) drawBuilding(b,scene); });");
  replace("var list = squad(), hit = null, score = 1; R.buildings.forEach(function (b) { if (b.dead) return;", "var list = squad(), hit = null, score = 1; R.buildings.forEach(function (b) { if (b.dead || breadHidden(b)) return;");
  replace("raw(b, c, dead, atHome);\n  var on = dead ? null : charmOf(b);", "raw(b, c, dead, atHome);\n  if (breadHidden(b) || breadArtillery(b) && !b.dead && breadExposure(b,screen === 'raid' ? R : null,screen === 'raid' && R ? R.now || battleClock() : now()) < .95) return;\n  var on = dead ? null : charmOf(b);");
  return source;
};
