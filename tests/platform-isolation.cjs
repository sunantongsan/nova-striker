const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build:android}=require('../scripts/patch.cjs');
const {build:telegram}=require('../scripts/telegram.cjs');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'nova-platforms-'));
try {
 const source=path.join(temp,'source'),output=path.join(temp,'output');
 fs.mkdirSync(path.join(source,'assets'),{recursive:true});fs.mkdirSync(path.join(source,'web'));
 for(const p of ['index.html','game.js','patch-config.json','web/index.html','web/telegram.js'])fs.copyFileSync(path.join(__dirname,'..',p),path.join(source,p));
 fs.cpSync(path.join(__dirname,'../features/duck-base'),path.join(source,'features/duck-base'),{recursive:true});
 const vm=require('node:vm'),game=fs.readFileSync(path.join(source,'game.js'),'utf8');
 const cloud=game.slice(game.indexOf('var accountId282='),game.indexOf('Game.emailForm=function'));
 let menu='';const ctx={Game:{},root:{NovaCloud:{provider:'telegram',available:()=>true}},tr:s=>s,mt251:s=>s,escapeHTML:s=>s,open:s=>menu=s};
 vm.runInNewContext(cloud,ctx);ctx.Game.cloud();
 assert(menu.includes('Telegram'));assert(!menu.includes('Google'));assert(!menu.includes('emailForm'));
 ctx.root.NovaCloud={available:()=>true};ctx.Game.cloud();assert(menu.includes('Google'));assert(menu.includes('emailForm'));
 const m=android(source,output),before=JSON.stringify(m);
 const duckConfig=JSON.parse(fs.readFileSync(path.join(source,'patch-config.json'))).duckBase;
 const duckManifest=path.join(output,'patches/duck/native-'+duckConfig.nativeVersion+'/manifest.json');
 const base=JSON.parse(fs.readFileSync(duckManifest));
 assert.equal(base.channel,'duck');
 assert.equal(base.contentVersion,duckConfig.contentVersion);
 const baseEntry=base.files.find(f=>f.path==='index.html');
 const baseHtml=fs.readFileSync(path.join(output,'objects',baseEntry.sha256),'utf8');
 assert(baseHtml.includes('data-content-version="'+base.contentVersion+'"'),'the base must identify the installed patch');
 assert(!baseHtml.includes('__DUCK_BASE_VERSION__'));
 assert(base.files.some(f=>f.path==='bridge.js'));
 if(duckConfig.native71){
  const separate=JSON.parse(fs.readFileSync(path.join(output,'patches/duck/native-71/manifest.json')));
  assert.equal(separate.nativeVersion,71);assert.equal(separate.contentVersion,duckConfig.native71.contentVersion);
  const art=fs.readdirSync(path.join(source,'features/duck-base/native71/assets')).filter(f=>f.endsWith('.webp')).sort().map(f=>'assets/'+f);
  // The starter weapons are in both versions on purpose; every other picture here belongs to native 71 alone.
  const shared=['assets/kit_starter.webp','assets/maker_90.webp'],own=art.filter(f=>!shared.includes(f));
  assert.equal(own.length,19);
  for(const f of shared)assert.equal(separate.files.find(x=>x.path===f).sha256,base.files.find(x=>x.path===f).sha256);
  assert.deepEqual(separate.files.map(f=>f.path),['index.html','game.js','bridge.js','services.js','transition.js',...art]);
  assert(!base.files.some(f=>own.includes(f.path)),'new assembly body images must not enter native53-70 patches');
  for(const f of separate.files.filter(f=>art.includes(f.path)))assert.equal(fs.statSync(path.join(output,'objects',f.sha256)).size,f.size);
  assert.notEqual(separate.files.find(f=>f.path==='game.js').sha256,base.files.find(f=>f.path==='game.js').sha256);
  assert(fs.readFileSync(path.join(output,'objects',separate.files.find(f=>f.path==='index.html').sha256),'utf8').includes('data-content-version="'+separate.contentVersion+'"'));
 }
 const entry=m.files.find(f=>f.path==='index.html');
 const nativeHTML=fs.readFileSync(path.join(output,'objects',entry.sha256),'utf8');
 assert(!nativeHTML.includes('telegram-web-app.js'));if(JSON.parse(fs.readFileSync(path.join(source,'patch-config.json'))).titan342){
  const packed=nativeHTML.match(/var raw=atob\(("[^"]+")\)/);
  assert(packed,'compressed model payload must be present');
  const decoded=require('node:zlib').gunzipSync(Buffer.from(JSON.parse(packed[1]),'base64')).toString('utf8');
  assert(decoded.includes('window.NovaHQModel352='),'compressed native payload must include the HQ model');
 }
 assert(!m.files.some(f=>f.path.startsWith('web/')||f.path==='telegram.js'));
 const play=telegram(source,output),webHTML=fs.readFileSync(path.join(play,'index.html'),'utf8');
 assert(webHTML.includes('telegram-web-app.js'));assert(webHTML.includes('src="telegram.js"'));
 const config=JSON.parse(fs.readFileSync(path.join(source,'patch-config.json'),'utf8'));
 const expectedWeb=fs.readFileSync(path.join(source,'web/index.html'),'utf8').replace(/var info=\{contentVersion:\d+,label:"[^"]*"\};/,'var info={contentVersion:'+JSON.stringify(config.contentVersion)+',label:'+JSON.stringify(config.label)+'};');
 assert.equal(webHTML,config.titan342?require('../features/titan342/build.cjs').documentPayload(expectedWeb):expectedWeb,'Telegram entry must preserve its own markup and use the current content version');
 assert.equal(JSON.stringify(m),before);
 fs.appendFileSync(path.join(source,'web/index.html'),'<!-- Telegram-only edit -->');
 assert.deepEqual(android(source,output),m,'Telegram entry edits must not change Android patch');
 fs.appendFileSync(path.join(source,'features/duck-base/game.js'),'/* Duck-only change */');
 assert.deepEqual(android(source,output),m,'Duck base edits must not change service menus');
 assert.notEqual(JSON.parse(fs.readFileSync(duckManifest)).id,base.id);
 telegram(source,output);
 assert(fs.readFileSync(path.join(output,'play/index.html'),'utf8').includes('Telegram-only edit'));
 assert(!fs.existsSync(path.join(output,'play/backend')));
 console.log('PASS independent Android/Telegram entry pages, shared engine, isolated output');
} finally {fs.rmSync(temp,{recursive:true,force:true});}


