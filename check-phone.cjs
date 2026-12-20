const assert=require('assert/strict'),fs=require('fs'),{chromium}=require('playwright-core');
const invite=require('./api/duck-invite.js'), now=Date.now;
Date.now=()=>Date.parse('2026-12-20T00:00Z');
for(const lang of Object.keys(require('./localization/duck-invite.json'))){
 let html;invite({query:{lang,code:'ABCDEF123456'}},{status(){return this},setHeader(){},send:s=>html=s});
 const u=new URL(html.match(/<a href="([^"]+)"/)[1].replaceAll('&amp;','&'));
 assert.equal(u.searchParams.get('referrer'),'duck_invite=ABCDEF123456')
}
Date.now=now;
(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
try {
const p=await browser.newPage({viewport:{width:780,height:390},deviceScaleFactor:1.5}), errors=[];
p.on('pageerror',e=>errors.push(e.message));
let html=fs.readFileSync('features/duck-base/index.html','utf8').replace(/<script[^>]*>[\s\S]*?<\/script>/g,'');
await p.route('https://test.invalid/**',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort());
for(const mode of ['guest','google','facebook','old','linked']){
await p.goto('https://test.invalid/'+mode);
await p.evaluate(mode=>{
 window.diamondsInFlight=0;window.restoreGameAds=()=>{};window.duckAccountGain=()=>{};Object.defineProperty(window,'screen',{value:'home'});window.$=id=>document.getElementById(id);window.SAVE_KEY='duckwar.save.v1.'+(mode==='linked'?'uid':'guest');
 window.D={tut:'done',res:{coin:0},name:mode==='linked'?'Mybase':''};window.h=(tag,c,s)=>{let b=document.createElement(tag);b.className=c;b.textContent=s;return b};
 window.duckText=s=>s;window.toast=window.hud=window.closeSheet=window.bootRaids=window.duckGain=()=>{};window.writeSave=()=>true;window.calls=[];window.sheetIs=()=>false;
 window.DuckHost={openPlayerPanel(e){duckBeginPanel(e);duckLoadPanel(e,1)},panelLoaded(){},backToDucks(){duckClosePanel()}};
 window.NovaCloud={accountInfo:()=>JSON.stringify({id:mode==='linked'?'uid':''}),login(){calls.push('google')},facebookTestBuild:()=>mode==='facebook',loginFacebook(){calls.push('facebook')},
 pendingDuckInvite:()=> 'ABCDEF123456',warRequest(action,json,id){let payload=JSON.parse(json);calls.push(payload);setTimeout(()=>duckPanelWindow().novaCloudEvent('war',{request_id:id,data:{owner:'uid',test_gems:2000,duck_linked:true,referral:{state:'credited'}}}),5)}};
 if(mode==='old')delete NovaCloud.loginFacebook;
},mode);
await p.addScriptTag({content:fs.readFileSync('features/duck-base/game.js','utf8').split('function askBaseName()')[1].split('// ---------- DUCK confirm')[0].replace(/^/,'function askBaseName()')});await p.addScriptTag({path:'features/duck-base/transition.js'});
if(mode!=='linked'){
await p.evaluate(()=>askBaseName());
if (mode==='guest'||mode==='facebook') {
  const bg=fs.readFileSync('features/duck-base/assets/welcome.webp').toString('base64');
  await p.addStyleTag({content:'body > :not(#base-naming){visibility:hidden!important} body{background:center/cover url(data:image/webp;base64,'+bg+')}'}); 
  await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
  const bytes=await p.screenshot({path:mode+'.jpg',type:'jpeg',quality:89,animations:'disabled'});
  for(const chunk of bytes.toString('base64').match(/.{1,5000}/g))console.log('MENU_'+mode+' '+chunk);
}
console.log(await p.locator('#base-name-form button:visible').evaluateAll(nodes=>nodes.map(x=>[x.textContent,x.getBoundingClientRect().bottom])));
assert.equal(await p.locator('#duck-facebook').isVisible(),mode==='facebook');
await p.locator(mode==='facebook'?'#duck-facebook':mode==='google'?'#base-name-form .green':'#duck-guest').click({timeout:2000});
let result=await p.evaluate(()=>[D.name,calls]);assert(result[0]);assert.deepEqual(result[1],['old','guest'].includes(mode)?[]:[mode]);
}else{
await p.waitForTimeout(1550);let calls=await p.evaluate(()=>calls);console.log(calls);assert.equal(calls.filter(c=>c.duck_referral&&c.code==='ABCDEF123456').length,1)}
console.log(mode,errors);assert.deepEqual(errors,[])
}
}finally{await browser.close()}
})()
