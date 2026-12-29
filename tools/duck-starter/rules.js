// ---- src/0671-starter-rules.js ----
// Starter weapons and level-0 parts. This text is shared word for word by both game bundles and the raid server,
// so a replay always gives the same result. A design made only of level-0 parts needs no workshop.
var STARTER_GUNS=[90,91,92];
DUCK_GUNS=STARTER_GUNS.concat(DUCK_GUNS);
Object.assign(KIT_NEED,{90:0,91:0,92:0,10:0,11:0,30:0,13:0,14:0,33:0,16:0});
Object.assign(KIT_POWER,{90:.27,91:.58,92:1.05});
Object.assign(KIT_SHOTS,{90:4,91:2});
Object.assign(KIT_SPEED,{90:22,91:20,92:13});
Object.assign(KIT_ARC,{90:.12,91:.4,92:.7});
kitShotSetup=(function(raw){return function(shot,id,j){
  raw(shot,id,j);
  if(id===90&&j)shot.t=-j*.09;
  if(id===91&&j)shot.t=-j*.16;
};})(kitShotSetup);
kitImpact=(function(raw){return function(s,scene,applyHit){
  if(!(s.kit>=90))return raw(s,scene,applyHit);
  scene=scene||R;
  var t=s.target,id=s.kit;if(!t)return;
  var at=t.k?center(t):t,list=s.from.k?scene.ducks:scene.buildings.concat(scene.cats);
  function hit(o,m){
    if(o.dead)return;
    var p=o.k?center(o):o;
    if(scene.fx.length<128)scene.fx.push({t:'kit',id:id,big:0,n:s.n||0,x:p.x,y:p.y,sx:at.x,sy:at.y,life:.4,max:.4});
    (applyHit||damage)(o,s.dmg*m,s.from);
  }
  function near(radius,each){
    for(var i=0;i<list.length;i++){var o=list[i];if(o===t||o.dead||o.under||o.invis>scene.now)continue;
      var p=o.k?center(o):o,d=(p.x-at.x)*(p.x-at.x)+(p.y-at.y)*(p.y-at.y);if(d<=radius*radius)each(o,d);}
  }
  if(id===92){var left=3;hit(t,1);near(1.8,function(o){if(left-->0)hit(o,.4);});return;}
  if(!t.dead){hit(t,1);return;}
  var next=null,gap=1e9;near(2.4,function(o,d){if(d<gap){gap=d;next=o;}});   // the rest of a burst finds the nearest one
  if(next)hit(next,1);
};})(kitImpact);
// The starter weapons also fit the ordinary troops, at the arming desk. The duck keeps its body, health, speed and habits
// (digging, summoning, flying) and shoots from a distance, for about the damage it had.
var HELD_GUNS={seed:{gun:90,icon:'🍉',price:6000,min:3},sticks:{gun:91,icon:'🥢',price:8000,min:5},bigfork:{gun:92,icon:'🔱',price:10000,min:8}};
Object.keys(U).filter(canArm).forEach(function(k){
  var u=U[k],far=u.range>=2,rate=Math.max(1.2,Math.min(2.2,u.rate)),dps=u.hit==='blast'?8*u.space:u.dmg/u.rate;
  WEAPONS[k]=WEAPONS[k]||{};
  Object.keys(HELD_GUNS).forEach(function(i){
    var q=HELD_GUNS[i],unit=k+'_'+i;
    WEAPONS[k][i]={icon:q.icon,need:1,price:q.price,min:q.min,unit:unit};
    U[unit]=Object.assign({},u,{key:unit,gun:q.gun,hidden:true,hit:'shot',shot:undefined,splash:0,rate:rate,range:Math.max(4,u.range),
      dmg:Math.round(dps*rate*(far?1.05:.8)/(KIT_POWER[q.gun]*(KIT_SHOTS[q.gun]||1))*10)/10});
  });
});
attack=(function(raw){return function(t,target,u){
  var id=t.side==='duck'&&U[t.kind]&&U[t.kind].gun;if(!id)return raw(t,target,u);
  R.makers[t.kind]={p:[0,0,0,id],s:{delay:u.rate,power:1}};   // the volley of a designed duck, for this one shot
  try{return raw(t,target,u);}finally{delete R.makers[t.kind];}
};})(attack);
