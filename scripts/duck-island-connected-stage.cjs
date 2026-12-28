'use strict';
// Local development only: copies a full base client including its available art,
// then appends the connected module. Never creates a patch manifest.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'../features/duck-base');
const variant=process.argv[2],url=process.argv[3];
if(!['legacy','native71'].includes(variant)||!/^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/duck-war\/v1$/.test(url||''))
 throw Error('Usage: node scripts/duck-island-connected-stage.cjs legacy|native71 http://127.0.0.1:PORT/duck-war/v1');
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
fs.writeFileSync(file,workshop.inject(replaced)+'\n;'+fs.readFileSync(path.join(root,'clan-island/workshop-icons.js'),'utf8')+'\n;window.DUCK_ISLAND_CONNECTED_STAGE=true;\n'+fs.readFileSync(path.join(root,'clan-island/connected.js'),'utf8'));
// Load compatibility only in the staged bundle. Do not change the source or live manifest.
const compat='webview-compat.js';
fs.copyFileSync(path.join(root,'clan-island',compat),path.join(output,compat));
const html=path.join(output,'index.html');
const original=fs.readFileSync(html,'utf8');
if(!original.includes('<head>'))throw Error('Missing staging page head');
fs.writeFileSync(html,require('./duck-webview-css.cjs').withFallbacks(original).replace('<head>','<head><script src="'+compat+'"></script>'));
console.log(output);
