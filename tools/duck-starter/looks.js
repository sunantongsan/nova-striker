// ---- src/0672-starter-looks.js ----
// Pictures, shots and prices of the starter weapons (client only).
Object.assign(KIT_COLOR,{90:'#ff4b61',91:'#ffc450',92:'#cfe9ff'});
Object.assign(TOY_SIZE,{90:.55,91:.75,92:1.05});
Object.assign(KIT_SFX,{90:'cracker',91:'twang',92:'swing'});
Object.assign(MAKER_FRAMES,/*FRAMES*/{});
Object.assign(TOY_TEXT,{
  90:['ปืนเมล็ดแตงโม','Melon seed gun','พ่นเมล็ดรัว 4 เม็ด เป้าล้มแล้วยิงตัวถัดไป','Spits 4 seeds, then finds the next target'],
  91:['ตะเกียบบิน','Flying chopsticks','ยิงตะเกียบทีละคู่ เป้าล้มแล้วพุ่งต่อ','Fires a pair, then flies on to the next target'],
  92:['ส้อมยักษ์','Giant fork','ขว้างส้อมหมุน โดนเป้าข้างเคียงอีก 3','A spinning throw that also hits 3 neighbours']});
// The first designs used to cost 80,000 honey and an hour or more. Parts of level 6 and up keep their price.
[2000,8000,25000,60000,130000,250000].forEach(function(v,i){DESIGN_PRICE[i]=v;});
[1,5,15,45,120,200].forEach(function(v,i){DESIGN_MIN[i]=v;});
B.studio.cost=20000;
kitSlot=(function(raw){return function(i){return i>=90?3:raw(i);};})(kitSlot);
makerSheet=(function(raw){return function(i){return i>=90?90:raw(i);};})(makerSheet);
kitTip=(function(raw){return function(i){return i>=90?kitText(TOY_TEXT[i][2],TOY_TEXT[i][3]):raw(i);};})(kitTip);
kitArt=(function(raw){return function(g,id,x,y,w,paint){
  if(!(id>=90))return raw(g,id,x,y,w,paint);
  var im=img('kit_starter.webp');if(ready(im))g.drawImage(im,(id-90)*208,0,208,176,x-w/2,y-w*.423,w,w*.846);
};})(kitArt);
function starterShot(g,id,z){   // pointing right, z = size in pixels
  g.lineCap=g.lineJoin='round';
  if(id===90){
    g.fillStyle='#fff';g.beginPath();g.ellipse(0,0,z*1.45,z*.95,0,0,7);g.fill();
    g.fillStyle='#2a1710';g.beginPath();g.moveTo(z*1.25,0);g.quadraticCurveTo(0,-z*1.1,-z*1.05,0);g.quadraticCurveTo(0,z*1.1,z*1.25,0);g.fill();
    g.fillStyle='#ffffffb0';g.beginPath();g.ellipse(-z*.25,-z*.25,z*.32,z*.14,-.3,0,7);g.fill();
  }else if(id===91){
    [-.42,.42].forEach(function(o){
      g.strokeStyle='#5b2a12';g.lineWidth=z*.72;g.beginPath();g.moveTo(-z*3.4,o*z*1.5);g.lineTo(z*3.4,o*z*.7);g.stroke();
      g.strokeStyle='#f0b862';g.lineWidth=z*.42;g.stroke();
      g.strokeStyle='#e8323c';g.lineWidth=z*.5;g.beginPath();g.moveTo(-z*3.3,o*z*1.5);g.lineTo(-z*1.9,o*z*1.34);g.stroke();
    });
  }else{
    [['#2c3a55',z*.34],['',0]].forEach(function(c,i){
      g.strokeStyle=i?'#8c4a1c':c[0];g.lineWidth=z*.42+c[1];g.beginPath();g.moveTo(-z*3.6,0);g.lineTo(z*.6,0);g.stroke();
      g.strokeStyle=i?'#e3eefb':c[0];g.lineWidth=z*.36+c[1];
      g.beginPath();g.moveTo(z*.7,-z*1.3);g.lineTo(z*.7,z*1.3);for(var k=0;k<4;k++){var y=(-1.3+k*2.6/3)*z;g.moveTo(z*.7,y);g.lineTo(z*2.7,y);}g.stroke();
    });
    g.fillStyle='#ffc83d';g.beginPath();g.arc(-z*3.6,0,z*.5,0,7);g.fill();
  }
}
kitBeam=(function(raw){return function(g,id,x,y,X,Y,size,fade,progress,s){
  if(!(id>=90))return raw(g,id,x,y,X,Y,size,fade,progress,s);
  var dx=X-x,dy=Y-y,d=Math.hypot(dx,dy);if(d<.1)return;
  var a=Math.atan2(dy,dx),z=size*(id===90?.62:id===91?.62:.95),trail=Math.min(d,size*(id===90?4:7));
  g.save();g.globalAlpha*=fade;g.lineCap='round';
  if(progress!=null&&progress<.22)toyStar(g,x,y,size*(1.8+progress*9),KIT_COLOR[id]);
  g.strokeStyle=id===90?'rgba(255,75,97,.55)':'rgba(255,255,255,.55)';g.lineWidth=z*(id===92?1.3:.8);
  g.beginPath();g.moveTo(X-Math.cos(a)*trail,Y-Math.sin(a)*trail);g.lineTo(X,Y);g.stroke();
  g.translate(X,Y);g.rotate(id===92?a+(progress||0)*Math.PI*4:a);starterShot(g,id,z);g.restore();
};})(kitBeam);
kitBurst=(function(raw){return function(g,id,x,y,r,q,n,big){
  if(!(id>=90))return raw(g,id,x,y,r,q,n,big);
  if(!(q>=0&&q<1))return;
  var i,a,hot=1-q,out=1-hot*hot;g.save();g.globalAlpha*=Math.min(1,hot*1.6);g.translate(x,y);g.lineCap='round';
  if(q<.45)toyStar(g,0,0,r*(1.2-q),id===90?'#ff6a78':id===91?'#ffd84a':'#e3f2ff');
  if(id===90){
    g.fillStyle='#ff4b61';for(i=0;i<7;i++){a=i*.9+n;g.beginPath();g.arc(Math.cos(a)*r*out*1.2,Math.sin(a)*r*out*.9,r*.2*hot+1,0,7);g.fill();}
    g.fillStyle='#2a1710';for(i=0;i<5;i++){a=i*1.26+.4+n;g.beginPath();g.ellipse(Math.cos(a)*r*out*1.5,Math.sin(a)*r*out*1.1,r*.13,r*.08,a,0,7);g.fill();}
  }else{
    var lines=id===91?2:4;g.strokeStyle='#fff';g.lineWidth=Math.max(1,r*.2*hot);
    for(i=0;i<lines;i++){var o=(i-(lines-1)/2)*r*.42;g.beginPath();g.moveTo(-r*1.1*out+o,-r*1.0*out);g.lineTo(r*1.1*out+o,r*1.0*out);g.stroke();}
    g.strokeStyle=KIT_COLOR[id];g.lineWidth=Math.max(1,r*.12*hot);g.beginPath();g.ellipse(0,0,r*(.4+out),r*(.3+out*.75),0,0,7);g.stroke();
  }
  g.restore();
};})(kitBurst);
// ---------- the same weapons in the hands of ordinary troops ----------
Object.assign(ARM_TEXT,{seed:TOY_TEXT[90],sticks:TOY_TEXT[91],bigfork:TOY_TEXT[92]});
Object.keys(U).forEach(function(k){if(U[k].gun)ATK_KIND[k]='launch';});
// Weapon frames share the grip of the original duck model; riders, flyers and animals hold it a little elsewhere (sheet pixels, size).
var HELD_AT={pig:[0,-38,1.12],kite:[4,-44,1.12],fan:[8,-16,1.15],egret:[-12,-8,.95],dog:[-16,-18,.9],prop:[-8,-8,.95],plane:[-16,-4,.75],balloon:[-30,-14,.95],giant:[4,-2,1.2],pot:[4,-2,1.2]};
function drawHeldGun(g,kind,index,k){
  var u=U[kind],at=HELD_AT[u.art]||[0,0,1.12];framePart(g,false,u.gun,index,at[0]*k,at[1]*k,k*at[2]);
}
function heldShot(g,id,x,y,X,Y,f){ // the practice yard
  for(var j=0;j<(KIT_SHOTS[id]||1);j++){var q=f*1.35-j*.12;if(q<=0||q>=1)continue;kitBeam(g,id,x,y,x+(X-x)*q,y+(Y-y)*q-Math.sin(q*Math.PI)*20,8,1,q,null);}
}
sauceBadge=(function(raw){return function(card,k,set){
  raw(card,k,set);var id=U[armedKind(k,set)].gun;if(!id||!card)return;
  var b=h('i','gun-badge');b.style.backgroundPosition=(id-90)*50+'% 50%';card.appendChild(b);
};})(sauceBadge);
raidPreload=(function(raw){return function(){raw();if(R.arms&&Object.keys(R.arms).some(function(k){return U[armedKind(k,R.arms)].gun;}))img('maker_90.webp');};})(raidPreload);
(function(){var c=document.createElement('style');c.textContent='.gun-badge{position:absolute;left:3%;bottom:26%;width:36%;aspect-ratio:208/176;background:url(assets/kit_starter.webp) 0 50%/300% 100% no-repeat;filter:drop-shadow(0 1px 2px #000a);pointer-events:none;z-index:2}';document.head.append(c);})();

