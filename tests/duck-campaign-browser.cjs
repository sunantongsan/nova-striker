const fs=require('node:fs');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const source=fs.readFileSync('features/duck-base/transition.js','utf8');
 const code=source.slice(source.indexOf('  // Campaign calendar:'),source.indexOf('  // Build Together:'));
 assert.ok(code.includes('campaignList'));
 const html=fs.readFileSync('features/duck-base/index.html','utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height,lang] of [[844,390,'th'],[640,320,'en'],[390,844,'th']]){
   const page=await browser.newPage({viewport:{width,height}});
   await page.setContent(html);
   await page.evaluate(lang=>{
    document.documentElement.lang=lang;
    document.documentElement.classList.remove('language-reentry');
    document.getElementById('language-loading').hidden=true;
    document.querySelector('#duck-service-wait').hidden=true;
    document.querySelector('#home-ui').hidden=false;
   },lang);
   await page.addScriptTag({content:`(()=>{let baseOwner='guest',screen='home',paymentOpen=false,dailyRequest=null,dailyAction=null;
     Date.now=()=>Date.parse('2027-01-02T00:00:00+07:00');
     const openSheet=(title,render)=>{const s=document.getElementById('sheet');s.classList.add('open');s.replaceChildren();const head=document.createElement('div');head.className='sheet-head';head.textContent=title;s.append(head);const b=document.createElement('div');b.className='sheet-body';s.append(b);render(b);};
     const addLinkButton=card=>{const b=document.createElement('button');b.className='btn green';b.textContent='Google';b.onclick=()=>window.linked=true;card.append(b)};
     const openWallet=()=>window.walletOpened=true,scheduleLink=()=>window.linkScheduled=true;
     ${code}
     window.testCampaign={campaignState,campaignList,setOwner(v){baseOwner=v;},setScreen(v){screen=v;}};})();`});
   const shortcut=page.locator('#duck-campaign-shortcut');
   assert.ok(await shortcut.isVisible());
   const a=await shortcut.boundingBox(), shop=await page.locator('[data-home-service=shop]').boundingBox();
   assert.ok(a.x>=0 && a.y>=0 && a.x+a.width<=width && a.y+a.height<=height,'shortcut outside viewport');
   assert.ok(a.y+a.height<=shop.y || a.x+a.width<=shop.x || shop.x+shop.width<=a.x,'shortcut overlaps shop');
   await shortcut.click({force:true});
   const cards=page.locator('.duck-campaign-card');
   assert.equal(await cards.count(),4);
   assert.equal(await page.locator('[data-state=planned] button').count(),0,'planned campaign has actionable reward');
   assert.equal(await page.locator('[data-campaign=welcome] button').count(),1);
   await page.getByRole('button',{name:'Google',exact:true}).click();
   assert.equal(await page.evaluate(()=>window.linked),true);
   await page.screenshot({path:`/tmp/duck-campaign-${width}x${height}.png`});
   assert.equal(await page.evaluate(()=>testCampaign.campaignState(testCampaign.campaignList[0],Date.parse('2027-02-01T00:00:00+07:00'))),'closed');
   assert.equal(await page.evaluate(()=>testCampaign.campaignState(testCampaign.campaignList[1],Date.parse('2027-01-07T00:00:00+07:00'))),'planned');
   await page.evaluate(()=>{testCampaign.setOwner('linked-account');document.getElementById('sheet').classList.remove('open');document.getElementById('duck-campaign-shortcut').click()});
   await page.locator('[data-campaign=welcome] button').click();
   assert.equal(await page.evaluate(()=>window.walletOpened&&window.linkScheduled),true);
   await page.evaluate(()=>{testCampaign.setScreen('raid');document.getElementById('sheet').classList.remove('open');document.getElementById('duck-campaign-shortcut').click()});
   assert.equal(await page.locator('#sheet.open').count(),0);
   await page.close();
  }
 }finally{await browser.close();}
 console.log('Duck campaign UI: three viewport sizes, first-link action, end boundary, planned-event gate, wallet and raid safety passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
