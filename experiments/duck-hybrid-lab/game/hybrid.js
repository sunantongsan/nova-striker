/* Duck Clans Render Lab: original user-owned GLB assets, mobile LOD, one WebGL2
 * instanced pass. No networking, saves, ads, or production game changes. */
(() => {
  const names=['ref_duck','ref_turret_base','ref_hq','fork','frying_pan','pot_lid','cutting_board','mug','spoon','colander','spatula','ladle','stockpot'];
  const rad=Math.PI/180;
  const components={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array};
  const dims={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
  async function glb(name,level){
    const res=await fetch((level==='tiny'?'lod/tiny_':level==='low'?'lod/':'kitchen-v1/')+name+'.glb');
    if(!res.ok)throw Error('Missing model '+name);
    const b=await res.arrayBuffer(),dv=new DataView(b),len=dv.getUint32(12,true);
    const j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,len))),bin=28+len;
    function ac(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],C=components[a.componentType],d=dims[a.type];
      if(!C||!d||v.byteStride)throw Error('Unsupported GLB accessor '+name);
      return new C(b,bin+(v.byteOffset||0)+(a.byteOffset||0),a.count*d);
    }
    const data=[],idx=[];let vs=0;
    for(const node of j.nodes.filter(n=>n.mesh!==undefined)){
      if(node.translation||node.rotation||node.scale||node.matrix) throw Error('Unexpected transformed mesh '+name);
      for(const p of j.meshes[node.mesh].primitives){
        const pos=ac(p.attributes.POSITION),n=ac(p.attributes.NORMAL),ids=ac(p.indices),cl=j.materials[p.material].pbrMetallicRoughness.baseColorFactor||[1,1,1,1];
        for(let v=0;v<pos.length;v+=3)data.push(pos[v],pos[v+1],pos[v+2],n[v],n[v+1],n[v+2],cl[0],cl[1],cl[2]);
        for(const k of ids)idx.push(vs+k);
        vs+=pos.length/3;
      }
    }
    return {data:new Float32Array(data),indices:new Uint32Array(idx),mounts:Object.fromEntries(j.nodes.filter(n=>n.translation&&n.name.startsWith('mount_')).map(n=>[n.name,n.translation]))};
  }
  function merge(parts){
    const data=[],ids=[];let offset=0;
    for(const {mesh,at=[0,0,0],s=1,rot=0,tilt=0} of parts){
      const c=Math.cos(rot),q=Math.sin(rot),a=Math.cos(tilt),b=Math.sin(tilt);
      function rotate(x,y,z){let x1=x,y1=y*a-z*b,z1=y*b+z*a;return [x1*c+z1*q,y1,-x1*q+z1*c]}
      for(let i=0;i<mesh.data.length;i+=9){
        const p=rotate(mesh.data[i]*s,mesh.data[i+1]*s,mesh.data[i+2]*s);
        const n=rotate(mesh.data[i+3],mesh.data[i+4],mesh.data[i+5]);
        data.push(p[0]+at[0],p[1]+at[1],p[2]+at[2],...n,mesh.data[i+6],mesh.data[i+7],mesh.data[i+8]);
      }
      for(const k of mesh.indices)ids.push(offset+k);offset+=mesh.data.length/9;
    }
    return {data:new Float32Array(data),indices:new Uint32Array(ids)};
  }
  function loadouts(m){
    const body=m.ref_duck, at=body.mounts, hand=at.mount_hand_right||[.295,.4,.083], left=at.mount_hand_left||[-.295,.4,.083];
    // five visible, modular everyday props per unit (one hand per weapon,
    // lid helmet, cutting-board backpack, mug on belt). Entire loadout baked
    // into one reusable mesh, not separately copied for each duck.
    const gear=[{mesh:m.pot_lid,at:[0,.94,.04],s:.75},{mesh:m.cutting_board,at:[0,.48,-.38],s:.65,tilt:Math.PI/2},{mesh:m.mug,at:[-.18,.28,.11],s:.55},
      {mesh:m.frying_pan,at:left,s:.62,tilt:Math.PI/2}];
    const make=w=>merge([{mesh:body},...gear,{mesh:w,at:hand,s:.85,tilt:-Math.PI/4}]);
    // Prototype attachments correspond to the three household weapon kits
    // used by the stress fixture. The four-socket tower carries four props.
    const tower=merge([{mesh:m.ref_turret_base},{mesh:m.colander,at:[-.34,.90,.08],s:1.05},
      {mesh:m.ladle,at:[.34,1.15,.18],s:.95,tilt:-.7},{mesh:m.spatula,at:[-.26,1.23,.34],s:.9,tilt:-.6},
      {mesh:m.stockpot,at:[.35,.9,-.25],s:.75}]);
    return {spatula:make(m.spatula),honey:make(m.ladle),popcorn:make(m.stockpot),tower,hq:m.ref_hq};
  }
  const vertex=`#version 300 es
  precision highp float;
  layout(location=0) in vec3 pos;
  layout(location=1) in vec3 normal;
  layout(location=2) in vec3 color;
  layout(location=3) in vec4 instance; // screen anchor x,y, scale, yaw
  layout(location=4) in vec2 motion;   // bob, hit flash
  uniform vec2 screen;
  out vec3 vColor;
  void main(){
    float c=cos(instance.w),s=sin(instance.w);
    vec3 p=vec3(c*pos.x+s*pos.z,pos.y,-s*pos.x+c*pos.z);
    vec3 n=normalize(vec3(c*normal.x+s*normal.z,normal.y,-s*normal.x+c*normal.z));
    vec2 projected=vec2((p.x-p.z)*.70710678,(p.x+p.z)*.53033009-p.y*.66143783);
    vec2 xy=instance.xy+projected*instance.z+vec2(0.,-motion.x*instance.z);
    float depth=instance.y+((p.x+p.z)*.4677+p.y*.55)*instance.z;
    gl_Position=vec4(xy.x/screen.x*2.-1.,1.-xy.y/screen.y*2.,clamp(-depth/(screen.y+240.),-.99,.99),1.);
    float shade=.57+.43*max(0.,dot(n,normalize(vec3(-.45,.85,.35))));
    vColor=mix(pow(max(color*shade,vec3(0.)),vec3(1./2.2)),vec3(1.,.48,.19),clamp(motion.y,0.,1.)*.65);
  }`;
  const fragment=`#version 300 es
  precision mediump float;in vec3 vColor;out vec4 outColor;
  void main(){outColor=vec4(vColor,1.);}`;
  class Renderer{
    constructor(canvas){
      this.canvas=canvas;const g=this.gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:true,preserveDrawingBuffer:false,premultipliedAlpha:true});
      if(!g)throw Error('WebGL2 unavailable');
      const sh=(type,src)=>{const x=g.createShader(type);g.shaderSource(x,src);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));return x;};
      const p=this.program=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,vertex));g.attachShader(p,sh(g.FRAGMENT_SHADER,fragment));g.linkProgram(p);
      if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
      this.screen=g.getUniformLocation(p,'screen');this.meshes={};this.stats={};
      const info=g.getExtension('WEBGL_debug_renderer_info');
      this.device=info?g.getParameter(info.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER);
      g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.disable(g.CULL_FACE);
    }
    add(key,mesh){
      const g=this.gl,vao=g.createVertexArray();g.bindVertexArray(vao);
      const v=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,v);g.bufferData(g.ARRAY_BUFFER,mesh.data,g.STATIC_DRAW);
      for(let i=0;i<3;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.FLOAT,false,36,i*12)}
      const ix=g.createBuffer();g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ix);g.bufferData(g.ELEMENT_ARRAY_BUFFER,mesh.indices,g.STATIC_DRAW);
      const instance=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,instance);g.bufferData(g.ARRAY_BUFFER,600*24,g.DYNAMIC_DRAW);
      g.enableVertexAttribArray(3);g.vertexAttribPointer(3,4,g.FLOAT,false,24,0);g.vertexAttribDivisor(3,1);
      g.enableVertexAttribArray(4);g.vertexAttribPointer(4,2,g.FLOAT,false,24,16);g.vertexAttribDivisor(4,1);g.bindVertexArray(null);
      this.meshes[key]={vao,instance,count:mesh.indices.length,tri:mesh.indices.length/3};
    }
    render(groups,w,h,dpr,finish=false){
      const g=this.gl,c=this.canvas,iw=Math.round(w*dpr),ih=Math.round(h*dpr);
      if(c.width!==iw)c.width=iw;if(c.height!==ih)c.height=ih;
      g.viewport(0,0,iw,ih);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
      g.useProgram(this.program);g.uniform2f(this.screen,w,h);
      let calls=0,triangles=0,instances=0;
      for(const [key,data] of Object.entries(groups)){
        if(!data.length)continue;const mesh=this.meshes[key],n=data.length/6;
        g.bindVertexArray(mesh.vao);g.bindBuffer(g.ARRAY_BUFFER,mesh.instance);g.bufferSubData(g.ARRAY_BUFFER,0,data);
        g.drawElementsInstanced(g.TRIANGLES,mesh.count,g.UNSIGNED_INT,0,n);
        calls++;triangles+=mesh.tri*n;instances+=n;
      }
      g.bindVertexArray(null);g.flush();if(finish)g.finish();
      this.stats={calls,triangles,instances};
    }
  }
  async function loadModels(){
    const loaded={};
    for(const level of ['tiny','low','high']){
      const models=await Promise.all(names.map(n=>glb(n,level)));
      loaded[level]=loadouts(Object.fromEntries(names.map((n,i)=>[n,models[i]])));
    }
    return loaded;
  }
  function makeOverlay(){
    const overlay=document.createElement('canvas');
    overlay.id='hybrid-world';overlay.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;display:none;z-index:1';
    document.body.append(overlay);return overlay;
  }
  async function createLive(overlay,loaded){
    // Check context support before fetching models.
    const live=new Renderer(overlay),tris={};loaded=loaded||await loadModels();
    for(const level of ['tiny','low','high'])for(const [kind,mesh] of Object.entries(loaded[level])){
      const key=kind+'-'+level;live.add(key,mesh);tris[key]=mesh.indices.length/3;
    }
    return {overlay,live,tris,device:live.device};
  }
  async function loadAtlas(){
    const atlas={};
    await Promise.all(['spatula','honey','popcorn','hq','tower'].map(async kind=>{
      const sheet=new Image();sheet.src='atlas/'+kind+'.png';
      await new Promise((resolve,reject)=>{
        if(sheet.complete&&sheet.naturalWidth) return resolve();
        const timer=setTimeout(()=>reject(Error('Atlas timeout '+kind)),10000);
        sheet.onload=()=>{clearTimeout(timer);resolve()};
        sheet.onerror=()=>{clearTimeout(timer);reject(Error('Atlas missing '+kind))};
      });
      const cell=kind==='hq'||kind==='tower'?224:128,scale=kind==='hq'?40:kind==='tower'?58:74;
      if(sheet.naturalWidth!==cell*8||sheet.naturalHeight!==cell)throw Error('Atlas dimensions '+kind);
      atlas[kind]={sheet,cell,scale};
    }));
    return atlas;
  }
  async function create(){
    const loaded=await loadModels(),overlay=makeOverlay();
    const {live,tris}=await createLive(overlay,loaded);
    const atlasCanvas=document.createElement('canvas'),atlasRenderer=new Renderer(atlasCanvas);
    for(const [kind,mesh] of Object.entries(loaded.high))atlasRenderer.add(kind+'-high',mesh);
    // Precompute eight side views, same approved geometry, for the optional
    // 2.5D fallback. Correct depth sorting because these sprites are submitted
    // by the existing game renderer at the same painter-order position.
    const atlas={};for(const [kind,mesh] of Object.entries(loaded.high)){
      const n=8, cell=kind==='hq'||kind==='tower'?224:128, scale=kind==='hq'?40:kind==='tower'?58:74,
       sheet=document.createElement('canvas');sheet.width=cell*n;sheet.height=cell;
      const ctx=sheet.getContext('2d');
      for(let i=0;i<n;i++){
        atlasRenderer.render({[kind+'-high']:new Float32Array([cell/2,cell*.68,scale,i*Math.PI/4,0,0])},cell,cell,1,true);
        ctx.drawImage(atlasCanvas,i*cell,0);
      }
      atlas[kind]={sheet,cell,scale};
    }
    return {overlay,live,atlas,tris,device:live.device};
  }
  window.HybridLab={create,createLive,makeOverlay,loadAtlas};
})();
