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
  const m = new T.Mesh(geometry,material(color)); p.add(m); m.position.set(x,y,z); return m;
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
  const g=node(p,s*x,y,z); g.rotation.y=s*angle;
  oval(g,0,0,0,size*.83,size,size*.38,ink);
  oval(g,0,-size*.035,size*.29,size*.65,size*.80,size*.26,pearl);
  oval(g,-s*.008,-size*.08,size*.51,size*.46,size*.59,size*.17,iris);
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
  const f=outline(g,[[0,0],[-width*.72,length*.30],[-width,length*.58],[-width*.58,length*.78],[0,length],[width*.52,length*.84],[width*.9,length*.53],[width*.64,length*.24]],.025,color);
  f.rotation.y=.16;
  tube(g,[[0,.03,.044],[0,length*.46,.057],[0,length*.88,.04]],.012,pearl);
  return g;
}
function duckBill(head) {
  oval(head,0,-.13,.44,.355,.106,.32,0xb45130);
  oval(head,0,-.16,.46,.334,.074,.287,orange);
  oval(head,0,-.075,.49,.383,.105,.32,0xffaf38);
  for(const s of [-1,1]) oval(head,s*.12,-.002,.57,.024,.012,.035,brass);
}
function build(kind) {
  const root=new T.Group(), body=node(root), head=node(body), jaw=node(head), arms=[],legs=[],ears=[];
  let weapon;
  const dog=kind==='king', queen=kind==='queen';
  for(const s of [-1,1]){
    const g=node(root,s*(dog?.31:.26),queen?.73:.49,.02); legs.push(g);
    oval(g,0,-.19,0,queen?.065:.14,queen?.46:.25,queen?.066:.145,queen?0x554b6d:(dog?pearl:navy));
    if(!queen) band(g,0,-.24,.01,.145,.15,.075,dog?brass:gold);
    oval(g,0,queen?-.66:-.38,.095,queen?.103:.19,.112,queen?.20:.257,queen?brass:dog?pearl:0x543c3b);
    if(!queen)for(let i=-1;i<=1;i++)oval(g,i*.082,-.396,.245,.056,.052,.09,dog?0xdbcbb4:brass);
  }
  if(kind==='colonel'){
    oval(body,0,.97,0,.54,.57,.44,navy);
    oval(body,0,1.03,.065,.50,.51,.43,ocean);
    band(body,0,.78,0,.522,.445,.115,navy);
    oval(body,0,.78,.439,.10,.073,.026,gold);
    for(const s of [-1,1]) {
      const a=node(body,s*.46,1.24,.02); arms.push(a);
      oval(a,s*.05,-.17,0,.188,.29,.21,ocean,-s*.19);
      oval(a,s*.05,-.355,.03,.145,.12,.17,0xffd762);
      oval(a,s*.035,.003,0,.238,.106,.23,gold);
      for(let i=-1;i<=1;i++) oval(a,s*.19,-.071,i*.085,.035,.079,.031,brass);
      for(let i=0;i<3;i++)oval(body,s*.17,.93+i*.155,.467,.033,.034,.022,gold);
    }
    tube(body,[[-.34,1.36,.29],[-.08,1.16,.52],[.33,.86,.39]],.053,0xef7561);
    for (const side of [-1,1]) {
      const collar=node(body,side*.15,1.33,.364);
      collar.rotation.y=side*.42;
      outline(collar,[[-.11,.036],[.10,.036],[side*.054,-.115]],.027,navy);
      tube(head,[[side*.14,.408,.432],[side*.24,.421,.39],[side*.34,.455,.327]],.022,gold);
    }
    for(let i=0;i<2;i++) {
      const badge=node(body,-.245+i*.088,1.176,.437);
      outline(badge,[[-.033,.055],[.033,.055],[.031,-.027],[0,-.052],[-.031,-.027]],.015,i?0x46c8d1:rose);
      oval(badge,0,-.065,.012,.039,.043,.022,gold);
    }
    head.position.set(0,1.72,.014);oval(head,0,0,0,.525,.478,.455,0xffdf76);duckBill(head);
    for(const s of [-1,1]){
      eye(head,s,.22,.09,.396,.131,0x694829,.24);
      oval(head,s*.24,.235,.377,.132,.037,.062,navy,-s*.17);
    }
    oval(head,0,.296,.15,.55,.079,.456,navy);
    band(head,0,.37,-.01,.485,.425,.156,navy,1.09);band(head,0,.341,-.01,.5,.438,.051,gold);
    oval(head,-.023,.458,-.035,.571,.173,.498,ocean,-.065);
    oval(head,0,.429,.444,.108,.111,.037,brass); tip(head,0,.442,.477,.067,.126,gold,4);
    // A curved cutlass with a fuller, different bevels on the cutting edge and spine.
    const hand=node(arms[0],-.08,-.34,.12); weapon=hand;hand.rotation.x=.40;hand.rotation.z=.25;hand.scale.y=1.17;
    band(hand,0,.095,0,.05,.051,.27,ink);oval(hand,0,-.05,0,.076,.07,.069,gold);
    tube(hand,[[-.10,.23,0],[-.18,.18,0],[-.15,.02,0],[-.06,-.046,0],[0,-.05,0]],.032,gold);
    oval(hand,0,.235,0,.158,.05,.082,gold);
    outline(hand,[[-.06,.26],[-.087,.68],[-.135,.91],[-.25,1.09],[-.09,1.015],[.035,.86],[.085,.64],[.078,.27]],.038,0xc3eff4);
    tube(hand,[[.028,.29,.057],[.034,.61,.06],[-.034,.858,.057],[-.173,1.007,.054]],.017,0x5d9cad);
  } else if(dog){
    oval(body,0,1.05,0,.59,.59,.45,pearl);
    cape(body,1.43,.40,.44,.24,rose,gold);
    oval(body,0,1.11,.075,.53,.38,.438,0x42577c);
    for(const s of [-1,1]){
      const a=node(body,s*.495,1.27,.08); arms.push(a);
      oval(a,s*.045,-.19,.04,.166,.27,.17,pearl);
      oval(a,s*.06,-.34,.11,.19,.15,.2,pearl);
      oval(a,s*.126,-.2,.162,.066,.09,.03,ink);
      oval(a,s*.029,.005,0,.238,.14,.26,brass);
      oval(a,s*.03,.044,.022,.225,.114,.248,gold);
    }
    for(const side of [-1,1]) {
      tube(body,[[side*.38,1.36,.325],[side*.27,1.23,.472],[side*.075,1.18,.509]],.028,gold);
      for(let i=0;i<3;i++)oval(body,side*(.34+i*.049),.91+i*.10,.30-i*.044,.052,.072,.042,ink);
    }
    band(body,0,1.44,0,.528,.433,.127,plum);oval(body,0,1.39,.454,.134,.154,.054,gold);
    oval(body,0,1.39,.509,.066,.084,.024,rose);
    head.position.set(0,1.84,.045);oval(head,0,0,0,.535,.487,.445,pearl);
    for(const s of [-1,1]){
      const ear=node(head,s*.425,.185,-.01);ears.push(ear);
      oval(ear,s*.085,-.16,0,.168,.31,.155,s===1?ink:pearl,s*.24);
      if(s===-1){oval(ear,-.20,-.16,.06,.063,.095,.063,ink);oval(ear,-.11,-.31,.10,.064,.06,.033,ink);}
      if(s===1)oval(head,.247,.09,.342,.186,.171,.096,ink,-.2);
      eye(head,s,.212,.083,.392,.13,0x945927,.24);
      oval(head,s*.225,.228,.358,.120,.041,.065,ink,-s*.26);
      oval(head,s*.36,-.13,.28,.076,.065,.066,ink);
    }
    oval(head,-.13,.285,.261,.083,.074,.078,ink);
    jaw.position.set(0,-.139,.245);oval(jaw,0,-.114,.172,.264,.116,.217,ink);
    oval(jaw,0,-.104,.226,.178,.073,.17,0xef8d93);
    oval(head,-.112,-.082,.426,.207,.144,.207,pearl);
    oval(head,.112,-.082,.426,.207,.144,.207,pearl);
    oval(head,0,.012,.559,.143,.085,.095,ink);
    for(const s of [-1,1]){const tooth=tip(head,s*.178,-.205,.519,.048,.135,0xfffffa);tooth.rotation.z=Math.PI;}
    crown(head,.424,.318,rose);
  } else {
    oval(body,0,1.12,-.06,.36,.45,.385,pearl);
    cape(body,1.30,.46,.315,.24,0x5e69b4,0xa3ede3);
    tube(body,[[0,1.18,.16],[0,1.4,.30],[0,1.64,.18],[0,1.81,.025],[0,1.99,.065]],.146,pearl);
    band(body,0,1.34,.22,.184,.17,.09,gold);
    oval(body,0,1.31,.386,.065,.10,.03,jade);
    for(let i=-2;i<=2;i++){
      const tail=feather(body,i*.08,1.10,-.29,.84-Math.abs(i)*.06,.102,i*.18,i%2?lilac:pearl);
      tail.rotation.x=-2.30;
    }
    head.position.set(0,2.03,.098); oval(head,0,0,0,.346,.307,.351,pearl);
    const beak=tip(head,0,-.053,.488,.146,.64,orange,12);beak.rotation.x=Math.PI/2;beak.scale.z=.66;
    for(const s of [-1,1]){
      eye(head,s,.170,.052,.269,.106,0x278b91,.41);
      tube(head,[[s*.094,.135,.32],[s*.184,.163,.287],[s*.273,.151,.203]],.026,0x444465);
      const a=node(body,s*.266,1.33,0); arms.push(a);
      oval(a,s*.082,-.14,.016,.166,.26,.20,jade,-s*.20);
      for(let j=0;j<5;j++){
        const plume=feather(a,s*(.06+j*.016),-.13,.055-j*.042,.72-j*.054,.095,-s*(2.80-j*.171),[pearl,0xadede2,0x4ab6c4,0x6793d4,lilac][j]);
        plume.rotation.x=-.25-j*.08;
      }
      oval(a,s*.09,.01,.075,.164,.085,.185,gold);
    }
    for(let i=-1;i<=1;i++){
      const plume=feather(head,i*.079,.23,-.11,.39-Math.abs(i)*.045,.062,-i*.25,i?0x85d9d7:pearl);plume.rotation.x=-.62;
    }
    band(head,0,.216,0,.252,.242,.065,gold);
    for (const s of [-1,1]) {
      const petal=feather(head,s*.13,.225,.097,.24,.046,-s*.62,0x7de2cf);
      petal.rotation.x=-.18;
    }
    const tiara=node(head,0,.211,.207);
    outline(tiara,[[-.186,.048],[-.10,.081],[0,.221],[.10,.081],[.186,.048],[0,-.038]],.031,gold);
    oval(tiara,0,.085,.052,.049,.072,.024,jade);
    for (let i=0;i<3;i++){
      const jewel=feather(body,0,1.28,.39,.205,.060,(i-1)*.63+Math.PI,i===1?jade:aqua);
      jewel.rotation.x=.07;
    }
  }
  return {root,body,head,jaw,arms,legs,ears,weapon,kind};
}

