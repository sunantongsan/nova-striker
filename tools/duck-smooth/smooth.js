// ---- src/0675-smooth.js ----
// Keeps big sculpted maps and assembled towers cheap on phones. A phone's graphics cache holds roughly 100 MB of decoded
// pictures; a battle that touches more than that every frame decodes them again and again and drops to a few frames a second.
// 1. The land is scaled once into a canvas and then copied pixel for pixel. While the camera moves, the contents slide over and
//    only the narrow strip that comes into view is painted, so a drag has no heavy frames. The moving camera draws at another
//    size than the resting one, so each has its own canvas; the moving one starts as a stretched copy of the resting one.
var LAND_VIEWS = [{}, {}];   // 0 resting, 1 moving. x, y: land pixel at the canvas corner; v: the land pixels painted so far
function dropLandViews() { LAND_VIEWS.forEach(function (g) { if (g.cv) g.cv.width = g.cv.height = 1; g.cv = null; g.art = ''; }); }
function landParts(art) { var n = 0; for (var i = 0; i < LAND_COLS * LAND_ROWS; i++) if (art.parts[i] && art.parts[i].ok) n |= 1 << i; return n; }
paintLandArt = (function (raw) {
  function pen(g) { return g.cv.getContext('2d', { alpha: false }); }
  function strip(g, x0, y0, x1, y1) { // land pixels
    var d = g.d, rx = x0 - g.x, ry = y0 - g.y, rw = x1 - x0, rh = y1 - y0; if (rw <= 0 || rh <= 0) return;
    var p = pen(g), v = [view.w, view.h, cam.x, cam.y, cam.s]; p.save(); p.setTransform(1, 0, 0, 1, 0, 0);
    p.beginPath(); p.rect(rx, ry, rw, rh); p.clip(); p.setTransform(d, 0, 0, d, rx, ry);
    try {
      view.w = rw / d; view.h = rh / d; cam.s = g.s; cam.x = cam.y = 0; var m = toScreen(MAP / 2, MAP / 2);
      cam.x = LAND_WIDE / 2 * g.s - m.x - x0 / d; cam.y = LAND_TALL / 2 * g.s - m.y - y0 / d; raw(p);
    } finally { view.w = v[0]; view.h = v[1]; cam.x = v[2]; cam.y = v[3]; cam.s = v[4]; p.restore(); }
  }
  function cover(g, n) { // make sure rectangle n is painted
    var v = g.v, w = n[2] - n[0], hh = n[3] - n[1], lx = Math.round(w * .1), ly = Math.round(hh * .12);
    if (v && n[0] >= v[0] && n[1] >= v[1] && n[2] <= v[2] && n[3] <= v[3]) return;
    if (!v || n[0] >= v[2] || n[2] <= v[0] || n[1] >= v[3] || n[3] <= v[1]) {
      g.x = n[0] - Math.round((g.w - w) / 2); g.y = n[1] - Math.round((g.h - hh) / 2); g.v = n.slice(); strip(g, n[0], n[1], n[2], n[3]); return;
    }
    var t = [n[0] < v[0] ? n[0] - lx : v[0], n[1] < v[1] ? n[1] - ly : v[1], n[2] > v[2] ? n[2] + lx : v[2], n[3] > v[3] ? n[3] + ly : v[3]], x = g.x, y = g.y;
    if (n[0] < v[0] && t[0] < x) x = n[2] - g.w; else if (n[2] > v[2] && t[2] > x + g.w) x = n[0];
    if (n[1] < v[1] && t[1] < y) y = n[3] - g.h; else if (n[3] > v[3] && t[3] > y + g.h) y = n[1];
    if (x !== g.x || y !== g.y) {
      var p = pen(g); p.save(); p.setTransform(1, 0, 0, 1, 0, 0); p.globalCompositeOperation = 'copy'; p.drawImage(g.cv, g.x - x, g.y - y); p.restore(); g.x = x; g.y = y;
    }
    v = [Math.max(v[0], x), Math.max(v[1], y), Math.min(v[2], x + g.w), Math.min(v[3], y + g.h)];
    t = [Math.max(t[0], x), Math.max(t[1], y), Math.min(t[2], x + g.w), Math.min(t[3], y + g.h)];
    strip(g, t[0], v[1], v[0], v[3]); strip(g, v[2], v[1], t[2], v[3]); strip(g, t[0], t[1], t[2], v[1]); strip(g, t[0], v[3], t[2], t[3]); g.v = t;
  }
  return function (c) {
    var art = c === ctx && !SCENE_PIECE && landArt(CUR.art); if (!art || !art.whole.ok) return raw(c);
    var d = view.dpr, mid = toScreen(MAP / 2, MAP / 2), ox = (mid.x - LAND_WIDE / 2 * cam.s) * d, oy = (mid.y - LAND_TALL / 2 * cam.s) * d;
    var W = Math.ceil(view.w * d), Hh = Math.ceil(view.h * d), moving = !!cameraFrame || !!(gesture && gesture.pinch), rest = LAND_VIEWS[0], g = LAND_VIEWS[moving ? 1 : 0];
    var w = Math.round(W * 1.34), hh = Math.round(Hh * 1.4), n = [Math.floor(-ox), Math.floor(-oy)]; n.push(n[0] + W + 1, n[1] + Hh + 1);
    if (!g.cv || g.art !== CUR.art || g.s !== cam.s || g.d !== d || g.w !== w || g.h !== hh || moving && g.stale) {
      if (!g.cv) g.cv = document.createElement('canvas');
      if (g.cv.width !== w) g.cv.width = w; if (g.cv.height !== hh) g.cv.height = hh;
      g.art = CUR.art; g.s = cam.s; g.d = d; g.w = w; g.h = hh; g.v = null; g.stale = false; g.have = landParts(art);
      var k = moving && rest.v && rest.art === g.art && rest.d === d ? g.s / rest.s : 0;
      if (k > .5 && k < 2) {
        g.x = n[0] - Math.round((w - W) / 2); g.y = n[1] - Math.round((hh - Hh) / 2);
        var r = rest.v, a = [Math.max(g.x, Math.ceil(r[0] * k) + 1), Math.max(g.y, Math.ceil(r[1] * k) + 1), Math.min(g.x + w, Math.floor(r[2] * k) - 1), Math.min(g.y + hh, Math.floor(r[3] * k) - 1)];
        if (a[2] - a[0] > 32 && a[3] - a[1] > 32) {
          var q = pen(g); q.setTransform(1, 0, 0, 1, 0, 0); q.imageSmoothingQuality = 'low';
          q.drawImage(rest.cv, r[0] - rest.x, r[1] - rest.y, r[2] - r[0], r[3] - r[1], r[0] * k - g.x, r[1] * k - g.y, (r[2] - r[0]) * k, (r[3] - r[1]) * k); g.v = a;
        }
      }
    }
    cover(g, n);
    if (!moving) {   // sharp pieces: fetch one at a time while the camera rests, and paint each into its own place when it is ready
      LAND_VIEWS[1].stale = true;
      var have = landParts(art), pw = LAND_WIDE * g.s * d / LAND_COLS, ph = LAND_TALL * g.s * d / LAND_ROWS;
      for (var i = 0; i < LAND_COLS * LAND_ROWS; i++) {
        var x0 = i % LAND_COLS * pw, y0 = Math.floor(i / LAND_COLS) * ph, v = g.v, b = [Math.max(v[0], Math.floor(x0) - 1), Math.max(v[1], Math.floor(y0) - 1), Math.min(v[2], Math.ceil(x0 + pw) + 2), Math.min(v[3], Math.ceil(y0 + ph) + 2)], inside = b[2] > b[0] && b[3] > b[1];
        if (have >> i & 1 && !(g.have >> i & 1)) { if (inside) strip(g, b[0], b[1], b[2], b[3]); g.have |= 1 << i; }
        else if (inside && !art.parts[i] && g.s * d > 16 && !art.sharpLoading && !OPENING) { art.sharpLoading = true; art.parts[i] = art.load('land_' + CUR.art + '_' + (i + 1) + '.webp'); }
      }
    }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(g.cv, n[0] - g.x, n[1] - g.y, W, Hh, 0, 0, W, Hh); c.restore(); return true;
  };
})(paintLandArt);
fieldChanged = (function (raw) { return function () { raw(); if (!CUR.art) dropLandViews(); }; })(fieldChanged);

