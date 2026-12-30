/* Duck Clans WebGL sprite renderer (native 71). Original ordered atlas crops, no game state,
   network, storage or rules. WebGL sprites + existing native 2D effects. */
(function(global){
'use strict';
const MAX_PAGES=4,MAX_QUADS=4096,STRIDE=6;
// Numeric Canvas transforms are already known; avoid a DOMMatrix allocation
// for every sprite. Unknown transforms/restores invalidate and read native once.
function trackedTransform(g){
 let m=null,reads=0,hits=0;
 return {invalidate(){m=null;},set(args){m=args.length===6&&args.every(Number.isFinite)?{a:args[0],b:args[1],c:args[2],d:args[3],e:args[4],f:args[5]}:null;},get(){if(m){hits++;return m;}reads++;return m=g.getTransform();},stats(){return {reads,hits};}};
}
function create(world,options){
  const layer=document.createElement('canvas'),overlay=document.createElement('canvas');
  for(const c of [layer,overlay])c.style.cssText='position:fixed;inset:0;width:100%;height:100%;display:none;pointer-events:none;';
  const gl=layer.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
  if(!gl)throw Error('WebGL unavailable');
  const g=overlay.getContext('2d'),scratch=document.createElement('canvas'),sg=scratch.getContext('2d'),matrix=trackedTransform(g);
  const size=Math.min(options?.pageSize||2048,2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));
  if(size<128||gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)<MAX_PAGES)throw Error('Insufficient texture capacity');
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  const stats={backend:'webgl1',renderer:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),vendor:info?gl.getParameter(info.UNMASKED_VENDOR_WEBGL):gl.getParameter(gl.VENDOR),frames:0,sprites:0,drawCalls:0,uploads:0,uploadBytes:0,hits:0,bytes:0,recycles:0,downsampled:0,fallbacks:0,contextLosses:0,errors:[],directPoses:0,peakBatch:0,pageSize:size,software:false,overlay:true};
  stats.software=/swiftshader|llvmpipe|software|softpipe/i.test(stats.renderer);
  function shader(kind,src){const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  const p=gl.createProgram();
  gl.attachShader(p,shader(gl.VERTEX_SHADER,'attribute vec2 aPos;attribute vec2 aUV;attribute float aAlpha;attribute float aPage;uniform vec2 uSize;varying vec2 vUV;varying float vAlpha;varying float vPage;void main(){gl_Position=vec4(aPos/uSize*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);vUV=aUV;vAlpha=aAlpha;vPage=aPage;}'));
  gl.attachShader(p,shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 vUV;varying float vAlpha;varying float vPage;uniform sampler2D t0;uniform sampler2D t1;uniform sampler2D t2;uniform sampler2D t3;void main(){vec4 c;if(vPage<.5)c=texture2D(t0,vUV);else if(vPage<1.5)c=texture2D(t1,vUV);else if(vPage<2.5)c=texture2D(t2,vUV);else c=texture2D(t3,vUV);gl_FragColor=c*vAlpha;}'));
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
  const buf=gl.createBuffer(),data=new Float32Array(MAX_QUADS*6*STRIDE);
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
  for(const [name,n,off] of [['aPos',2,0],['aUV',2,2],['aAlpha',1,4],['aPage',1,5]]){
    const at=gl.getAttribLocation(p,name);gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,n,gl.FLOAT,false,STRIDE*4,off*4);
  }
  for(let i=0;i<MAX_PAGES;i++)gl.uniform1i(gl.getUniformLocation(p,'t'+i),i);
  const res=gl.getUniformLocation(p,'uSize');
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.DEPTH_TEST);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  const pages=[],cache=new WeakMap();let count=0,failed=false,active=false,shown=false;
  // Each page allocated lazily at 16 MiB max. All samplers are complete at all
  // times (unallocated texture slots use a transparent 1x1 placeholder).
  const blank=gl.createTexture();
  function setupTexture(t,slot){gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);}
  setupTexture(blank,0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  for(let i=0;i<MAX_PAGES;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,blank);}
  function newPage(){if(pages.length>=MAX_PAGES)return null;const q={id:pages.length,t:gl.createTexture(),x:0,y:0,row:0,generation:0,used:0};setupTexture(q.t,q.id);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);pages.push(q);stats.bytes+=size*size*4;return q;}
  function allocate(w,h){
    if(w>size||h>size)return null;
    for(let i=0;i<=pages.length;i++){
      const q=pages[i]||newPage();if(!q)break;let x=q.x,y=q.y,row=q.row;
      if(x+w>size){x=0;y+=row;row=0;}if(y+h>size)continue;
      q.x=x+w;q.y=y;q.row=Math.max(row,h);q.used=stats.frames;return {q,x,y};
    }
    // All shelves full: submit pending ordered sprites before any reuse.
    // Old entries retain page-generation IDs and are lazily invalidated.
    if(!pages.length)return null;
    flush();const q=pages.reduce((a,b)=>b.used<a.used?b:a);
    q.generation++;q.x=w;q.y=0;q.row=h;q.used=stats.frames;stats.recycles++;
    return {q,x:0,y:0};
  }
  function source(im,sx,sy,sw,sh,physical){
    let map=cache.get(im);if(!map){map=new Map();cache.set(im,map);}
    // Use a quantized resolution based on actual transformed screen pixels.
    // In overview a tiny duck should not reserve a full HD frame. On zoom
    // demand the next sharper bucket, never upscale a source crop.
    const maxSource=Math.max(sw,sh),bucket=Math.min(size-2,Math.max(32,2**Math.ceil(Math.log2(Math.max(1,physical)*1.25))));
    const scale=Math.min(1,bucket/maxSource),w=Math.max(1,Math.ceil(sw*scale)),h=Math.max(1,Math.ceil(sh*scale));
    const key=[sx,sy,sw,sh,w,h].join(','),old=map.get(key);
    if(old&&old.generation===pages[old.id].generation){stats.hits++;pages[old.id].used=stats.frames;return old;}
    const a=allocate(w+2,h+2);if(!a)return null;
    // Do not reallocate/reset the scratch backing store on every same-size upload.
    if(scratch.width!==w)scratch.width=w;if(scratch.height!==h)scratch.height=h;sg.clearRect(0,0,w,h);sg.drawImage(im,sx,sy,sw,sh,0,0,w,h);
    gl.activeTexture(gl.TEXTURE0+a.q.id);gl.bindTexture(gl.TEXTURE_2D,a.q.t);
    gl.texSubImage2D(gl.TEXTURE_2D,0,a.x+1,a.y+1,gl.RGBA,gl.UNSIGNED_BYTE,scratch);
    const r={id:a.q.id,generation:a.q.generation,u0:(a.x+1.5)/size,v0:(a.y+1.5)/size,u1:(a.x+w+.5)/size,v1:(a.y+h+.5)/size};
    map.set(key,r);stats.uploads++;stats.uploadBytes+=w*h*4;if(scale<1)stats.downsampled++;return r;
  }
  function flush(){if(!count)return;gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,data.subarray(0,count*6*STRIDE));gl.drawArrays(gl.TRIANGLES,0,count*6);stats.drawCalls++;stats.peakBatch=Math.max(stats.peakBatch,count);count=0;}
  function fail(reason){stats.fallbacks++;if(stats.errors.length<8)stats.errors.push(String(reason));failed=true;}
  function nativeImage(args,why){fail(why);return g.drawImage(...args);}
  function drawImage(im,...args){
    if(!active||failed)return g.drawImage(im,...args);
    const all=[im,...args],iw=im.naturalWidth||im.videoWidth||im.width,ih=im.naturalHeight||im.videoHeight||im.height;
    if(!iw||!ih)return;
    if(g.globalCompositeOperation!=='source-over'||(g.filter&&g.filter!=='none')||g.shadowBlur||g.shadowOffsetX||g.shadowOffsetY)return nativeImage(all,'nonstandard image compositing');
    let sx=0,sy=0,sw=iw,sh=ih,dx,dy,dw=iw,dh=ih;
    if(args.length===2)[dx,dy]=args;else if(args.length===4)[dx,dy,dw,dh]=args;else if(args.length===8)[sx,sy,sw,sh,dx,dy,dw,dh]=args;else return nativeImage(all,'unsupported drawImage signature');
    if(![sx,sy,sw,sh,dx,dy,dw,dh].every(Number.isFinite)||!sw||!sh||!dw||!dh)return;
    if(sw<0){sx+=sw;sw=-sw;}if(sh<0){sy+=sh;sh=-sh;}if(dw<0){dx+=dw;dw=-dw;}if(dh<0){dy+=dh;dh=-dh;}
    // Clip source rect and adjust destination like Canvas2D.
    const cx=Math.max(0,sx),cy=Math.max(0,sy),ex=Math.min(iw,sx+sw),ey=Math.min(ih,sy+sh);if(ex<=cx||ey<=cy)return;
    dx+=(cx-sx)*dw/sw;dy+=(cy-sy)*dh/sh;dw*= (ex-cx)/sw;dh*= (ey-cy)/sh;sx=cx;sy=cy;sw=ex-cx;sh=ey-cy;
    const m=matrix.get(),x0=m.a*dx+m.c*dy+m.e,y0=m.b*dx+m.d*dy+m.f,x1=x0+m.a*dw,y1=y0+m.b*dw,x2=x0+m.c*dh,y2=y0+m.d*dh,x3=x1+m.c*dh,y3=y1+m.d*dh;
    if(Math.max(x0,x1,x2,x3)<0||Math.min(x0,x1,x2,x3)>layer.width||Math.max(y0,y1,y2,y3)<0||Math.min(y0,y1,y2,y3)>layer.height)return;
    let r;try{r=source(im,sx,sy,sw,sh,Math.max(Math.hypot(x1-x0,y1-y0),Math.hypot(x2-x0,y2-y0)));}catch(e){return nativeImage(all,e.message);}
    if(!r)return nativeImage(all,'GPU texture atlas budget exceeded');
    if(count>=MAX_QUADS)flush();
    let at=count*6*STRIDE,alpha=g.globalAlpha;
    function v(x,y,u,v){data[at++]=x;data[at++]=y;data[at++]=u;data[at++]=v;data[at++]=alpha;data[at++]=r.id;}
    v(x0,y0,r.u0,r.v0);v(x1,y1,r.u1,r.v0);v(x2,y2,r.u0,r.v1);
    v(x2,y2,r.u0,r.v1);v(x1,y1,r.u1,r.v0);v(x3,y3,r.u1,r.v1);count++;stats.sprites++;
  }
  const methods=new Map(),invalidating=new Set(['restore','resetTransform','transform','translate','rotate','scale']);
  const proxy=new Proxy(g,{get(target,k){if(k==='drawImage')return drawImage;const v=Reflect.get(target,k,target);if(typeof v!=='function')return v;let fn=methods.get(k);if(!fn){
    if(k==='setTransform')fn=(...a)=>{const out=v.apply(target,a);matrix.set(a);return out;};
    else if(invalidating.has(k))fn=(...a)=>{const out=v.apply(target,a);matrix.invalidate();return out;};else fn=v.bind(target);
    methods.set(k,fn);}return fn;},set(target,k,v){return Reflect.set(target,k,v,target);}});
  layer.addEventListener('webglcontextlost',e=>{e.preventDefault();stats.contextLosses++;failed=true;hide();});
  function hide(){active=false;if(shown){layer.style.display=overlay.style.display='none';shown=false;}}
  function begin(){
    if(failed||gl.isContextLost()){hide();return false;}
    const w=world.width,h=world.height;if(!w||!h)return false;
    if(!stats.surfaceResizes||layer.width!==w||layer.height!==h){layer.width=w;layer.height=h;overlay.width=w;overlay.height=h;gl.viewport(0,0,w,h);gl.uniform2f(res,w,h);stats.surfaceResizes=(stats.surfaceResizes||0)+1;}
    if(!shown){layer.style.display=overlay.style.display='block';shown=true;}active=true;count=0;
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    g.setTransform(1,0,0,1,0,0);matrix.set([1,0,0,1,0,0]);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,w,h);
    return true;
  }
  function end(){flush();stats.frames++;stats.transform=matrix.stats();active=false;if(stats.frames===1||stats.frames%120===0){const e=gl.getError();if(e!==gl.NO_ERROR)fail('WebGL error '+e);}}
  function destroy(){hide();for(const q of pages)gl.deleteTexture(q.t);gl.deleteTexture(blank);gl.deleteBuffer(buf);gl.deleteProgram(p);layer.remove();overlay.remove();}
  world.after(layer,overlay);
  return {proxy,overlay:g,layer,gl,stats,begin,end,hide,destroy,fail,invalidateTransform:()=>matrix.invalidate(),get failed(){return failed;}};
}
global.DuckSpriteBatch={create};
})(window);
/* Native71 production integration: render only. The QA fixture, scripted
 * camera, troop orders, AI overrides and synthetic quantities are not shipped. */
