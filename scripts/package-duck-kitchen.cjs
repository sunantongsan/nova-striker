// Node-only staging helper. Models are installed with the bundle, NOT the hot-patch feed.
// Usage: node verify_and_package.cjs SOURCE_DIR DEST_DIR
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function packKitchen(source,dest){
  const manifest=JSON.parse(fs.readFileSync(path.join(source,'manifest.json'),'utf8'));
  assert.equal(manifest.schema,1); assert.equal(manifest.assets.length,35);
  const seen=new Set(); let total=0;
  fs.mkdirSync(dest,{recursive:true});
  for(const item of manifest.assets){
    assert.match(item.id,/^[a-z0-9_]+$/);assert.equal(item.file,item.id+'.glb');
    assert(!seen.has(item.id));seen.add(item.id);
    const bytes=fs.readFileSync(path.join(source,item.file));assert.equal(bytes.length,item.bytes);
    assert.equal(bytes.toString('ascii',0,4),'glTF');assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);
    const jsonLength=bytes.readUInt32LE(12);assert.equal(bytes.readUInt32LE(16),0x4e4f534a);
    const gltf=JSON.parse(bytes.toString('utf8',20,20+jsonLength));
    assert.equal(gltf.asset.version,'2.0');assert.equal(gltf.meshes.length,1);
    assert(!gltf.images?.length);assert(!gltf.buffers.some(b=>b.uri));assert(item.dimensions_grid.every(v=>v>0));
    const triangles=gltf.meshes[0].primitives.reduce((sum,p)=>{assert.equal(p.mode??4,4);return sum+gltf.accessors[p.indices].count/3},0);
    assert.equal(triangles,item.triangles);assert(triangles<=5000);
    for(const mount of item.mount_nodes)assert(gltf.nodes.some(n=>n.name===mount), 'missing mount '+item.id+'/'+mount);
    fs.writeFileSync(path.join(dest,item.file),bytes);total+=bytes.length;
  }
  const refs=Object.fromEntries(manifest.assets.filter(x=>x.id.startsWith('ref_')).map(x=>[x.id,x]));
  assert.equal(refs.ref_duck.dimensions_grid[2],.95);
  assert.deepEqual(refs.ref_turret_base.dimensions_grid.slice(0,2),[1.92,1.92]);
  assert.equal(refs.ref_hq.dimensions_grid[0],2.94);
  assert(total<2500000);
  fs.copyFileSync(path.join(source,'manifest.json'),path.join(dest,'manifest.json'));
  const modelNames=fs.readdirSync(dest).filter(x=>x.endsWith('.glb'));assert.equal(modelNames.length,35);
  console.log('Kitchen pack verified:',seen.size,'GLBs,',total,'bytes,',manifest.assets.reduce((a,b)=>a+b.triangles,0),'triangles (all assets combined)');
  return {count:seen.size,bytes:total};
}
module.exports={packKitchen};
if(require.main===module)packKitchen(path.resolve(process.argv[2]),path.resolve(process.argv[3]));