// 1b. Dragging over the base shows a picture a third larger than the screen. When its edge came near, the whole base used to be
//     painted again in one frame, about twice a second. Now the next picture is painted in six pieces, one a frame, while the
//     finger still moves, and takes over when it is complete. The first one is made ready while the camera rests.
var SCENE_NEXT = null, SCENE_PIECE = false, SCENE_COLS = 3, SCENE_ROWS = 2, SCENE_CV = null, PIECE_CV = null, restCam = '', restSince = 0;
function sceneBusy() { return screen !== 'home' || OPENING || placing || moving || selected || guardPick || NEST_TOUR || SCOUT_EL || sheetOpen() || gesture && gesture.pinch || document.hidden; }
function scenePlan(ax, ay) { // ax, ay: where the camera is heading, -1 to 1
  var q = HOME_PAN_PADDING, dx = -ax * (q - 1) / 2 * view.w * .8, dy = -ay * (q - 1) / 2 * view.h * .8;
  SCENE_NEXT = { n: 0, layout: layoutRevision, dpr: view.dpr, field: FIELD_INDEX,
    image: { panX: cam.x, panY: cam.y, x: (cam.x - dx) / q, y: (cam.y - dy) / q, scale: cam.s / q, nativeScale: cam.s, wallPlan: null, time: last, w: view.w, h: view.h, raid: null, pendingDt: 0 } };
}
function sceneFits(N, t) {
  var m = N && N.image; if (!m || N.layout !== layoutRevision || N.dpr !== view.dpr || N.field !== FIELD_INDEX || m.w !== view.w || m.h !== view.h || m.nativeScale !== cam.s || t - m.time > 20000) return false;
  var q = cam.s / m.scale; return Math.abs(cam.x - q * m.x) <= (q - 1) * view.w / 2 && Math.abs(cam.y - q * m.y) <= (q - 1) * view.h / 2;
}
function scenePiece() {
  var N = SCENE_NEXT, m = N.image, d = view.dpr, cw = canvas.width, ch = canvas.height, i = N.n % SCENE_COLS, j = Math.floor(N.n / SCENE_COLS);
  if (!SCENE_CV) { SCENE_CV = document.createElement('canvas'); PIECE_CV = document.createElement('canvas'); }
  if (SCENE_CV.width !== cw) SCENE_CV.width = cw; if (SCENE_CV.height !== ch) SCENE_CV.height = ch;
  var pw = Math.ceil(cw / SCENE_COLS), ph = Math.ceil(ch / SCENE_ROWS); if (PIECE_CV.width !== pw) PIECE_CV.width = pw; if (PIECE_CV.height !== ph) PIECE_CV.height = ph;
  var keep = [ctx, view.w, view.h, cam.x, cam.y, cam.s, cameraFrame], w = pw / d, hh = ph / d;
  SCENE_PIECE = true;
  try {
    ctx = PIECE_CV.getContext('2d'); view.w = w; view.h = hh; cam.s = m.scale; cam.x = m.w / 2 + m.x - i * w - w / 2; cam.y = m.h / 2 + m.y - j * hh - hh / 2; cameraFrame = m;
    drawScene(0, m.nativeScale);
  } finally { ctx = keep[0]; view.w = keep[1]; view.h = keep[2]; cam.x = keep[3]; cam.y = keep[4]; cam.s = keep[5]; cameraFrame = keep[6]; SCENE_PIECE = false; }
  var p = SCENE_CV.getContext('2d'); p.setTransform(1, 0, 0, 1, 0, 0); p.globalCompositeOperation = 'copy'; p.save(); p.beginPath(); p.rect(i * pw, j * ph, pw, ph); p.clip(); p.drawImage(PIECE_CV, i * pw, j * ph); p.restore();
  N.n++;
}
function sceneDone(N) { return N && N.n >= SCENE_COLS * SCENE_ROWS; }
function sceneSwap() {
  var N = SCENE_NEXT; SCENE_NEXT = null; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'copy'; ctx.drawImage(SCENE_CV, 0, 0); ctx.restore(); cameraFrame = N.image;
}
drawMovingCamera = (function (raw) { return function (t, dt, raid) {
  if (raid || sceneBusy() || !(gesture || t < panRest) || t < wheelZoomUntil) { SCENE_NEXT = null; return raw(t, dt, raid); }
  if (SCENE_NEXT && !sceneFits(SCENE_NEXT, t)) SCENE_NEXT = null;
  if (sceneDone(SCENE_NEXT)) {
    var m = cameraFrame, near = !m || m.raid; if (!near) { var r = cam.s / m.scale; near = Math.abs(cam.x - r * m.x) > (r - 1) * view.w * .28 || Math.abs(cam.y - r * m.y) > (r - 1) * view.h * .28; }
    if (near) { sceneSwap(); return raw(t, dt, raid); }
  }
  var before = cameraFrame; raw(t, dt, raid);
  if (!cameraFrame || cameraFrame !== before) { SCENE_NEXT = null; return; }   // that frame painted everything: enough for now
  if (!SCENE_NEXT) {
    var q = cam.s / cameraFrame.scale, ax = (cam.x - q * cameraFrame.x) / ((q - 1) * view.w / 2), ay = (cam.y - q * cameraFrame.y) / ((q - 1) * view.h / 2), vx = cam.x - (drawMovingCamera.x || cam.x), vy = cam.y - (drawMovingCamera.y || cam.y), v = Math.hypot(vx, vy);
    if (v > .5 && (ax * vx > 0 && Math.abs(ax) > .05 || ay * vy > 0 && Math.abs(ay) > .05)) scenePlan(vx / v, vy / v);
  }
  drawMovingCamera.x = cam.x; drawMovingCamera.y = cam.y;
  if (SCENE_NEXT && !sceneDone(SCENE_NEXT)) scenePiece();
}; })(drawMovingCamera);
function sceneRest(t) { // called every frame: with nothing going on, prepare the first picture of the next drag
  if (cameraFrame || sceneBusy() || gesture) return;
  var key = [cam.x, cam.y, cam.s, layoutRevision, view.dpr, FIELD_INDEX].join();
  if (key !== restCam) { restCam = key; restSince = t; SCENE_NEXT = null; return; }
  if (t - restSince < 350 || SCENE_NEXT && (sceneDone(SCENE_NEXT) || !sceneFits(SCENE_NEXT, t))) return;
  if (!SCENE_NEXT) scenePlan(0, 0); scenePiece();
}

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
  sceneRest(last);
  var t = performance.now(), gap = t - SMOOTH.at; SMOOTH.at = t;
  if (gap > 600 || document.hidden || OPENING || SMOOTH.level > 1) { SMOOTH.sum = SMOOTH.n = 0; return; }   // loading or coming back to the game
  SMOOTH.sum += gap; if (++SMOOTH.n < 45) return;
  if (SMOOTH.sum / SMOOTH.n > 45) SMOOTH.level++;
  SMOOTH.sum = SMOOTH.n = 0;
}

