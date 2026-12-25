const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'game');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary','.css':'text/css'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1');let f=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});
 fs.createReadStream(f).pipe(res);
});
if(require.main===module)server.listen(Number(process.env.PORT||8765),'127.0.0.1',()=>console.log('Offline lab: http://127.0.0.1:'+server.address().port));
module.exports=server;