(function () {
 'use strict';
 if (typeof DuckSpriteBatch==='undefined'||typeof drawScene!=='function') return;
 var originalScene=drawScene, originalGround=drawGround, originalFit=fit, originalMoving=drawMovingCamera;
 var world=canvas.getContext('2d'), gpu=null, owner=null, blocked=false, reduced=false, active=false, terrain=null;
 function suspend(){
  active=false;
  if(gpu)gpu.hide();
  if(reduced){reduced=false;originalFit();}
 }
 function stop(){
  suspend();
  if(gpu){try{gpu.destroy();}catch(e){try{gpu.hide();}catch(_){} }gpu=null;}
  terrain=null;
 }
 function eligible(){return screen==='raid'&&R&&!R.over&&!cameraFrame&&ctx===world&&cam.s<=(reduced?48:40);}
 function overviewFit(){
  var w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(.75,window.devicePixelRatio||1);
  if(!w||!h)return false;
  view.w=w;view.h=h;view.dpr=d;
  var bw=Math.round(w*d),bh=Math.round(h*d);
  if(canvas.width!==bw)canvas.width=bw;if(canvas.height!==bh)canvas.height=bh;
  reduced=true;return true;
 }
 function route(fn,target){return function(){
  if(!active||!gpu||ctx!==gpu.proxy)return fn.apply(this,arguments);
  var previous=ctx;ctx=target==='world'?world:gpu.overlay;
  try{ctx.setTransform(view.dpr,0,0,view.dpr,0,0);return fn.apply(this,arguments);}
  finally{ctx=previous;gpu.invalidateTransform();}
 };}
 drawGround=route(function(want){
  if(!active||!CUR.art)return originalGround.apply(this,arguments);
  var a=landArt(CUR.art),key=[FIELD_INDEX,groundTheme(),view.dpr,view.w,view.h,cam.x,cam.y,cam.s,a.whole.ok,a.whole.dec].join('|');
  if(!terrain)terrain={cv:document.createElement('canvas'),key:null};
  var c=terrain.cv;
  if(terrain.key!==key||c.width!==canvas.width||c.height!==canvas.height){
   c.width=canvas.width;c.height=canvas.height;var g=c.getContext('2d');g.setTransform(view.dpr,0,0,view.dpr,0,0);
   var p=toScreen(MAP/2,MAP/2),w=LAND_WIDE*cam.s,h=LAND_TALL*cam.s;
   g.fillStyle=CUR.sky;g.fillRect(0,0,view.w,view.h);if(a.whole.ok)g.drawImage(a.whole,p.x-w/2,p.y-h/2,w,h);
   terrain.key=key;
  }
  ctx.drawImage(c,0,0,view.w,view.h);drawLandOverlays();
 },'world');
 drawFieldMarks=route(drawFieldMarks,'world');drawPuddles=route(drawPuddles,'world');drawAidZones=route(drawAidZones,'world');
 drawShot=route(drawShot,'overlay');drawFx=route(drawFx,'overlay');drawSmoke=route(drawSmoke,'overlay');drawKingStream=route(drawKingStream,'overlay');drawParts=route(drawParts,'overlay');
 // Existing camera snapshot transforms only the original world canvas. Keep
 // that complete Canvas2D path during gestures; never move the camera ourselves.
 drawMovingCamera=function(t,dt,raid){if(gpu||reduced)suspend();return originalMoving.apply(this,arguments);};
 drawScene=function(dt,scale){
  if(owner!==R){stop();owner=R;blocked=false;}
  if(blocked||!eligible()){if(gpu||reduced){if(screen!=='raid'||!R||R.over)stop();else suspend();}return originalScene.apply(this,arguments);}
  if(!gpu){try{gpu=DuckSpriteBatch.create(canvas);if(gpu.stats.software){stop();blocked=true;return originalScene.apply(this,arguments);}}
   catch(e){stop();blocked=true;return originalScene.apply(this,arguments);}}
  if(!overviewFit()){stop();return originalScene.apply(this,arguments);}
  try{if(!gpu.begin()){stop();blocked=true;return originalScene.apply(this,arguments);}}
  catch(e){stop();blocked=true;return originalScene.apply(this,arguments);}
  var previous=ctx,error=null;active=true;ctx=gpu.proxy;
  try{originalScene.apply(this,arguments);}catch(e){error=e;}
  finally{ctx=previous;active=false;try{gpu.end();}catch(e){error=error||e;}}
  // Unsupported composite, context loss or runtime error must not leave a
  // partial picture. Repaint with original Canvas2D, not a different battle.
  if(error||gpu.failed){stop();blocked=true;return originalScene.call(this,0,scale);}
 };
})();
