// Static, content-addressed game patches. Never publish the repository root.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const chunker=require('./patch-chunks.cjs');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function build(source=root,output=path.join(root,'patch-dist')){
 const config=JSON.parse(fs.readFileSync(path.join(source,'patch-config.json')));
 if(config.schema!==1||!['test','live'].includes(config.channel)||!Number.isSafeInteger(config.nativeVersion)||config.nativeVersion<19||!Number.isSafeInteger(config.contentVersion)||config.contentVersion<1)throw Error('Invalid patch configuration');
 const content=(p, duckServicesOnly=false)=>{
  const info={contentVersion:config.contentVersion,label:config.label};
  if(p==='game.js')return Buffer.from('if(typeof window!=="undefined")window.NovaContentVersion381='+JSON.stringify(info)+';\n'+(config.titan342?require('../features/titan342/build.cjs').payload(fs.readFileSync(path.join(source,p),'utf8')):fs.readFileSync(path.join(source,p),'utf8')));
  const bytes=fs.readFileSync(path.join(source,p));if(p!=='index.html')return bytes;
  const html=bytes.toString('utf8').replace(/var info=\{contentVersion:\d+,label:"[^"]*"\};/,'var info=window.NovaContentVersion381||{contentVersion:0,label:"bundled"};');
  return Buffer.from(config.titan342?require('../features/titan342/build.cjs').documentPayload(html, {duckServicesOnly}):html);
 };
 const paths=['index.html','game.js',...fs.readdirSync(path.join(source,'assets')).filter(p=>p.endsWith('.webp')).sort().map(p=>'assets/'+p)];
 const duckVersions=config.duckBase ? [config.duckBase.nativeVersion,...(config.duckBase.compatibleNativeVersions||[])] : [];
 fs.rmSync(output,{recursive:true,force:true});fs.mkdirSync(path.join(output,'objects'),{recursive:true});
 function storeFile(p,bytes){
  const file={path:p,sha256:hash(bytes),size:bytes.length};
  fs.writeFileSync(path.join(output,'objects',file.sha256),bytes);
  if(bytes.length>=chunker.THRESHOLD){
   file.chunks=chunker.chunks(bytes).map(({offset,size,sha256})=>{
    fs.writeFileSync(path.join(output,'objects',sha256),bytes.subarray(offset,offset+size));
    return {size,sha256};
   });
  }
  return file;
 }
 const files=paths.map(p=>storeFile(p,content(p)));
 const size=files.reduce((n,f)=>n+f.size,0);if(size>config.maxBytes||size>67108864)throw Error('Patch too large');
 // These sheets are used only by Nova battle renderers. Duck panels skip their loaders.
 const battlefieldArt=/^assets\/(?:units392-|units3d392-|veh3d392-|(?:silo3d392|cannon3d392)\.webp$)/;
 const serviceFiles=duckVersions.length ? [storeFile('index.html',content('index.html',true)),
   ...files.filter(f=>f.path!=='index.html'&&!battlefieldArt.test(f.path))] : [];
 function publishManifest(version){
  if(!Number.isSafeInteger(version)||version<19)throw Error('Invalid compatible native version');
  const selected=duckVersions.includes(version) ? serviceFiles : files;
  const manifest={schema:1,channel:config.channel,nativeVersion:version,contentVersion:config.contentVersion,label:config.label,
   files:version<39 ? selected.map(({chunks,...file})=>file) : selected};
  manifest.id=hash(Buffer.from(JSON.stringify(manifest)));
  const dir=path.join(output,'patches',config.channel,'native-'+version);fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(manifest));
  return manifest;
 }
 const manifest=publishManifest(config.nativeVersion);
 for(const version of config.compatibleNativeVersions||[])publishManifest(version);
 fs.writeFileSync(path.join(output,'index.html'),'<!doctype html><meta charset="utf-8"><title>Duck Clans Updates</title><p>Duck Clans game content delivery</p>');
 if(config.duckBase){
  const base=path.join(source,'features/duck-base'),art=path.join(base,'assets');
  const images=fs.existsSync(art)?fs.readdirSync(art):[];
  for(const nativeVersion of [config.duckBase.nativeVersion,...(config.duckBase.compatibleNativeVersions||[])]) {
   require('./duck-base-patch.cjs').buildDuckPatch(base,output,{...config.duckBase,nativeVersion},images);
  }
  // Native 71 has a different bundled map set and content version. Never serve the 53–70 client to it.
  const next=config.duckBase.native71;
  if(next){
   if(next.nativeVersion!==71||next.contentVersion<201||duckVersions.includes(71))throw Error('Invalid native 71 Duck patch');
   const native71=path.join(base,'native71'),native71Art=path.join(native71,'assets');
   require('./duck-base-patch.cjs').buildDuckPatch(native71,output,next,fs.existsSync(native71Art)?fs.readdirSync(native71Art).filter(p=>p.endsWith('.webp')):[]);
  }
 }
 return manifest;
}
function android(source=root,expectedNative){
 const config=JSON.parse(fs.readFileSync(path.join(source,'patch-config.json'),'utf8'));
 if(!Number.isSafeInteger(expectedNative)||config.nativeVersion!==expectedNative)throw Error('Android versionCode and patch nativeVersion must match');
 const output=path.join(source,'patch-dist'),m=build(source,output);
 const contentDir=path.join(source,'app/build/generated/gameAssets'),manifestDir=path.join(source,'app/build/generated/patchAssets');
 fs.rmSync(contentDir,{recursive:true,force:true});fs.mkdirSync(contentDir,{recursive:true});fs.mkdirSync(manifestDir,{recursive:true});
 for(const f of m.files){const dest=path.join(contentDir,f.path);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(output,'objects',f.sha256),dest);}
 fs.writeFileSync(path.join(manifestDir,'patch-bundled.json'),JSON.stringify(m));
 return m;
}
if(require.main===module){
 const i=process.argv.indexOf('--native-version');
 const m=process.argv.includes('--android')?android(root,i>=0?Number(process.argv[i+1]):NaN):build();
 console.log('Patch',m.label,m.id,m.files.length,'verified content files');
}
module.exports={build,hash,android};




