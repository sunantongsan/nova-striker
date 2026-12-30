'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const out=cp.execFileSync(process.execPath,['scripts/duck-island-connected-stage.cjs','native71','http://127.0.0.1:8766/duck-war/v1'],{encoding:'utf8'}).trim();
const release=path.resolve('native-release');
const fusion=path.resolve('labs/fusion-mounts');
fs.copyFileSync(path.join(fusion,'art/fusion_chassis.webp'),path.join(out,'assets/fusion_chassis.webp'));
fs.appendFileSync(path.join(out,'game.js'),'\n;'+fs.readFileSync(path.join(fusion,'fusion-client.js'),'utf8'));
fs.appendFileSync(path.join(out,'game.js'),'\n;'+fs.readFileSync(path.resolve('labs/builder-hire-only/client.js'),'utf8'));
// Tactical stage patches are deliberately absent from all release manifests.
const game=path.join(out,'game.js'),tactics=path.resolve('labs/tactics');
let src=fs.readFileSync(game,'utf8');
function once(a,b){if(src.split(a).length!==2)throw Error('Tactical patch anchor mismatch: '+a);src=src.replace(a,b);}
// New tower policy in isolated QA only.
once('function kitCap(lv){return lv>0?Math.min(9,lv+1):0;}', 'function kitCap(lv){return lv>0?Math.min(3,lv+1):0;}');
// Define the optional building before boot reads an existing isolated save.
once("window.addEventListener('error', function (e) { window.duckError = String(e.message || e); });\nboot();",
 "B.bunker={key:'bunker',name:kitText('บังเกอร์เป็ด','Duck bunker'),size:2,art:'alliance',hp:1100,res:'honey',cost:8000,time:120,kind:'bunker',unlock:3,max:[0,0,1,1,2,2,3,3,4,4,4,5,5,5,6]};\nwindow.addEventListener('error', function (e) { window.duckError = String(e.message || e); });\nboot();");
once('card.dataset.group = d.wall || d.turret ? 2', "card.dataset.group = d.wall || d.turret || k==='bunker' ? 2");
once('score = 1; R.buildings.forEach(function (b) { if (b.dead) return;', "score = 1; R.buildings.forEach(function (b) { if (b.dead || R.tacticsVersion===1 && b.tacMortar && b.tacMortar.phase==='hidden') return;");
once("if(t.dead||t.side!=='duck'||t.under||t.invis>(R.now||battleClock()))return false;", "if(t.dead||t.side!=='duck'||t.under||t.invis>(R.now||battleClock())||t.tacSmoke&&(t.x-c.x)**2+(t.y-c.y)**2>6.25)return false;");
// Candidate only: bound expensive guard routes per tick, retry after budget and retarget moving foes on offline battle clock.
once("  if (t.routeTile === -1 || t.routeRevision !== R.groundRevision || (tile !== t.routeTile && R.tick >= (t.nextRouteTick || 0))) {\n    t.path = searchPath(Math.floor(t.x), Math.floor(t.y), foe, reach, true);\n    t.routeTile = tile; t.routeRevision = R.groundRevision; t.nextRouteTick = (R.tick || 0) + 10;","  var guardCandidate = R.bodyPerfCandidate && !R.online;\n  if (t.routeTile === -1 || t.routeRevision !== R.groundRevision || (tile !== t.routeTile && (guardCandidate ? (R.aidClock || 0) >= (t.nextGuardRouteAt || 0) : R.tick >= (t.nextRouteTick || 0)))) {\n    if (guardCandidate && R.guardPathBudget <= 0) { R.guardRouteMetrics.deferred++; return; }\n    if (guardCandidate) { R.guardPathBudget--; R.guardRouteMetrics.searched++; }\n    t.path = searchPath(Math.floor(t.x), Math.floor(t.y), foe, reach, true);\n    t.routeTile = tile; t.routeRevision = R.groundRevision; t.nextRouteTick = (R.tick || 0) + 10;\n    if (guardCandidate) t.nextGuardRouteAt = (R.aidClock || 0) + .5;");
src=require('./guard-path-opt.cjs').patch(src);
src=require('./target-scan-opt.cjs').patch(src);
src=require('./raid-fog-opt.cjs').patch(src);
src=require('./ai-route-opt.cjs').patch(src);
fs.writeFileSync(game,src+'\n;'+fs.readFileSync(path.join(tactics,'rules.js'),'utf8')+'\n;'+fs.readFileSync(path.join(tactics,'client.js'),'utf8'));
for(const dir of ['vendor/duck-war/web/assets','features/duck-base/assets']){
 const p=path.join(release,dir);
 if(!fs.existsSync(p))throw Error('Missing native art '+p);
 fs.cpSync(p,path.join(out,'assets'),{recursive:true,force:false});
}
for(const f of ['kit_arms.webp','kit_hall.webp','kit_soldier.webp','kit_mount.webp','kit_parts.webp','forge_b1.webp','kit_inventions_icons.webp','kit_household_icons.webp','kit_classic_icons.webp']){
 if(!fs.existsSync(path.join(out,'assets',f)))throw Error('Missing '+f);
}
// Native bridge is absent by design: fresh isolated guest storage. No production API.
const html=path.join(out,'index.html');
fs.writeFileSync(html,fs.readFileSync(html,'utf8').replace('__DUCK_BASE_VERSION__','201').replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="default-src \'self\' data: blob:; script-src \'self\' \'unsafe-inline\' \'unsafe-eval\' blob:; style-src \'self\' \'unsafe-inline\'; connect-src http://127.0.0.1:8766; img-src \'self\' data: blob:; media-src \'self\' data: blob:; font-src \'self\' data:; frame-src \'none\'">'));
console.log(out);

