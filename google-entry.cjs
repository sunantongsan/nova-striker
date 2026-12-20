const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict'),crypto=require('crypto');
(async()=>{
 const gradle=fs.readFileSync('app/build.gradle','utf8'),cloud=fs.readFileSync('app/src/main/java/com/sunantongsan/novastriker/NovaCloud.java','utf8');
 const base=gradle.match(/NOVA_CLOUD_URL.*?"(https:[^"]+)"/)[1], callback=cloud.match(/String CALLBACK="([^"]+)"/)[1];
 const url=new URL('/auth/v1/authorize',base);
 const verifier=crypto.randomBytes(32).toString('base64url');
 url.search=new URLSearchParams({provider:'google',redirect_to:callback,prompt:'select_account',code_challenge:crypto.createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'s256'});
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true});
 const response=await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:30000});
 const target=new URL(page.url());console.log('Google page',response.status(),target.hostname,target.pathname.slice(0,60), (await page.title()).slice(0,55));
 assert.equal(target.hostname,'accounts.google.com');
 const visible=await page.locator('input[type=email],input[name=identifier]').first().isVisible();
 console.log('Google page shows account input',visible);
 assert(visible);
 console.log('PASS Google entry without credentials');
 }finally{await browser.close()}
})().catch(e=>{console.error('FAIL Google entry',e.name);process.exitCode=1});
