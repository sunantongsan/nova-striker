// ---- src/0675-smooth.js ----
// Keeps big sculpted maps and assembled towers cheap on phones. A phone's graphics cache holds roughly 100 MB of decoded
// pictures; a battle that touches more than that every frame decodes them again and again and drops to a few frames a second.
// 1. The land is scaled once into a canvas a little larger than the screen, then copied while the camera rests or pans.
var LAND_VIEW = { cv: null, key: '', x: 0, y: 0, moving: false, s: 0 };
function dropLandView() { if (LAND_VIEW.cv) { LAND_VIEW.cv.width = LAND_VIEW.cv.height = 1; LAND_VIEW.cv = null; } LAND_VIEW.key = ''; }
paintLandArt = (function (raw) { return function (c) {
  var g = LAND_VIEW, art = c === ctx && landArt(CUR.art), steady = g.s === cam.s; g.s = cam.s;
  if (!art || !art.whole.ok || !steady || gesture && gesture.pinch) return raw(c);
  var d = view.dpr, mid = toScreen(MAP / 2, MAP / 2), ox = (mid.x - LAND_WIDE / 2 * cam.s) * d, oy = (mid.y - LAND_TALL / 2 * cam.s) * d;
  var W = Math.ceil(view.w * d), Hh = Math.ceil(view.h * d), held = !!(cameraFrame || OPENING);
  var key = CUR.art + ':' + cam.s + ':' + d + ':' + W + ':' + Hh + ':' + art.parts.filter(function (p) { return p && p.ok; }).length;
  var x = Math.round(ox + g.x), y = Math.round(oy + g.y);
  // A copy made while the camera moved may lack sharp pieces: make it again once the camera rests, which also fetches them.
  if (!g.cv || g.key !== key || g.moving && !held || x > 0 || y > 0 || x + g.cv.width < W || y + g.cv.height < Hh) {
    var mx = Math.round(W * .16), my = Math.round(Hh * .2), cv = g.cv || (g.cv = document.createElement('canvas'));
    if (cv.width !== W + 2 * mx) cv.width = W + 2 * mx;
    if (cv.height !== Hh + 2 * my) cv.height = Hh + 2 * my;
    var p = cv.getContext('2d', { alpha: false }), w0 = view.w, h0 = view.h;
    p.setTransform(d, 0, 0, d, 0, 0);
    try { view.w = w0 + 2 * mx / d; view.h = h0 + 2 * my / d; raw(p); } finally { view.w = w0; view.h = h0; }
    g.key = key; g.moving = held; g.x = -mx - ox; g.y = -my - oy; x = -mx; y = -my;
  }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(g.cv, x, y); c.restore();
  return true;
}; })(paintLandArt);
fieldChanged = (function (raw) { return function () { raw(); if (!CUR.art) dropLandView(); }; })(fieldChanged);

// 2. Every tower weapon lives on its own sheet of about 3 MB, though a tower shows one small picture of it.
//    Keep those pictures, so the sheets can leave the graphics cache.
var TOWER_CUTS = new Map();
framePart = (function (raw) { return function (g, tower, id, index, x, y, k, color) {
  if (!tower || g !== ctx) return raw(g, tower, id, index, x, y, k, color);
  var m = FORGE_FRAMES[id], j = index * 6; if (!m || !m[j + 2]) return;
  var key = id + '/' + index, cv = TOWER_CUTS.get(key);
  if (!cv) {
    var tex = partImage(true, id); if (!ready(tex)) return;
    cv = document.createElement('canvas'); cv.width = m[j + 2]; cv.height = m[j + 3];
    cv.getContext('2d').drawImage(tex, m[j], m[j + 1], m[j + 2], m[j + 3], 0, 0, m[j + 2], m[j + 3]);
    if (TOWER_CUTS.size >= 220) TOWER_CUTS.delete(TOWER_CUTS.keys().next().value);
  } else TOWER_CUTS.delete(key);
  TOWER_CUTS.set(key, cv);   // most recently used last
  g.drawImage(cv, x + m[j + 4] * k, y + m[j + 5] * k, m[j + 2] * k, m[j + 3] * k);
}; })(framePart);

// 3. Below 20 frames a second the battle used to run in slow motion, because a frame never counted for more than 1/20 s.
//    Step the simulation in the same small steps until it has caught up with the clock (at most 1/4 s a frame).
var RAID_STEP_AT = 0;
advanceRaid = (function (raw) { return function (dt) {
  var t = performance.now(), gap = Math.min(.25, (t - RAID_STEP_AT) / 1000); RAID_STEP_AT = t;
  if (dt < .0499 || gap <= .05) return raw(dt);
  for (var n = Math.ceil(gap / .05), i = 0; i < n && R && !R.over; i++) raw(gap / n);
}; })(advanceRaid);

// 4. A phone that still cannot keep up gets a lighter picture by itself, until the game is opened again.
var SMOOTH = { level: 0, at: 0, sum: 0, n: 0 };
function smoothRatio() { return SMOOTH.level > 1 ? 1 : SMOOTH.level ? 1.25 : 2; }
function smoothSample() {
  var t = performance.now(), gap = t - SMOOTH.at; SMOOTH.at = t;
  if (gap > 600 || document.hidden || OPENING || SMOOTH.level > 1) { SMOOTH.sum = SMOOTH.n = 0; return; }   // loading or coming back to the game
  SMOOTH.sum += gap; if (++SMOOTH.n < 45) return;
  if (SMOOTH.sum / SMOOTH.n > 45) SMOOTH.level++;
  SMOOTH.sum = SMOOTH.n = 0;
}

