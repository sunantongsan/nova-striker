const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),server=require('./server.cjs');
(async()=>{
 const file=path.join(__dirname,'game','atlas-bake.html');fs.writeFileSync(file,'<!doctype html><body><script src="hybrid.js"></script></body>');
 let b;
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  b=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const page=await b.newPage();await page.goto('http://127.0.0.1:'+server.address().port+'/atlas-bake.html');
  const result=await page.evaluate(async()=>{let e=await HybridLab.create();return Object.fromEntries(Object.entries(e.atlas).map(([k,a])=>[k,a.sheet.toDataURL('image/png')]))});
  const out=path.join(__dirname,'game','atlas');fs.mkdirSync(out,{recursive:true});
  for(const [k,url] of Object.entries(result)){fs.writeFileSync(path.join(out,k+'.png'),Buffer.from(url.split(',')[1],'base64'));console.log('Baked',k)}
 }finally{if(b)await b.close();server.close();fs.rmSync(file,{force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
