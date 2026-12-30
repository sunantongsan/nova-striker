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
  if (!breadArtillery(b) || b.dead || !raid || raid.drill || raid.replay) return 1;
  var age = b.fire ? at - b.fire : Infinity;
  if (age >= 0 && age < 820) return age < 360 ? 1 : Math.max(0, (820-age)/460);
  return b.press > 0 ? Math.min(1, b.press/.30) : 0;
}
function breadHidden(b) {
  return screen === 'raid' && R && breadExposure(b,R,R.now || battleClock()) === 0;
}
function drawBuilding(b, scene) {
  if (breadArtillery(b) && !b.dead && (scene !== D && screen !== 'raid' || scene === R && breadHidden(b))) return;`);
  replace("if (st.toaster) {\n    var elapsed", "if (st.toaster) {\n    k *= 1.4;\n    var elapsed");
  replace("ctx.drawImage(im, (pose % 3) * cs, Math.floor(pose / 3) * cs, cs, cs, -st.ax * k, -st.ay * k, cs * k, cs * k);", `// Crop the rising sheet at the ground line; no clip(), extra canvas or per-frame readback.
    var exposed = screen === 'raid' && R ? breadExposure(b,R,R.now || battleClock()) : 1;
    var offset = cs * (1-exposed), height = cs-offset;
    if (height > 0) ctx.drawImage(im, (pose % 3) * cs, Math.floor(pose / 3) * cs, cs, height, -st.ax * k, (-st.ay+offset) * k, cs * k, height * k);`);
  replace("toast: ['#ffcb74', 11]", "toast: ['#ffcb74', 19.8]");
  replace("sc.buildings.forEach(function (b) { if (b.dead) return; var s = B[b.k].size;", "sc.buildings.forEach(function (b) { if (b.dead || breadHidden(b)) return; var s = B[b.k].size;");
  replace("if (!b.dead && b.hp < b.max && b.k !== 'wall') { var c = center(b); hpBar", "if (!b.dead && !breadHidden(b) && b.hp < b.max && b.k !== 'wall') { var c = center(b); hpBar");
  replace("R.commandMark && !R.commandMark.dead && renderTime", "R.commandMark && !R.commandMark.dead && !breadHidden(R.commandMark) && renderTime");
  replace("if (b.kit || b.dead || b.hp < b.max * .5 || b.press", "if (breadArtillery(b) || b.kit || b.dead || b.hp < b.max * .5 || b.press");
  replace("buildings.forEach(function (b) { drawBuilding(b,scene); });", "buildings.forEach(function (b) { if (!breadArtillery(b)) drawBuilding(b,scene); });");
  replace("var list = squad(), hit = null, score = 1; R.buildings.forEach(function (b) { if (b.dead) return;", "var list = squad(), hit = null, score = 1; R.buildings.forEach(function (b) { if (b.dead || breadHidden(b)) return;");
  replace("raw(b, c, dead, atHome);\n  var on = dead ? null : charmOf(b);", "raw(b, c, dead, atHome);\n  if (breadHidden(b) || breadArtillery(b) && screen === 'raid' && R && breadExposure(b,R,R.now || battleClock()) < .95) return;\n  var on = dead ? null : charmOf(b);");
  return source;
};
