const fs=require('fs'),assert=require('assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-gpu']});
 try{
 const base='features/duck-base/',art=process.env.DUCK_ART+'/';
 for(const [width,height] of [[844,390],[640,320],[390,844]]){
 const page=await browser.newPage({viewport:{width,height}});
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('pageerror',e.message)});
 await page.addInitScript(()=>{
 const noop=()=>{}, owner='integration-fixture';
 localStorage.setItem('duck.language','th');
 window.NovaAds=new Proxy({}, {get:()=>noop});
 window.NovaHaptics=new Proxy({}, {get:()=>noop});
 window.NovaCloud={accountInfo:()=>JSON.stringify({id:owner}),warRequest(action,raw,id){
 const p=JSON.parse(raw); window.lastIntegrationRequest=p;
 if(!p.duck_community){if(p.duck_link)queueMicrotask(()=>window.duckPanelWindow()?.novaCloudEvent('war',{request_id:id,data:{owner,test_gems:500,duck_linked:true,granted:false,new_year_received:true}}));return;}
 const fixture={state:'ok',admin:false,page:0,ideas:[{id:'idea',title:'Create a flying duck',body:'A cardboard box with wings!',credit:'Test Duck',state:'released',votes:4,announcement:'A flying duck is ready',own:false}],mine:[],queue:null};
 queueMicrotask(()=>window.duckPanelWindow().novaCloudEvent('war',{request_id:id,data:{owner,test_gems:500,community:fixture}}));
 }};
 window.DuckHost={openPlayerPanel(entry){window.duckBeginPanel(entry);window.duckLoadPanel(entry,1)},panelLoaded:noop,backToDucks(){window.duckClosePanel()}};
 });
 await page.route('**/*',r=>{
 const f=new URL(r.request().url()).pathname.slice(1);
 if(f==='game.js')return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(base+f,'utf8').replace('\nboot();','\nD=migrateSave(newGame());D.name="Test Duck";D.tut=99;screen="home";tuneSceneResolution();fit();frameHomeBase();hud();draw(0.016);')});
 if(fs.existsSync(base+f)&&f)return r.fulfill({path:base+f});
 if(f.startsWith('assets/')&&fs.existsSync(art+f.slice(7)))return r.fulfill({path:art+f.slice(7)});
 return r.abort();
 });
 await page.goto('http://localhost/index.html');
 await page.evaluate(async()=>{
 if(OPENING)openBase(OPENING); document.documentElement.lang='th'; document.documentElement.classList.remove('language-reentry');
 document.getElementById('language-loading').hidden=true;
 document.querySelector('#duck-service-wait').hidden=true;
 document.querySelector('#home-ui').hidden=false;
 await Promise.all(Object.values(IMG).map(i=>i.decode().catch(()=>{})));draw(0.016);
 });
 await page.waitForTimeout(700);
 const shortcut=page.locator('#duck-community-shortcut');
 assert.ok(await shortcut.isVisible());
 await page.screenshot({path:'/tmp/duck-community-integrated-home-'+width+'x'+height+'.png'});
 await shortcut.click({timeout:5000});
 await page.getByText('A flying duck is ready',{exact:false}).waitFor({timeout:10000});
 await page.screenshot({path:'/tmp/duck-community-integrated-vote-'+width+'x'+height+'.png'});
 assert.ok(await page.getByText('แนวคิดโดย Test Duck').isVisible());
 assert.equal(await page.evaluate(()=>lastIntegrationRequest.mode),'list');
 await page.locator('#duck-community .community-close').click();
 assert.ok(!(await page.locator('#duck-community').isVisible()));
 assert.deepEqual(errors,[]);
 await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
