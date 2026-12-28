'use strict';
// Component integration: shipped game's sheet/HTML/CSS + real local HTTP API.
// Not a full Android or full-engine rendering test.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{once}=require('node:events'),{createHash}=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),serverRoot=process.env.DUCK_ISLAND_SERVER;
if(!serverRoot)throw Error('Set DUCK_ISLAND_SERVER to isolated staging server checkout');
const {serve}=require(path.resolve(serverRoot,'vps/server.cjs')), {bot}=require(path.resolve(serverRoot,'functions/bots.js'));
const base=path.join(root,'features/duck-base');
const token='ab'.repeat(32),uid=createHash('sha256').update('duck-war-v1:'+token).digest('hex');
const game=fs.readFileSync(path.join(base,'game.js'),'utf8'),html=fs.readFileSync(path.join(base,'index.html'),'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
const code=fs.readFileSync(path.join(base,'clan-island/connected.js'),'utf8');
const slice=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b,game.indexOf(a)+a.length));
const asset=path.join(base,'clan-island/island.webp');
(async()=>{
 const pageServer=http.createServer((req,res)=>{
   if(req.url==='/assets/clan_island.webp'){res.setHeader('Content-Type','image/webp');return res.end(fs.readFileSync(asset));}
   if(req.url==='/'){res.setHeader('Content-Type','text/html');return res.end(html);}
   res.statusCode=404;res.end();
 });
 pageServer.listen(0,'127.0.0.1');await once(pageServer,'listening');
 const origin='http://127.0.0.1:'+pageServer.address().port,app=serve({file:':memory:',origins:[origin],port:0,islands:true});await once(app.server,'listening');
 const t=Date.now(),api='http://127.0.0.1:'+app.server.address().port+'/duck-war/v1';
 app.store.put(uid,{...bot(406,t),isBot:false,name:'Staging user',lockedUntil:0,onlineUntil:t-1000});
 app.store.allianceCreate(uid,{name:'Test island'},t);app.store.islandInventorySave(uid,{honey:1000,troops:{fork:60}});
 app.store.islandDonate(uid,{nonce:'seed-stock-1',k:'fork',qty:40},t);
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
  for(const [width,height] of [[844,390],[640,320],[390,844]]){
    const page=await browser.newPage({viewport:{width,height}});
    await page.goto(origin);
    await page.addScriptTag({content:`
      var $=id=>document.getElementById(id), D={playerAttack:null,army:{fork:99},res:{coin:77}}, R=null, screen='home', SAVE_KEY='staging-fixture', canvas=$('world'), U={fork:{name:'Fork duck'}}, FIELDS={13:{}};
      var RAID_SERVER={url:${JSON.stringify(api)}}, DUCK_ISLAND_CONNECTED_STAGE=true;
      var kitText=(th,en)=>en, toast=()=>{}, sheetOpen=()=>$('sheet').classList.contains('open');
      var allyProfile=()=>{}, saveRaidProgress=()=>{},flushRaidProgress=()=>{},finishPlayerRaid=()=>{},enterRaid=()=>{},goHome=()=>{},allyRoster=x=>x,raidHud=()=>{},allianceMenu=()=>{};
      var allianceCall=async(name,p)=>{const r=await fetch(RAID_SERVER.url+'/'+name,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer ${token}'},body:JSON.stringify(p)});const d=await r.json();if(!r.ok)throw Error(d.error);return d;};
      ${slice('function h(tag, cls, html)','\nfunction icon(r)')}
      ${slice('function closeSheet()','\n// ---------- HUD')}
      document.documentElement.lang='en';document.documentElement.classList.remove('language-reentry');
      document.getElementById('language-loading').hidden=true;document.getElementById('duck-service-wait').hidden=true;
      localStorage.setItem(SAVE_KEY,JSON.stringify(D));
    `});
    await page.addScriptTag({content:code});
    await page.evaluate(()=>{openSheet('Clan',body=>allyProfile(body,{},true));});
    await page.getByRole('button',{name:'🏝 Alliance island',exact:true}).click();
    await page.getByText('Island level 1 · 🍯 0',{exact:true}).waitFor();
    const panel=await page.locator('#sheet').boundingBox();assert(panel.x>=-1&&panel.y>=-1&&panel.x+panel.width<=width+1&&panel.y+panel.height<=height+1);
    await page.waitForFunction(()=>{const i=document.querySelector('img[alt="Alliance island"]');return i&&i.complete&&i.naturalWidth>0;});
    if(width===844){
     await page.getByRole('button',{name:'Borrow for attack',exact:true}).click();
     await page.getByRole('button',{name:'Recall to island',exact:true}).waitFor();
     assert.equal(app.store.islandState(uid,{},Date.now()).loans.length,1);
     await page.getByRole('button',{name:'Recall to island',exact:true}).click();
     await page.getByRole('button',{name:'Recall to island',exact:true}).waitFor({state:'detached'});
     assert.equal(app.store.islandState(uid,{},Date.now()).loans.length,0);
    }
    await page.getByRole('button',{name:'Back to clan',exact:true}).scrollIntoViewIfNeeded();
    assert(await page.getByRole('button',{name:'Back to clan',exact:true}).isVisible());
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem(SAVE_KEY))),{playerAttack:null,army:{fork:99},res:{coin:77}});
    if(process.env.ISLAND_SCREENSHOTS)await page.screenshot({path:path.join(process.env.ISLAND_SCREENSHOTS,width+'x'+height+'.png')});
    await page.close();
  }
  console.log('Connected island browser: real authenticated isolated HTTP, three phone viewport sizes, withdraw and recall, unchanged personal save.');
 }finally{if(browser)await browser.close();await app.close();await new Promise(r=>pageServer.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
