/* Standalone QA staging extension. Not included in production builds.
   Art uses a generated original Duck Clans atlas, plus the existing animated
   duck, equipment and gun frames. No modification to legacy blueprints. */
(function () {
  'use strict';
  if (!window.DUCK_ISLAND_CONNECTED_STAGE) throw Error('Fusion is staging-only');
  var atlasFile='fusion_chassis.webp', tile=256, counts={poses:0,hits:0,evictions:0,preview:0,towers:0}, cache=new Map(), bytes=0, MAX_BYTES=24*1024*1024;
  var moveCell={60:0,61:1,62:4,63:2,64:3,65:6,66:5,67:7,68:4,69:2};
  var moveSize={60:130,61:132,62:139,63:146,64:155,65:160,66:151,67:131,68:132,69:159};
  function shellFor(a){var m=kitMoves(a);return m.find(function(i){return i>=65&&i<=67;})||m.find(kitSwims)||m[0]||0;}
  function atlas(){return img(atlasFile);}
  function drawCell(g,id,x,y,w,h,flip,front){
    var im=atlas();if(!ready(im))return false;
    var sy=Math.floor(id/3)*tile,sx=id%3*tile,cut=front?Math.floor(tile*.55):0;
    g.save();g.translate(x,y);if(flip)g.scale(-1,1);
    g.drawImage(im,sx,sy+cut,tile,tile-cut,-w/2,-h+cut*h/tile,w,h*(tile-cut)/tile);
    g.restore();return true;
  }
  var oldReady=modelReady,oldPaint=paintMaker,oldBattle=battleMaker;
  modelReady=function(a,tower){return oldReady(a,tower)&&(!(tower||shellFor(a))||ready(atlas()));};
  // All pose frames/parts retain the precise original animation direction.
  // Chassis is a stylized mirrored two-direction 2.5D undercarriage; the
  // original head, gun and mobility gear still use their eight directions.
  function silhouette(a,index){
    var m=shellFor(a),air=m>=65&&m<=67,dir=Math.floor(index/21),w=moveSize[m]||136;
    return {m:m,w:w,h:w*(m===64||m===65||m===66?.82:1),flip:dir<=1||dir>=6,y:25,scale:air?.79:.83,lift:air?31:m===61?43:35};
  }
  function fusedPaint(g,a,index,x,y,k){
    var m=shellFor(a);if(!m||!ready(atlas()))return oldPaint(g,a,index,x,y,k);
    var p=silhouette(a,index),X=x,Y=y-p.lift*k,K=k*p.scale,behind=a[3]>=40&&Math.floor(index/21)>3&&Math.floor(index/21)<7;
    drawCell(g,moveCell[m],x,y+p.y*k,p.w*k,p.h*k,p.flip,false);
    if(behind)framePart(g,false,a[3],index,X,Y,K);
    framePart(g,false,0,index,X,Y,K,a[4]);
    framePart(g,false,a[0],index,X,Y,K);
    framePart(g,false,a[2],index,X,Y,K);
    framePart(g,false,a[1],index,X,Y,K);
    // Front lip wraps over the feet, physically seating the duck in the hull.
    drawCell(g,moveCell[m],x,y+p.y*k,p.w*k,p.h*k,p.flip,true);
    if(!behind)framePart(g,false,a[3],index,X,Y,K);
    kitMoves(a).forEach(function(i){
      // Keep the functional rotor, umbrella, balloon and diving gear visible.
      // Wheeled hulls/oars/springs are integrated into the new chassis itself.
      if(i>=65&&i<=68)framePart(g,false,i,index,X,Y,K);
      else if(i!==m){framePart(g,false,i,index,x,y-2*k,k*.48);}
    });
    counts.preview++;
  }
  paintMaker=fusedPaint;
  function bounds(a,index,p){
    var x=-p.w/2-3,y=p.y-p.h-3,r=p.w/2+3,b=p.y+3,j=index*6;
    [0].concat(a.slice(0,4),kitMoves(a)).forEach(function(id){
      var m=MAKER_FRAMES[id];if(!m||!m[j+2])return;
      // Conservative original-frame union, including smaller secondary gear.
      x=Math.min(x,m[j+4]*p.scale-4,m[j+4]*.48-4);y=Math.min(y,m[j+5]*p.scale-p.lift-4,m[j+5]*.48-6);
      r=Math.max(r,(m[j+4]+m[j+2])*p.scale+4,(m[j+4]+m[j+2])*.48+4);
      b=Math.max(b,(m[j+5]+m[j+3])*p.scale-p.lift+4,(m[j+5]+m[j+3])*.48+4);
    });
    return {x:Math.floor(x),y:Math.floor(y),w:Math.ceil(r)-Math.floor(x),h:Math.ceil(b)-Math.floor(y)};
  }
  // Crowd LOD: the same source art and exact direction/animation pose, with
  // half-size raster only at battle overview. Higher zoom retains full detail.
  function poseRasterScale(){return typeof R!=='undefined'&&R&&R.bodyPerfCandidate&&!R.online&&screen==='raid'&&cam.s<=40?.5:1;}
  battleMaker=function(a,index,k){
    if(!shellFor(a))return oldBattle(a,index,k);
    var raster=poseRasterScale(),key=a.join(':')+'|'+index+'|'+raster,cell=cache.get(key);
    if(cell){cache.delete(key);cache.set(key,cell);counts.hits++;}
    else {
      if(!modelReady(a,false))return oldBattle(a,index,k);
      var p=silhouette(a,index),b=bounds(a,index,p),c=document.createElement('canvas');
      c.width=Math.ceil(b.w*raster);c.height=Math.ceil(b.h*raster);
      var g=c.getContext('2d');g.setTransform(c.width/b.w,0,0,c.height/b.h,0,0);
      fusedPaint(g,a,index,-b.x,-b.y,1);
      cell={img:c,x:b.x,y:b.y,w:b.w,h:b.h,cost:c.width*c.height*4};counts.poses++;
      while(cache.size&&(bytes+cell.cost>MAX_BYTES||cache.size>=(raster<1?640:240))){
        var first=cache.keys().next().value;bytes-=cache.get(first).cost;cache.delete(first);counts.evictions++;
      }
      cache.set(key,cell);bytes+=cell.cost;
      if(raster<1)counts.compactPoses=(counts.compactPoses||0)+1;
    }
    ctx.drawImage(cell.img,cell.x*k,cell.y*k,cell.w*k,cell.h*k);
  };
  // Different hull proportions for multi-gun designs; preserve all mounts,
  // direction frames, death artwork and original advanced extra/foot parts.
  var oldForge=paintForge;
  paintForge=function(g,a,x,y,k,angle,since,dead,clock){
    if(dead||!ready(atlas()))return oldForge.apply(this,arguments);
    framePart(g,true,forgeBase(a),a[0]*6+a[1],x,y,k);
    var n=kitGuns(a).length;
    drawCell(g,8,x,y+143*k,(n>2?380:320)*k,(n>2?318:270)*k,false,false);
    if(a.length===8)[a[7],a[6]].forEach(function(id){if(id)framePart(g,true,dressSheet(a),id<60?id-50:id-51,x,y,k);});
    function gun(socket){
      var id=a[2+socket],late=since-socket*45,rec=late<0?0:Math.max(0,1-late/240),at=forgeGun(a,angle,socket,rec);
      framePart(g,true,id,at.dir,x+at.x*k,y+at.y*k,k*at.k*(1+rec*.05));
    }
    function pair(p,q){if(Math.cos(angle)<0)gun(q);gun(p);if(Math.cos(angle)>=0)gun(q);}
    if(n===1)gun(0);else if(n===2)pair(0,1);else{if(n===3)gun(2);else pair(2,3);gun(0);gun(1);}
    counts.towers++;
  };
  var oldKitFiles=kitFiles;kitFiles=function(a,tower){var f=oldKitFiles(a,tower);if(tower||shellFor(a))f.push(atlasFile);return f;};
  atlas();

  // Separate additive mounts for ordinary defense towers. Only used in this
  // disconnected lab. The legacy b.kit array and its combat behavior are untouched.
  var tiers=[{hq:5,forge:1,tower:5,share:.12,cost:.18,h:2},{hq:8,forge:4,tower:8,share:.10,cost:.24,h:6},{hq:11,forge:7,tower:11,share:.08,cost:.32,h:12},{hq:14,forge:10,tower:14,share:.05,cost:.40,h:24}];
  var tr=kitText,oldTurret=drawTurret,oldSelection=selectBuilding,oldTick=turretTick,oldHomeTick=homeTick;
  function isPlain(b){return b&&B[b.k]&&B[b.k].kind==='defense'&&b.k!=='mortar'&&!b.kit&&b.lv>0;}
  function mounted(b){return isPlain(b)&&b.fusionMounts&&b.fusionMounts.v===1&&Array.isArray(b.fusionMounts.guns)?b.fusionMounts.guns.slice(0,2):[];}
  function weight(guns){return guns.length+Number(guns.indexOf(46)>=0);}
  function available(b,hq,forge){return isPlain(b)?Math.min(2,tiers.filter(function(t){return hq>=t.hq&&forge>=t.forge&&b.lv>=t.tower;}).length):0;}
  function valid(b,guns,hq,forge){return isPlain(b)&&Array.isArray(guns)&&guns.length===new Set(guns).size&&guns.every(function(i){return TOWER_GUNS.indexOf(i)>=0&&KIT_NEED[i]<=forge;})&&weight(guns)<=available(b,hq,forge);}
  function jarUsed(b){return D.buildings.some(function(o){return o!==b&&(mounted(o).indexOf(46)>=0||o.kit&&kitGuns(o.kit).indexOf(46)>=0||o.fusionMounts&&o.fusionMounts.pending&&o.fusionMounts.pending.id===46);});}
  function quote(b,id){
    var guns=mounted(b),n=weight(guns),h=hqLv(),f=stationLevel('forge',D.buildings),w=id===46?2:1;
    if(!isPlain(b)||b.up||b.fusionMounts&&b.fusionMounts.pending||!valid(b,guns.concat(id),h,f)||id===46&&jarUsed(b))return null;
    var cost=0,hours=0;for(var i=n;i<n+w;i++){cost+=Math.ceil(HONEY_LIMIT[Math.min(15,h)]*tiers[i].cost);hours+=tiers[i].h;}
    return {price:cost,ms:hours*3600000,id:id,slot:n};
  }
  function install(b,id){
    if(screen!=='home'||D.buildings.indexOf(b)<0)return false;
    var q=quote(b,id);if(!q||!canPay('honey',q.price))return false;
    var old=b.fusionMounts,before=D.res.honey;
    b.fusionMounts={v:1,guns:mounted(b).slice(),pending:{id:id,price:q.price,start:now(),until:now()+q.ms}};
    D.res.honey-=q.price;
    if(!writeSave()){D.res.honey=before;if(old)b.fusionMounts=old;else delete b.fusionMounts;return false;}
    dirty=true;hud();return true;
  }
  function complete(t){
    var changes=[];
    D.buildings.forEach(function(b){
      var rec=b.fusionMounts,p=rec&&rec.pending;
      if(p&&p.until<=t&&valid(b,rec.guns.concat(p.id),hqLv(),stationLevel('forge',D.buildings))){
        changes.push([b,rec]);b.fusionMounts={v:1,guns:rec.guns.concat(p.id)};
      }
    });
    if(changes.length&&!writeSave()){changes.forEach(function(e){e[0].fusionMounts=e[1];});return false;}
    if(changes.length)dirty=true;return true;
  }
  homeTick=function(){oldHomeTick.apply(this,arguments);if(screen==='home'&&D)complete(now());};
  function socket(i,angle){
    var dir=((Math.round(angle*8/Math.PI)%16)+16)%16,positions=[[-.77,-.72],[.77,-.72],[-.48,-1.35],[.48,-1.35]];
    return {x:positions[i][0],y:positions[i][1],dir:(dir+14)%16};
  }
  function foundation(g,b,p,s,guns){if(guns.length&&ready(atlas()))drawCell(g,8,p.x,p.y+s*.76,s*(guns.length>2?3.1:2.65),s*2.18,false,false);}
  function extraGuns(g,b,p,s,guns){
    var angle=(b.aim==null?.785:b.aim+Math.PI/4);
    guns.forEach(function(id,i){var at=socket(i,angle);if(ready(partImage(true,id)))framePart(g,true,id,at.dir,p.x+at.x*s,p.y+at.y*s,s*FORGE_SCALE*.48);});
  }
  drawTurret=function(b,c,dead,atHome){
    var guns=mounted(b);
    if(!guns.length||dead)return oldTurret.apply(this,arguments);
    var p=toScreen(c.x,c.y),s=cam.s;
    foundation(ctx,b,p,s,guns);oldTurret.apply(this,arguments);extraGuns(ctx,b,p,s,guns);counts.towers++;
  };
  function paintPreview(canvas0,b,guns){
    var g=canvas0.getContext('2d'),c=center(b),priorCtx=ctx,prior={x:cam.x,y:cam.y,s:cam.s,w:view.w,h:view.h},s=82;
    g.clearRect(0,0,canvas0.width,canvas0.height);
    // Use the game's actual drawTurret on the preview canvas, not a mock image.
    try{
      ctx=g;view.w=canvas0.width;view.h=canvas0.height;cam.s=s;cam.x=-(c.x-c.y)*H*s;cam.y=canvas0.height*.19-(c.x+c.y)*H*ISO*s;
      var p=toScreen(c.x,c.y);foundation(g,b,p,s,guns);
      oldTurret(Object.assign({},b,{aim:.785}),c,false,true);extraGuns(g,b,p,s,guns);
    }finally{ctx=priorCtx;Object.assign(cam,{x:prior.x,y:prior.y,s:prior.s});view.w=prior.w;view.h=prior.h;}
  }
  function mountSheet(b){
    var owner=D,chosen=null;
    openSheet(tr('เสริมอาวุธป้อม','Defense fusion')+' · '+buildingName(b),function(body){
      body.id='fusion-mount-sheet';body.style.cssText='display:grid;grid-template-columns:minmax(155px, 37%) 1fr;gap:10px;padding:10px;overflow:auto;';
      var left=h('div'),right=h('div'),cv=document.createElement('canvas'),desc=h('div'),details=h('div'),row=h('div');cv.width=380;cv.height=310;cv.style.cssText='width:100%;max-height:42vh;object-fit:contain;background:#d6eacb;border-radius:14px';
      left.append(cv,desc,details);body.append(left,right);
      row.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;max-height:44vh;overflow:auto';right.append(row);
      var action=h('button','btn green');action.dataset.fusionInstall='1';right.append(action);
      var label=h('b');right.prepend(label);
      function draw(){
        if(!body.isConnected||owner!==D)return;
        var guns=mounted(b),q=chosen==null?null:quote(b,chosen),pending=b.fusionMounts&&b.fusionMounts.pending,show=guns.concat(q?[chosen]:pending?[pending.id]:[]);
        paintPreview(cv,b,show);
        desc.textContent=tr('อาวุธเดิม + ','Original + ')+guns.length+' / '+available(b,hqLv(),stationLevel('forge',D.buildings))+tr(' อาวุธเสริม',' mounts');
        details.textContent=pending?tr('กำลังวิจัย · ','Researching · ')+kitName(pending.id)+' · '+clock(Math.max(0,pending.until-now())):guns.map(kitName).join(' · ');
        label.textContent=tr('เลือกอาวุธเพิ่มเติม','Choose an additional weapon');
        action.disabled=!q;action.textContent=q?tr('วิจัยและติดตั้ง 🍯 ','Research & install 🍯 ')+fmt(q.price)+' · '+clock(q.ms):tr('เลือกอาวุธที่ปลดล็อก','Choose an unlocked weapon');
        row.querySelectorAll('button').forEach(function(btn){btn.classList.toggle('green',Number(btn.dataset.fusionPart)===chosen);});
      }
      TOWER_GUNS.forEach(function(id){
        var button=h('button','btn');button.dataset.fusionPart=id;button.style.cssText='display:flex;flex-direction:column;min-width:0;padding:4px;font-size:12px';button.disabled=!quote(b,id);
        var cv0=document.createElement('canvas');cv0.width=100;cv0.height=76;cv0.style.cssText='width:100%;height:62px;object-fit:contain';button.append(cv0,h('span','',kitName(id)));if(button.disabled)button.append(h('small','',mounted(b).includes(id)?'✓':'🔒'));
        button.onclick=function(){chosen=id;draw();};row.append(button);
        (function icon(){if(!button.isConnected)return;if(ready(partImage(true,id))){var g=cv0.getContext('2d'),m=FORGE_FRAMES[id],j=15*6,k=Math.min(85/m[j+2],65/m[j+3]);g.drawImage(partImage(true,id),m[j],m[j+1],m[j+2],m[j+3],(100-m[j+2]*k)/2,(76-m[j+3]*k)/2,m[j+2]*k,m[j+3]*k);}else setTimeout(icon,90);})();
      });
      action.onclick=function(){if(owner!==D||!quote(b,chosen))return;if(install(b,chosen)){closeSheet();selectBuilding(b);mountSheet(b);}};
      draw();var ticker=setInterval(function(){if(!body.isConnected||owner!==D){clearInterval(ticker);return;}draw();},250);
    });
  }
  selectBuilding=function(b){
    oldSelection.apply(this,arguments);
    if(!isPlain(b)||!stationLevel('forge',D.buildings))return;
    var row=$('panel').querySelector('.p-row');if(!row)return;
    var button=h('button','btn gold',tr('⚙ ผสมป้อม','⚙ Fuse defense')+' · '+mounted(b).length+'/'+available(b,hqLv(),stationLevel('forge',D.buildings)));
    button.dataset.fusionOpen='1';button.onclick=function(){mountSheet(b);};row.append(button);
  };
  // Mounts are deliberately ignored in online matches. Isolated trial or
  // defense drill only; a future protocol and authoritative replay are mandatory.
  var rawCat=catBase;
  catBase=function(n){
    var base=rawCat(n);
    if(FIELD_DRILL)base.buildings.forEach(function(b){var old=D.buildings.find(function(o){return o.id===b.id;});if(old&&mounted(old).length)b.fusionMounts={v:1,guns:mounted(old).slice()};});
    return base;
  };
  function mountEligible(id,t,b,c){
    if(t.dead||t.side!=='duck'||t.under||t.invis>(R.now||battleClock()))return false;
    if(flies(t)&&id!==3&&id!==29)return false;
    var d2=(t.x-c.x)**2+(t.y-c.y)**2,range=id===46?12.5:Math.max(4.5,Math.min(9,B[b.k].range));
    return d2<=range*range&&(id!==46||d2>=3.6*3.6);
  }
  function shootMount(b,target,id,i,power){
    var c=center(b),p=socket(i,Math.atan2(target.y-c.y,target.x-c.x)+Math.PI/4),amount=power*kitForce(id,true),n=KIT_SHOTS[id]||1;
    for(var j=0;j<n;j++){
      shoot(b,target,'pebble',amount,0,KIT_SPEED[id]||11,c.x,c.y,1.45);var shot=R.shots[R.shots.length-1];
      shot.paintX=p.x;shot.paintY=p.y+1.45*ZUP;kitShotSetup(shot,id,j);
    }
    var stat=R.fusionShots||(R.fusionShots={});stat[id]=(stat[id]||0)+1;
  }
  turretTick=function(b,dt){
    oldTick.apply(this,arguments);
    if(!R||R.online||!(R.drill||R.fusionTrial)||b.dead||b.frozenUntil>R.aidClock||b.ice>0)return;
    var guns=mounted(b);if(!guns.length)return;
    b.fusionDelay=(b.fusionDelay||0)-dt;if(b.fusionDelay>0)return;
    var i=b.fusionCursor||0,id=guns[i],c=center(b),best=Infinity,target=null;
    var pool=R.ducks||R.troops;if(typeof nearbyRaidDucks==='function')pool=nearbyRaidDucks(pool,c.x,c.y,id===46?12.5:9);pool.forEach(function(t){if(mountEligible(id,t,b,c)){var d=(t.x-c.x)**2+(t.y-c.y)**2;if(d<best){best=d;target=t;}}});
    b.fusionCursor=(i+1)%guns.length;b.fusionDelay=target?1.8:.25;
    if(!target)return;
    // Nominal DPS budget with conservative splash divisor. Not a balanced
    // server-approved model. Every additional weapon fires its real kit effect.
    var d=B[b.k],budget=grow(d.dmg,b.lv,1.17)/d.rate*tiers[i].share*1.8*guns.length,
        power=budget/(Math.max(.01,kitForce(id,true))*(KIT_SHOTS[id]||1)*12);
    shootMount(b,target,id,i,power);
  };
  window.FusionLab={stats:function(){return Object.assign({atlas:ready(atlas()),cacheSize:cache.size,cacheBytes:bytes},counts);},complete:complete,quote:quote,valid:valid,mounted:mounted,mountSheet:mountSheet,
    // Explicit isolated QA fixture; does not modify home data.
    attachTrial:function(){
      if(!R||R.online||screen!=='raid')throw Error('Only offline QA raid');
      var guns=TOWER_GUNS.slice(),towers=R.buildings.filter(isPlain);
      if(towers.length<14)throw Error('Insufficient trial defenses');
      // Mount all 26 weapons on eligible fixtures, never alter original weapon.
      var order=guns.filter(function(id){return id!==46;});order.splice(22,0,46);
      var at=0;
      for(var i=0;i<towers.length&&at<order.length;i++){
        var b=towers[i],a=[];while(at<order.length&&weight(a.concat(order[at]))<=2)a.push(order[at++]);
        b.fusionMounts={v:1,guns:a};
      }
      if(at!==order.length)throw Error('Weapon coverage incomplete');
      R.fusionTrial=true;return towers.filter(function(b){return mounted(b).length;}).map(function(b){return {id:b.id,k:b.k,guns:mounted(b).slice()};});
    }
  };
})();
