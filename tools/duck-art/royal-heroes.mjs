// Sculpt and pose the three leaders in local coordinates: +Y up, +Z forward.
// Only the baked sheets made by bake-royal-heroes.py are needed on a phone.
import * as T from '../../node_modules/three/build/three.module.js';

const ink = 0x20243c, pearl = 0xfff8e6, gold = 0xffc54c, brass = 0xd38330;
const plum = 0x763052, rose = 0xdd3653, navy = 0x183d65, ocean = 0x267b90;
const jade = 0x159b9c, aqua = 0x72f0d9, lilac = 0xafa4e7, orange = 0xff9f35;
const sphere = new T.SphereGeometry(1, 24, 18);
const materials = new Map();
function material(color) {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({
    color, roughness: color === gold || color === brass ? .31 : .58, metalness: color === gold ? .23 : .02,
    side: T.DoubleSide
  }));
  return materials.get(color);
}
function node(parent, x=0, y=0, z=0) {
  const g = new T.Group(); parent.add(g); g.position.set(x,y,z); return g;
}
function mesh(p, geometry, color, x, y, z) {
  const m = new T.Mesh(geometry,material(color)); p.add(m); m.castShadow=true; m.receiveShadow=true; m.position.set(x,y,z); return m;
}
function oval(p,x,y,z,w,h,d,color,rz=0) {
  const m=mesh(p,sphere,color,x,y,z); m.scale.set(w,h,d); m.rotation.z=rz; return m;
}
function tube(p,points,r,color) {
  const path = new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
  return mesh(p,new T.TubeGeometry(path,16,r,8,false),color,0,0,0);
}
function band(p,x,y,z,rx,rz,h,color,top=1) {
  const m=mesh(p,new T.CylinderGeometry(top,1,h,32),color,x,y,z); m.scale.set(rx,1,rz); return m;
}
function tip(p,x,y,z,base,h,color,n=8) {
  return mesh(p,new T.ConeGeometry(base,h,n),color,x,y,z);
}
function outline(p,points,depth,color) {
  const shape=new T.Shape(); shape.moveTo(...points[0]);
  for (const pt of points.slice(1)) shape.lineTo(...pt);
  shape.closePath();
  return mesh(p,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.015,bevelThickness:.014}),color,0,0,0);
}
function crown(p,y,r,jewel) {
  band(p,0,y,0,r,r*.93,.17,gold);
  band(p,0,y-.056,0,r*1.027,r*.95,.038,brass);
  for(let i=0;i<7;i++) {
    const a=i*2*Math.PI/7, x=Math.sin(a)*r*.87,z=Math.cos(a)*r*.82;
    const h=i===0?.30:.21;
    const point=tip(p,x,y+.058+h*.42,z,r*.26,h,gold,4); point.rotation.z=-Math.sin(a)*.25; point.rotation.x=Math.cos(a)*.25;
    oval(p,x+Math.sin(a)*.021,y+.054+h*.87,z+Math.cos(a)*.02,.033,.033,.033,pearl);
  }
  oval(p,0,y+.035,r*.95,.089,.099,.035,brass);
  oval(p,0,y+.04,r*.99,.062,.075,.03,jewel);
}
function eye(p,s,x,y,z,size,iris,angle) {
  const g=node(p,s*x,y,z); g.rotation.y=s*angle; g.name='eye';
  oval(g,0,0,0,size*.85,size,size*.38,pearl);
  oval(g,0,-size*.035,size*.29,size*.79,size*.90,size*.26,pearl);
  oval(g,-s*.008,-size*.08,size*.51,size*.51,size*.64,size*.17,iris);
  oval(g,-s*.012,-size*.05,size*.63,size*.28,size*.43,size*.09,ink);
  oval(g,-size*.16,size*.24,size*.72,size*.15,size*.18,.012,0xffffff);
}
function cape(p,neck,hem,radius,spread,color,trim) {
  // Open across the chest, with a raised collar and scalloped, folded train.
  const v=[],idx=[],bottom=[];
  for(let i=0;i<=30;i++) {
    const a=.93+i/30*(2*Math.PI-1.86),fold=Math.cos((a-.93)*9);
    for(let j=0;j<5;j++){
      const t=j/4, r=radius+spread*t+.043*fold*t;
      const x=Math.sin(a)*r,y=neck+(hem-neck)*t+.052*fold*t*t,z=Math.cos(a)*r*.89-.23*t;
      v.push(x,y,z); if(j===4)bottom.push([x,y,z]);
      if(i&&j){ const k=i*5+j;idx.push(k-6,k-5,k,k-6,k,k-1); }
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();
  mesh(p,geo,color,0,0,0); tube(p,bottom,.032,trim);
}
function feather(p,x,y,z,length,width,angle,color){
  const g=node(p,x,y,z);g.rotation.z=angle;
  const vs=[],indices=[],steps=14,across=6;
  for(let j=0;j<=steps;j++) {
    const t=j/steps, breadth=Math.pow(Math.sin(Math.PI*t),.72)*width;
    for(let i=0;i<=across;i++){
      const side=i/across*2-1, ridge=(1-Math.abs(side));
      const x=side*breadth*(side<0?.76:1)+width*.23*t*t;
      vs.push(x,length*t,.046*ridge*Math.sin(t*Math.PI)+.039*t*t);
      if(i&&j){const v=j*(across+1)+i;indices.push(v-across-2,v-1,v,v-across-2,v,v-across-1);}
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));
  geo.setIndex(indices.reverse());geo.computeVertexNormals();mesh(g,geo,color,0,0,0);
  tube(g,[[0,.015,.009],[0,length*.44,.053],[width*.16,length*.81,.058]],.009,0xe4e2cc);
  return g;
}
// A surface described by elliptical sections. Useful for soft cheeks, a flared tunic
// and a duck bill with a depressed centre and upturned corners.
function loft(p, sections, color, axis='y', smile=0) {
  const vs=[],ids=[],n=48;
  const profile=new T.CatmullRomCurve3(sections.map(([a,w,d])=>new T.Vector3(a,w,d)),false,'catmullrom',.32);
  const centers=new T.CatmullRomCurve3(sections.map(([a,w,d,o])=>new T.Vector3(a,o,0)),false,'catmullrom',.32);
  sections=profile.getPoints((sections.length-1)*3).map((v,i,pts)=>[v.x,Math.max(.001,v.y),Math.max(.001,v.z),centers.getPoint(i/(pts.length-1)).y]);
  for (let j=0;j<sections.length;j++){
    const [along,w,d,offset]=sections[j];
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n, x=w*Math.cos(a), r=d*Math.sin(a);
      if(axis==='z')vs.push(x,offset+r+smile*Math.pow(Math.cos(a),4)*w,along);
      else vs.push(x,along,offset+r);
      if(j){let v=j*n+i,u=j*n+(i+1)%n;ids.push(v-n,v,u,v-n,u,u-n);}
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));
  geo.setIndex(axis==='z'?ids.reverse():ids);geo.computeVertexNormals();return mesh(p,geo,color,0,0,0);
}
const olive=0x797d30, darkOlive=0x505725, lemon=0xffc72e, yolk=0xffab1c;
function star(p,x,y,z,size){
  const pts=[];
  for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=size*(i%2?.48:1);pts.push([r*Math.cos(a),r*Math.sin(a)]);}
  const g=node(p,x,y,z);outline(g,pts,.019,gold);
}
function feet(r,s,z,hip,legLength,bird){
  const thigh=node(r.root,s*(bird?.19:.31),hip,z),shin=node(thigh,0,-legLength*.54,0);
  const foot=node(shin,0,-legLength*.46,0);r.legs.push({thigh,shin,foot,s,z});
  const dog=r.kind==='king',long=r.kind==='queen';
  const color=dog?pearl:long?0x66546b:yolk;
  oval(thigh,0,-legLength*.22,0,long?.065:.142,legLength*.35,long?.066:.15,color);
  oval(shin,0,-legLength*.19,0,long?.042:.093,legLength*.33,long?.042:.10,color);
  if(long){
    for(let j=-1;j<=1;j++)tube(foot,[[0,.034,0],[j*.045,.04,.094],[j*.096,0,.217-Math.abs(j)*.04]],.024,0xc28d4c);
  } else{
    oval(foot,0,.053,.079,dog?.132:.195,dog?.105:.08,dog?.184:.235,dog?pearl:orange);
    for(let j=-1;j<=1;j++)oval(foot,j*(dog?.068:.11),.047,.185-Math.abs(j)*.022,dog?.064:.079,.048,.098,dog?0xebe2d2:orange,j*-.15);
  }
}
function colonel(r) {
  const {body,head}=r;
  for(const s of [-1,1])feet(r,s,0,.55,.51,true);
  oval(body,0,.68,-.04,.576,.48,.49,lemon);
  loft(body,[[.49,.48,.42,-.02],[.53,.612,.50,-.03],[.72,.64,.51,0],[1.04,.59,.47,0],[1.36,.57,.44,0],[1.46,.43,.37,0],[1.49,.02,.03,0]],olive);
  band(body,0,.79,.005,.653,.53,.12,0x563e35);
  const buckle=node(body,0,.79,.505);outline(buckle,[[-.115,-.067],[.115,-.067],[.115,.067],[-.115,.067]],.026,brass);star(buckle,0,0,.036,.053);
  for(const s of [-1,1]){
    const lapel=node(body,s*.238,1.307,.408);lapel.rotation.y=s*.42;
    outline(lapel,[[-s*.16,.094],[s*.133,.065],[s*.061,-.008],[s*.105,-.04],[-s*.14,-.19]],.028,darkOlive);
    const pocket=node(body,s*.35,.604,.37);pocket.rotation.y=s*.50;
    outline(pocket,[[-.128,.075],[.126,.075],[.12,-.07],[.015,-.10],[-.12,-.07]],.019,darkOlive);
    oval(pocket,0,.044,.029,.034,.032,.02,gold);
    const arm=node(body,s*.51,1.35,.01);r.arms.push(arm);
    oval(arm,s*.055,-.205,0,.214,.324,.22,olive,-s*.18);
    band(arm,s*.08,-.33,.018,.185,.177,.092,0xba3039);
    band(arm,s*.08,-.353,.02,.181,.177,.029,gold);
    oval(arm,s*.09,-.422,.055,.181,.155,.17,lemon);
    for(let j=-1;j<=1;j++)oval(arm,s*.09+j*.072,-.444,.159,.055,.087,.057,lemon);
    oval(arm,0,.055,0,.267,.089,.24,gold);
    for(let j=-2;j<=2;j++)oval(arm,s*(.192-.021*Math.abs(j)),-.035,j*.075,.036,.096,.036,gold,-s*.12);
    const collar=node(body,s*.203,1.39,.318);collar.rotation.y=s*.32;
    outline(collar,[[-.17,.075],[.13,.074],[s*.048,-.11]],.025,0xfbf2c9);
  }
  const tie=node(body,0,1.329,.43);
  outline(tie,[[0,.094],[.058,.049],[.029,.002],[.046,-.105],[.004,-.147],[-.045,-.102],[-.029,.006],[-.059,.047]],.026,0x39422b);
  for(let i=0;i<3;i++){const g=node(body,.16+i*.12,1.23,.464-i*.034);g.rotation.y=.33;
    outline(g,[[-.046,.073],[.046,.073],[.04,-.036],[0,-.067],[-.04,-.036]],.017,[rose,pearl,0x3588c6][i]);
    if(i===2)oval(g,0,-.107,.015,.049,.06,.02,gold);else star(g,0,-.098,.03,.062);}
  tube(body,[[-.43,1.38,.28],[-.37,1.12,.415],[-.23,1.10,.464],[-.16,1.28,.46]],.024,gold);
  for(const y of [.96,1.17])oval(body,0,y,.478,.044,.044,.022,gold);
  head.position.set(0,1.91,.018);
  loft(head,[[-.52,.025,.04,0],[-.47,.41,.36,.042],[-.31,.62,.45,.052],[-.10,.67,.506,.025],[.18,.61,.48,0],[.40,.51,.404,0],[.50,.26,.25,0],[.52,.02,.02,0]],lemon);
  const bill=[[.33,.21,.045,-.07],[.43,.34,.098,-.115],[.57,.445,.103,-.165],[.70,.403,.080,-.18],[.80,.272,.055,-.17],[.86,.02,.015,-.15]];
  loft(head,bill.map(([z,w,d,y])=>[z,w*.92,d*.76,y-.09]),0xe76c1d,'z',.23);
  loft(head,bill.map(([z,w,d,y])=>[z,w*.988,d*.75,y-.052]),0x9b451d,'z',.23);
  loft(head,bill,orange,'z',.23);
  for(const s of [-1,1]){
    oval(head,s*.408,-.205,.235,.239,.202,.201,lemon);
    eye(head,s,.25,.091,.431,.175,0x1689ac,.31);
    oval(head,s*.26,.248,.437,.185,.061,.06,0x644126,s*.39);
    oval(head,s*.14,-.054,.511,.031,.012,.026,brass);
  }
  const cap=node(head,0,.338,-.01);cap.rotation.z=.055;
  oval(cap,0,.025,.196,.623,.069,.469,0x292d31);
  loft(cap,[[.03,.584,.484,0],[.073,.593,.488,0],[.16,.60,.51,-.01],[.235,.692,.55,-.027],[.36,.669,.515,-.04],[.445,.53,.410,-.045],[.486,.23,.19,-.04],[.49,.014,.02,0]],olive);
  band(cap,0,.133,0,.607,.511,.125,0xc63038);
  tube(cap,[[-.48,.094,.324],[-.30,.091,.451],[0,.089,.533],[.30,.091,.451],[.48,.094,.324]],.023,gold);
  star(cap,0,.292,.535,.101);
  for(const s of [-1,1])for(let j=0;j<5;j++)oval(cap,s*(.077+j*.034),.232+j*j*.006,.549-j*.012,.023,.047,.022,gold,-s*(.84-j*.10));
  // Varnished walking cane, planted by the commander's right foot in the neutral pose.
  const cane=node(r.arms[0],-.093,-.413,.121);r.cane=cane;
  band(cane,0,-.39,0,.045,.045,.83,0x8a4927,1.23);
  band(cane,0,-.792,0,.046,.046,.067,brass);
  band(cane,0,.033,0,.066,.066,.097,gold);oval(cane,0,.113,0,.089,.068,.085,brass);
  oval(cane,0,.143,0,.07,.05,.07,gold);
}
function king(r){
  const {body,head}=r;
  for(const z of [.36,-.49])for(const s of [-1,1])feet(r,s,z,.80,.75,false);
  oval(body,0,.94,-.135,.43,.37,.76,pearl);
  oval(body,0,1.10,.283,.411,.47,.43,pearl);
  for(const s of [-1,1])for(const [z,y,w] of [[-.56,.99,.11],[-.28,1.11,.083],[-.44,.86,.065],[.08,.96,.087]]){
    oval(body,s*(z<-.4?.328:.391),y,z,.058,w*.86,w,ink,s*.28);}
  const mantle=node(body,0,1.22,.16);r.mantle=mantle;mantle.rotation.x=.44;
  cape(mantle,.12,-.42,.353,.16,0xa72b46,0xf7bb56);
  band(body,0,1.35,.30,.350,.327,.10,0x743a54);
  oval(body,0,1.31,.628,.092,.107,.031,gold);oval(body,0,1.32,.658,.055,.065,.017,0xb12447);
  for(const s of [-1,1]){
    oval(body,s*.168,1.20,.605,.145,.20,.066,0xfff4de,-s*.34);
    for(let i=0;i<3;i++)oval(head,s*(.105+i*.033),-.064-(i%2)*.032,.538-i*.009,.010,.010,.008,0x806d65);
  }
  r.tail=node(body,0,1.01,-.72);
  tube(r.tail,[[0,0,0],[.016,.13,-.15],[.03,.25,-.29],[.055,.33,-.42]],.073,pearl);
  oval(r.tail,.055,.336,-.43,.068,.074,.106,ink).rotation.x=.68;
  head.position.set(0,1.61,.47);
  oval(head,0,.011,-.03,.478,.46,.41,pearl);
  for(const s of [-1,1]){
    const ear=node(head,s*.372,.19,-.07);r.ears.push(ear);
    oval(ear,s*.07,-.224,0,.145,.31,.129,s===1?ink:pearl,s*.22);
    oval(ear,s*.10,-.421,.006,.132,.151,.121,s===1?ink:pearl);
    if(s<0){oval(ear,-.12,-.29,.10,.066,.091,.031,ink);oval(ear,-.10,-.476,.088,.049,.045,.025,ink);}
    if(s===1)oval(head,.205,.11,.304,.162,.153,.073,ink);
    eye(head,s,.216,.092,.309,.137,0x975522,.39);
    oval(head,s*.236,.246,.279,.131,.034,.054,0x4b3933,s*.12);
    for(const [x,y,z,rx] of [[.341,-.13,.202,.066],[.39,-.016,.156,.043],[.104,.31,.22,.053]])oval(head,s*x,y,z,rx,rx*.78,rx*.66,ink);
  }
  r.jaw.position.set(0,-.147,.202);
  oval(r.jaw,0,-.059,.198,.217,.096,.219,0x593644);oval(r.jaw,0,-.048,.269,.146,.051,.158,0xf08a91);
  oval(head,-.097,-.055,.372,.175,.122,.202,0xfff4dc);oval(head,.097,-.055,.372,.175,.122,.202,0xfff4dc);
  oval(head,0,.029,.516,.133,.087,.096,ink);oval(head,-.038,.072,.576,.027,.013,.012,0x857978);
  for(const s of [-1,1])tip(head,s*.149,-.151,.461,.037,.094,pearl).rotation.z=Math.PI;
  const circlet=node(head,-.032,.015,-.082);circlet.rotation.z=.14;crown(circlet,.385,.272,rose);
}
function queen(r){
  const {body,head}=r;
  for(const s of [-1,1])feet(r,s,.012,.91,.86,true);
  oval(body,0,1.13,-.11,.323,.356,.50,pearl).rotation.x=.16;
  // The white mantle overlaps in layers as it would on a folded wing.
  for(let i=-2;i<=2;i++){
    const plume=feather(body,i*.079,1.16,-.36,.79-Math.abs(i)*.055,.09,i*.12,i%2?0xfffae9:0xd2e5e9);
    plume.rotation.x=-2.07;r.train.push(plume);}
  tube(body,[[0,1.17,.13],[0,1.40,.30],[0,1.62,.21],[0,1.79,.057],[0,1.97,.086],[0,2.09,.17]],.123,pearl);
  band(body,0,1.42,.282,.14,.146,.071,gold);
  oval(body,0,1.389,.418,.061,.087,.027,jade);
  head.position.set(0,2.075,.188);
  oval(head,0,0,0,.295,.270,.30,pearl);
  loft(head,[[.18,.11,.060,-.02],[.35,.118,.070,-.026],[.56,.09,.046,-.04],[.76,.048,.028,-.05],[.90,.004,.004,-.067]],0xe79c31,'z');
  for(const s of [-1,1]){
    eye(head,s,.157,.056,.225,.106,0x2f8582,.38);
    tube(head,[[s*.077,.135,.257],[s*.166,.156,.232],[s*.23,.145,.174],[s*.265,.174,.144]],.021,0x4f4760);
    const wing=node(body,s*.236,1.37,-.035);r.arms.push(wing);
    const wrist=node(wing,s*.24,-.076,-.11);r.wrists.push(wrist);
    oval(wing,s*.108,-.023,-.095,.205,.136,.258,0xfffae9,-s*.22);
    for(let j=0;j<7;j++){
      const flight=feather(wrist,s*.024*j,-.018,-.016*j,.80-j*.042,.099,-s*(2.51-j*.146),[0xfaf5e4,0xfafcf3,0xd4efed,0xeef7ec,0xaedcda,0xfff9e9,0x84b9c5][j]);
      flight.rotation.x=-.68-j*.093;
    }
    for(let j=0;j<4;j++){
      const covert=feather(wing,s*(.10+.035*j),-.004,.022-j*.05,.44-j*.022,.077,-s*(2.70-j*.21),j%2?0xfbf9ed:0xc0e3df);
      covert.rotation.x=-.64;}
    oval(wing,s*.065,.078,.101,.071,.082,.055,gold);oval(wing,s*.076,.09,.145,.044,.051,.026,jade);
    const crest=feather(head,s*.094,.18,-.157,.52,.05,-s*.33,pearl);crest.rotation.x=-1.21;
  }
  band(head,0,.198,-.023,.231,.207,.042,gold);
  for(let i=-1;i<=1;i++){
    const quill=feather(head,i*.077,.19,-.106,.39-Math.abs(i)*.058,.046,-i*.42,i?0xb3dbda:pearl);quill.rotation.x=-.62;
  }
  const tiara=node(head,0,.204,.168);
  outline(tiara,[[-.17,.034],[-.09,.068],[0,.196],[.09,.068],[.17,.034],[0,-.035]],.024,gold);
  oval(tiara,0,.078,.042,.042,.067,.019,jade);
}
function build(kind){
  const root=new T.Group(),body=node(root),head=node(body);
  const r={root,body,head,jaw:node(head),legs:[],arms:[],wrists:[],train:[],ears:[],kind};
  if(kind==='colonel')colonel(r);else if(kind==='king')king(r);else queen(r);
  r.eyes=head.children.filter(child=>child.name==='eye');r.headOrigin=head.position.clone();return r;
}
// Ease into each pose, overlap the recovery of the head, ears and flight feathers.
function ease(a,b,x){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}
function pulse(t,a,peak,end){return ease(a,peak,t)*(1-ease(peak,end,t));}
function pose(r,col,dir){
  const {body,head,jaw,arms,legs,kind}=r,king=kind==='king',queen=kind==='queen';
  const walkFrame=col>=33&&col<=40?2*(col-33)+1:col>=4&&col<12?2*(col-4):-1;
  const idleFrame=col>=41&&col<=44?2*(col-41)+1:col<4?2*col:-1;
  const walking=walkFrame>=0, idle=idleFrame>=0, death=col>=16&&col<21;
  const hit=col>=12&&col<16||col>=21&&col<=32;
  const q=hit?(col<16?col-12:col-17)/15:0;
  const phase=walking?walkFrame*Math.PI/8:idleFrame*Math.PI/4;
  const gait=walking?Math.sin(phase):0, breath=idle?Math.sin(phase):0;
  const gather=hit?pulse(q,0,.235,.48):0, strike=hit?pulse(q,.23,.46,.74):0, settle=hit?pulse(q,.58,.73,1):0;
  const follow=hit?pulse(q,.33,.56,.91):0;
  body.rotation.set(gait*.033,0,gait*.043);
  const squash=king?.13:.087;
  body.scale.set(1+squash*gather-.04*strike,1-squash*gather+.059*strike,1+squash*gather+.071*strike);
  body.position.set(0,walking?.041*Math.sin(phase*2):breath*.016,0);
  head.position.copy(r.headOrigin);head.rotation.set(breath*.026-gait*.043,breath*.056,-gait*.038);
  for(const eye of r.eyes) eye.scale.y=1-(hit?.20*gather:idle&&idleFrame===6?.40:0);
  arms.forEach((a,i)=>a.rotation.set(gait*(i?-.36:.36),0,0));
  legs.forEach(({thigh,shin,foot,s,z})=>{
    const p=phase+(s<0?Math.PI:0)+(king&&z<0?Math.PI+.35:0);
    const step=walking?Math.sin(p):0,lift=walking?Math.max(0,Math.cos(p)):0;
    thigh.rotation.set(step*(queen?.40:.51)-gather*.26,0,0);
    shin.rotation.x=lift*.44+gather*.56; foot.rotation.x=-.72*(thigh.rotation.x+shin.rotation.x);
  });
  if(kind==='colonel'){
    body.rotation.y=-.49*gather+.59*strike+.16*follow-.14*settle;
    body.rotation.x=-.12*gather+.24*strike-.06*settle;body.position.z=-.13*gather+.36*strike+.13*follow;
    head.rotation.y=-.54*body.rotation.y;head.rotation.x=.11*gather-.19*follow;
    const pitch=-.09-gait*.25-1.93*gather-1.33*strike-.46*follow;
    arms[0].rotation.set(pitch,-.20*gather+.39*strike,-.49*gather-.15*strike);
    // The wooden tip describes an arc from above the shoulder to the attack point.
    r.cane.rotation.set(-.12-gather*2.44-strike*1.13-follow*.25-pitch,0,-.10+.19*gather);
    arms[1].rotation.x+=.78*gather-.49*strike;
    if(col>=45){const t=(col-45)/7, salute=ease(0,.42,t)*(1-ease(.61,1,t));
      arms[1].rotation.set(-1.0*salute,0,2.29*salute);head.rotation.z=-.13*salute;}
  } else if(king){
    body.position.y+=-.17*gather+.19*strike-.075*settle;
    body.position.z=-.16*gather+.45*strike+.15*follow;
    body.rotation.x=.22*gather-.28*strike+.12*settle;
    head.position.z+=.15*strike;head.rotation.x=-.34*gather+.22*follow;
    jaw.rotation.x=.13+.94*gather+.51*strike-.14*follow+.024*breath;
    for(const {thigh,shin,z} of legs){
      thigh.rotation.x+=z>0?-.96*strike+.3*settle:1.03*strike;
      shin.rotation.x+=z>0?.48*gather:.30*follow;
    }
    r.ears.forEach((e,i)=>{e.rotation.set(.73*follow+.12*gait,0,(i?1:-1)*(.46*strike+.23*follow+.10*gait));});
    r.tail.rotation.set(-.29*follow,.34*gait+.21*breath+.62*gather-.36*follow,0);
    r.mantle.rotation.x=.44+.23*follow+.12*gait;
    if(col>=53){
      const q=(col-53)/7, lift=ease(0,.30,q)*(1-ease(.72,1,q));
      const side=Math.sin(Math.PI*(1-dir)/4)<0?1:-1;
      r.root.rotation.y-=side*Math.PI*.5*lift;
      body.rotation.z=side*.065*lift;
      head.rotation.y=side*.46*lift;
      r.tail.rotation.x=-.28*lift;
      for(const {thigh,shin,foot,s,z} of legs){
        if(z<0 && s===side){
          thigh.rotation.set(.23*lift,0,side*1.48*lift);
          shin.rotation.x=.81*lift;
          foot.rotation.x=-.39*lift;
        }
      }
    }
  } else {
    // Starting pose is the feather release; the raid plays its lifting poses before firing.
    const spread=hit?1-ease(.09,.82,q):0;
    const wrist=hit?1-ease(.21,.96,q):0;
    body.rotation.y=-.37*spread+.09*settle;head.rotation.y=.42*spread;
    body.position.y+=.10*spread; head.position.z+=.055*spread;
    arms.forEach((a,i)=>{const s=i?1:-1;a.rotation.set(-.13-s*.51*spread,-s*.30*spread,s*(.09+1.06*spread)+gait*.10);});
    r.wrists.forEach((w,i)=>w.rotation.set(-.07-.26*wrist+.055*breath,0,(i?1:-1)*(.42*wrist-.12*settle)));
    r.train.forEach((f,i)=>f.rotation.x=-2.07+.08*gait+.19*follow+.023*i*breath);
  }
  if(death){const t=ease(0,1,(col-16)/4);body.position.set(.38*t,.44*t,0);body.rotation.z=1.34*t;head.rotation.z=.22*t;}
}
export function makeStudio(canvas){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(), rig={};
  scene.add(new T.HemisphereLight(0xfff6e1,0xb4a9b8,1.22));
  for(const [x,y,z,color,power] of [[-4,7,5,0xffe4c5,2.62],[4,3,2,0xdaedff,.88],[1,5,-4,0xfff1c4,3.0]]){
    const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);
    if(x<0){l.castShadow=true;l.shadow.mapSize.set(1024,1024);
      Object.assign(l.shadow.camera,{left:-2.25,right:2.25,top:2.35,bottom:-2.15,near:.1,far:18});
      l.shadow.normalBias=.021;l.shadow.bias=-.00035;l.target.position.set(0,1,0);scene.add(l.target);}
  }
  for(const k of ['colonel','king','queen']) {rig[k]=build(k);scene.add(rig[k].root);}
  const camera=new T.OrthographicCamera();
  return function render(kind,dir,col,portrait=false){
    const w=portrait?320:360,h=portrait?320:384;
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
    const height=portrait?(kind==='king'?2.02:2.17):(kind==='colonel'?5.42:5.05);
    camera.top=height/2;camera.bottom=-height/2;camera.right=height*w/h/2;camera.left=-camera.right;
    const target=portrait?(kind==='queen'?1.88:kind==='king'?1.37:1.79):1.17;
    camera.position.set(0,target+(portrait?1.8:3.35),7);camera.lookAt(0,target,0);camera.updateProjectionMatrix();
    Object.entries(rig).forEach(([key,r])=>r.root.visible=key===kind);
    const r=rig[kind];r.root.rotation.y=portrait?(kind==='queen'?.74:kind==='king'?.59:.39):Math.PI*(1-dir)/4;
    pose(r,col,dir);renderer.render(scene,camera);
    if(kind==='king' && col===56){
      const side=Math.sin(Math.PI*(1-dir)/4)<0?1:-1;
      const source=r.body.localToWorld(new T.Vector3(side*.29,.73,-.33)).project(camera);
      return [Math.round(90*(1+source.x)-10),Math.round(96*(1-source.y)-20)];
    }
  };
}
