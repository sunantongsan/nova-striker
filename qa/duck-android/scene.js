// TEST ONLY. Use the actual game globals, renderer, raid loop and UI.
(function(){
 window.QA={
  dismissNotice(){
   // Click the existing game's "Later" button, not a fake UI or screenshot edit.
   const b=[...document.querySelectorAll('button')].find(b=>['Later','ไว้ก่อน'].includes(b.textContent.trim())&&b.getBoundingClientRect().width>0);
   if(b)b.click();
   delete D.mapNews;delete D.jarNews;D.landSeen=true;writeSave();
   if(typeof POP_OPEN!=='undefined'&&POP_OPEN)popClose();
  },
  setup(){
   if(!window.duckReady||typeof D!=='object')throw Error('Game not ready');
   D.name='QA isolated'; D.tut='done'; delete D.mapNews; delete D.jarNews; D.landSeen=true; if(typeof popClose==='function')popClose();
   if(typeof tutHide==='function')tutHide(); if(typeof closeSheet==='function')closeSheet();
   D.buildings.find(b=>b.k==='hq').lv=15;
   for(const [i,k] of ['studio','forge'].entries()){
    if(!D.buildings.find(b=>b.k===k)) D.buildings.push({id:D.next++,k,x:39+i*4,y:39,lv:11});
   }
   D.res.honey=100000000;D.res.coin=100000;
   screen='home';dirty=true; if(typeof popClose==='function')popClose();
   return {screen, factory:D.buildings.filter(b=>['studio','forge'].includes(b.k)), hq:hqLv()};
  },
  open(k){
   const current=document.querySelector('#ndlab');if(current){current.querySelector('.exit').click();}
   kitLab(D.buildings.find(b=>b.k===k));return !!document.querySelector('#ndlab');
  },
  icons(){
   if(typeof POP_OPEN!=='undefined'&&POP_OPEN)popClose();
   const el=document.querySelector('#ndlab');
   const cards=el?[...el.querySelectorAll('.parts [data-part]')]:[];
   const bounds=el?el.getBoundingClientRect():{width:0,height:0};const cardBounds=cards[0]?.getBoundingClientRect();
   return {viewportCoverage:Math.min(bounds.width/innerWidth,bounds.height/innerHeight),cardArea:cardBounds?cardBounds.width*cardBounds.height:0,visible:!!el, cards:cards.length, painted:cards.filter(b=>{const c=b.querySelector('canvas');if(!c)return false;const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=3;i<a.length;i+=4)if(a[i])return true;return false;}).length,atlases:Object.fromEntries(['kit_classic_icons.webp','kit_household_icons.webp','kit_inventions_icons.webp'].map(n=>[n,!!ready(img(n))])),body:el?.innerText.slice(0,300)};
  },
  fight(kind,count){
   const dialog=document.querySelector('#ndlab');if(dialog)dialog.querySelector('.exit').click();if(typeof popClose==='function')popClose();
   D.army={[kind]:count};
   if(typeof screen!=='undefined'&&screen!=='home')throw Error('Expected fresh home: '+screen);
   if(!U[kind])throw Error('Unknown troop '+kind);
   enterRaid(15);R.pick=kind;
   const h=R.headquarters;let pts=[];
   for(let r=4;r<24&&pts.length<12;r++)for(let k=0;k<24&&pts.length<12;k++){
    const x=h.x+Math.cos(k*Math.PI/12)*r,y=h.y+Math.sin(k*Math.PI/12)*r;
    if(canDeploy(x,y))pts.push([x,y]);
   }
   if(!pts.length){for(let y=.5;y<MAP;y++)for(let x=.5;x<MAP;x++)if(canDeploy(x,y))pts.push([x,y]);pts.sort((a,b)=>Math.hypot(a[0]-h.x,a[1]-h.y)-Math.hypot(b[0]-h.x,b[1]-h.y));pts=pts.slice(0,12);}
   if(!pts.length)throw Error('No deployment cells');
   for(let i=0;i<count;i++){R.pick=kind; if(!deploy(...pts[i%pts.length]))throw Error('Deployment failed at '+i);}
   window.qaBattle=R; window.qaFrames=[];let last=performance.now();let start=last;
   function observe(t){window.qaFrames.push(t-last);last=t;if(t-start<45000)requestAnimationFrame(observe);}requestAnimationFrame(observe);
   return this.status();
  },
  async war(){
   if(screen!=='home')throw Error('War must start at home');
   localStorage.setItem(SAVE_KEY+'.raid-device','01'.repeat(32));
   sentRevision=layoutRevision;
   const key=SAVE_KEY+'.island-connected-stage.v1';
   if(localStorage.getItem(key))throw Error('War journal is not fresh');
   window.qaWarBefore=JSON.stringify({army:D.army,res:D.res,medals:D.medals,stars:D.stars});
   window.qaWarClient=DuckIslandConnected.create({call:(n,p)=>raidCall(n,p),storage:localStorage,key,nonce:()=>crypto.randomUUID()});
   const st=await qaWarClient.state();if(st.war.status!=='active'||!st.war.eligible)throw Error('Invalid war fixture '+JSON.stringify(st.war));
   const ticket=await qaWarClient.mutate('islandWarStart',{army:{fork:40}});
   const j=qaWarClient.journal().battle;
   enterRaid(0,{...ticket.battle,localDeadline:j.deadline});
   window.qaBattle=R;
   if(R.ally.length!==20)throw Error('Expected 20 allies '+R.ally.length);
   const x=71.5,y=9.5;
   if(!deployAlly(x,y))throw Error('Alliance deployment failed');
   for(let i=0;i<40;i++){R.pick='fork';if(!deploy(x,y))throw Error('War troop deployment failed '+i);}
   return {deployed:R.deployed,allies:R.ally.length,events:R.events.length,stats:this.status()};
  },
  async warResult(){
    const j=qaWarClient.journal();
    if(j.battle){if(!R.over)return null;try{await qaWarClient.finish();}catch(e){return null;}}
    const r=qaWarClient.journal().result;
    if(r&&Number.isInteger(r.points))return {result:r,normalSaveUnchanged:qaWarBefore===JSON.stringify({army:D.army,res:D.res,medals:D.medals,stars:D.stars})};
    return null;
  },
  status(){const r=window.qaBattle||R;const ds=r.buildings;return {screen, deployed:r.deployed, living:r.troops.filter(t=>t.side==='duck'&&!t.dead).length,cats:r.troops.filter(t=>t.side==='cat'&&!t.dead).length, damage:Math.round(ds.reduce((s,b)=>s+b.max-b.hp,0)),destroyed:ds.filter(b=>b.dead).length, buildings:ds.length, shots:r.shots.length,over:r.over, pct:r.pct||0,stars:r.stars||0,time:r.time,frames:window.qaFrames?.length||0,frameP95:(()=>{let a=(window.qaFrames||[]).slice().sort((a,b)=>a-b);return a[Math.floor(a.length*.95)]||0;})()};}
 };
})();