const strikeColumns=[12,13,14,15,21,22,23,24];
function pose(r,col){
  const {body,head,jaw,arms,legs,ears,kind}=r;
  const queen=kind==='queen', king=kind==='king';
  const walking=col>=4&&col<12, idle=col<4, falling=col>=16&&col<21;
  const a=strikeColumns.indexOf(col),phase=walking?(col-4)*Math.PI/4:col*Math.PI/2;
  const step=walking?Math.sin(phase):0, breath=idle?Math.sin(phase):0;
  body.position.set(0,walking?.052*Math.abs(step):breath*.018,0);
  body.rotation.set(walking?.045:0,0,step*.035);
  head.rotation.set(breath*.023,breath*.065,-step*.035);
  jaw.rotation.x=0;
  if (r.weapon) r.weapon.rotation.x=.40;
  arms.forEach((arm,i)=>arm.rotation.set(step*(i?-.36:.36),0,(i?-1:1)*(queen?.16:0)));
  legs.forEach((leg,i)=>leg.rotation.x=step*(i?.54:-.54));
  ears.forEach((e,i)=>e.rotation.z=(i?1:-1)*Math.abs(step)*.19);
  if(a>=0 && kind==='colonel'){
    const raise=[.15,.8,1,.18,-.24,-.12,0,.08][a];
    const swing=[0,-.25,-.48,.74,1,.82,.35,.08][a];
    body.rotation.y=-.43*raise+.68*swing;
    body.rotation.x=-.22*raise+.25*swing;
    const armPitch=-.25-1.75*raise-1.18*swing;
    arms[0].rotation.set(armPitch,-.12+.18*swing,-.48*raise+.09*swing);
    r.weapon.rotation.x=.40-.98*raise+1.26*swing-armPitch;
    arms[1].rotation.x=.60*raise-.61*swing;
    head.rotation.y=-body.rotation.y*.72;body.position.z=.15*swing;
  } else if(a>=0 && king){
    const load=[.12,.8,1,.02,0,.09,.28,.10][a], pounce=[0,0,.08,.9,1,.66,.22,.02][a];
    body.position.set(0,-.25*load+.12*pounce,-.15*load+.41*pounce);
    body.rotation.x=-.16*load+.33*pounce;head.rotation.x=-.32*load-.13*pounce;
    jaw.rotation.x=[.30,.62,1.02,.83,.05,.09,.19,.08][a];
    arms.forEach(arm=>arm.rotation.x=.36*load-1.06*pounce);
    legs.forEach(leg=>leg.rotation.x=-.60*load+.56*pounce);
    ears.forEach((e,i)=>{e.rotation.z=(i?1:-1)*(.16*load+.62*pounce);e.rotation.x=.75*pounce;});
  } else if(a>=0 && queen){
    const fan=[1,.98,.88,.74,.48,.28,.13,.03][a];
    body.rotation.y=-fan*.37;head.rotation.y=fan*.36;head.rotation.x=-fan*.15;
    body.position.y=fan*.085;
    arms[0].rotation.set(-1.06*fan,.53*fan,-1.24*fan);
    arms[1].rotation.set(.13*fan,-.44*fan,1.46*fan);
  } else if(col>=25){
    const salute=[.28,1,1,.44][col-25];
    arms[1].rotation.set(-.95*salute,0,2.22*salute);
    head.rotation.z=-.12*salute;
  } else if(falling){
    const t=(col-16)/4;
    body.position.set(0,.48*t,0); body.rotation.z=1.39*t;
    body.position.x=.50*t;
    legs.forEach((leg,i)=>leg.rotation.z=(i?-.2:.35)*t);
    head.rotation.z=.20*t;
  }
  if(!king||a<0) ears.forEach(e=>e.rotation.x=0);
}
export function makeStudio(canvas){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(), rig={};
  scene.add(new T.HemisphereLight(0xfff6df,0xb7afcc,1.62));
  for(const [x,y,z,color,power] of [[-4,7,5,0xffe2ba,2.65],[4,3,2,0xc5eaff,1.02],[1,5,-4,0xffe9b4,2.1]]){
    const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);
  }
  for(const k of ['colonel','king','queen']) {rig[k]=build(k);scene.add(rig[k].root);}
  const camera=new T.OrthographicCamera();
  return function render(kind,dir,col,portrait=false){
    const w=portrait?320:360,h=portrait?320:384;
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
    const height=portrait?(kind==='queen'?1.94:2.09):(kind==='colonel'?5.18:4.70);
    camera.top=height/2;camera.bottom=-height/2;camera.right=height*w/h/2;camera.left=-camera.right;
    const target=portrait?(kind==='queen'?1.89:1.68):1.15;
    camera.position.set(0,target+(portrait?1.8:3.35),7);camera.lookAt(0,target,0);camera.updateProjectionMatrix();
    Object.entries(rig).forEach(([key,r])=>r.root.visible=key===kind);
    const r=rig[kind];r.root.rotation.y=portrait?(kind==='queen'?.69:.40):Math.PI*(1-dir)/4;
    pose(r,col);renderer.render(scene,camera);
  };
}
