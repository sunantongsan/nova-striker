const fs=require('node:fs');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const source=fs.readFileSync('features/duck-base/transition.js','utf8');
 const code=source.slice(source.indexOf('  // Build Together:'),source.indexOf('  let languageReload = false;'));
 assert.ok(code.includes('const communityWindow'));
 const html=fs.readFileSync('features/duck-base/index.html','utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[844,390],[640,320],[390,844]]){
  const page=await browser.newPage({viewport:{width,height}});
  await page.setContent(html);
  await page.evaluate(()=>{
    document.documentElement.lang='th';
    document.documentElement.classList.remove('language-reentry');
    document.getElementById('language-loading').hidden=true;
    document.querySelector('#duck-service-wait').hidden=true;
    document.querySelector('#home-ui').hidden=false;
  });
  await page.addScriptTag({content:`
    (()=>{let baseOwner='test-user',paymentOpen=false,opener=null,dailyRequest=null;
    const D={name:'Test Duck'},newId=()=>String(Date.now())+'-'+Math.random(),walletOwner=()=>baseOwner,writeSave=()=>true,toast=()=>{};
    const fixture={state:'ok',admin:true,page:0,ideas:[{id:'idea',title:'<img onerror=alert(1)>',body:'Build a flying duck',credit:'Test Duck',state:'released',votes:4,announcement:'A flying duck is ready',own:false}],mine:[],queue:null};
    window.duckWalletConfirmed=()=>{};
    window.DuckHost={openPlayerPanel(){document.getElementById('duck-service-layer').hidden=false;document.getElementById('duck-community').hidden=false;showCommunity(null);communityRefresh();},backToDucks(){document.getElementById('duck-service-layer').hidden=true;}};
    window.NovaCloud={warRequest(action,payload,request_id){const p=JSON.parse(payload);window.lastRequest=p;
     queueMicrotask(()=>communityWindow.novaCloudEvent('war',{request_id,data:{owner:baseOwner,test_gems:500,community:{...fixture,state:p.mode==='submit'?'submitted':'ok',mine:p.mode==='submit'?[{title:p.title,state:'pending',kind:p.kind,votes:0,reward:0}]:[]}}}));}};
    ${code}
    })();`});
  const c=page.locator('#duck-community-shortcut');
  assert.ok(await c.isVisible());
  const a=await c.boundingBox(), shop=await page.locator('[data-home-service=shop]').boundingBox();
  assert.ok(a.x>=0 && a.y>=0 && a.x+a.width<=width && a.y+a.height<=height,'shortcut out of viewport');
  assert.ok(a.y+a.height<=shop.y || a.x+a.width<=shop.x || shop.x+shop.width<=a.x,`shortcut overlaps shop at ${width}x${height}: ${JSON.stringify({a,shop})}`);
  await page.screenshot({path:`/tmp/duck-community-home-${width}x${height}.png`});
  await c.click({force:true});
  await page.getByText('A flying duck is ready',{exact:false}).waitFor();
  assert.equal(await page.locator('#duck-community article img').count(),0,'injected HTML');
  assert.ok(await page.getByText('แนวคิดโดย Test Duck').isVisible());
  await page.screenshot({path:`/tmp/duck-community-vote-${width}x${height}.png`});
  const panel=await page.locator('#duck-community').boundingBox();
  assert.ok(panel.x>=0 && panel.y>=0 && panel.x+panel.width<=width && panel.y+panel.height<=height);
  await page.getByRole('button',{name:'เสนอไอเดีย',exact:true}).click();
  await page.getByPlaceholder('หัวข้อ (3–80 ตัวอักษร)').fill('Test flying duck');
  await page.locator('#duck-community textarea').fill('This is a useful idea for a better game.');
  await page.getByRole('button',{name:'ส่งข้อเสนอ',exact:true}).click();
  assert.match(await page.locator('.community-status').innerText(),/ยอมรับ/);
  await page.locator('#duck-community input[type=checkbox]').first().check();
  await page.getByRole('button',{name:'ส่งข้อเสนอ',exact:true}).click();
  await page.getByText('ส่งแล้ว รอทีมงานตรวจสอบ').waitFor();
  assert.equal(await page.evaluate(()=>lastRequest.kind),'idea');
  await page.getByRole('button',{name:'ความคิดเห็น +100',exact:true}).click();
  assert.match(await page.locator('#duck-community').innerText(),/ไม่ใช่รีวิว Google Play/);
  await page.screenshot({path:`/tmp/duck-community-${width}x${height}.png`});
  await page.close();
 }
 }finally{await browser.close();}
 console.log('Duck community UI: three viewport sizes, safe text, consent, submission and private feedback passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
