'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const out=cp.execFileSync(process.execPath,['scripts/duck-island-connected-stage.cjs','native71','http://127.0.0.1:8766/duck-war/v1'],{encoding:'utf8'}).trim();
const release=path.resolve('native-release');
const fusion=path.resolve('labs/fusion-mounts');
fs.copyFileSync(path.join(fusion,'art/fusion_chassis.webp'),path.join(out,'assets/fusion_chassis.webp'));
fs.appendFileSync(path.join(out,'game.js'),'\n;'+fs.readFileSync(path.join(fusion,'fusion-client.js'),'utf8'));
fs.appendFileSync(path.join(out,'game.js'),'\n;'+fs.readFileSync(path.resolve('labs/builder-hire-only/client.js'),'utf8'));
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
