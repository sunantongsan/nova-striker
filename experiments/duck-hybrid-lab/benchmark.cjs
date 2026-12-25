const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),server=require('./server.cjs');
(async()=>{
 const out=path.join(__dirname,'results');fs.mkdirSync(out,{recursive:true});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROME||chromium.executablePath(),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 const results=[],errors=[],missing=new Set();
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:2});
  page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE',e.message.slice(0,140))});
  page.on('response',r=>{if(r.status()===404)missing.add(new URL(r.url()).pathname)});
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await page.goto(origin+'/?benchmark=1');
  await page.waitForFunction(()=>window.duckLab||window.labError,{},{timeout:60000});
  const err=await page.evaluate(()=>window.labError);if(err)throw Error(err);
  console.log('RENDERER',await page.evaluate(()=>duckLab.engine.device));
  const modes=process.env.MODES?process.env.MODES.split(','):['original','live','atlas'];
  const counts=process.env.COUNTS?process.env.COUNTS.split(',').map(Number):[100,200,300];
  const pans=process.env.PANS?process.env.PANS.split(','):['static','pan'];
  const frames=Number(process.env.FRAMES||72),repeats=Number(process.env.REPEATS||2);
  for(let repeat=0;repeat<repeats;repeat++)for(const count of counts)for(const pan of pans)for(const mode of (repeat%2?[...modes].reverse():modes)){
    const r=await page.evaluate(({count,mode,pan,frames})=>duckLab.run(count,mode,pan,frames),{count,mode,pan,frames});r.repeat=repeat+1;
    results.push(r);fs.writeFileSync(path.join(out,'raw.json'),JSON.stringify({results,errors,missing:[...missing]},null,2));
    console.log(JSON.stringify({repeat:repeat+1,count,pan,mode,fps:+r.fps.toFixed(1),p95:+r.frameP95.toFixed(1),draw:+r.drawP95.toFixed(1),sim:+r.simP95.toFixed(1),visible:+r.visibleMean.toFixed(0),models:r.modelsMax,hash:r.hash}));
    if(repeat===0&&count===300&&pan==='static')await page.screenshot({path:path.join(out,mode+'-300.png')});
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e.stack);server.close();process.exitCode=1});
