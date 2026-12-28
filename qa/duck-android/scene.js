// TEST ONLY. Use the actual game globals, renderer, raid loop and UI.
(function(){
 window.QA={
  setup(){
   if(!window.duckReady||typeof D!=='object')throw Error('Game not ready');
   D.name='QA isolated'; D.tut='done';
   if(typeof tutHide==='function')tutHide(); if(typeof closeSheet==='function')closeSheet();
   D.buildings.find(b=>b.k==='hq').lv=15;
   for(const [i,k] of ['studio','forge'].entries()){
    if(!D.buildings.find(b=>b.k===k)) D.buildings.push({id:D.next++,k,x:39+i*4,y:39,lv:11});
   }
   D.res.honey=100000000;D.res.coin=100000;
   screen='home';dirty=true;
   return {screen, factory:D.buildings.filter(b=>['studio','forge'].includes(b.k)), hq:hqLv()};
  },
  open(k){
   const current=document.querySelector('#ndlab');if(current){current.querySelector('.exit').click();}
   kitLab(D.buildings.find(b=>b.k===k));return !!document.querySelector('#ndlab');
  },
  icons(){
   const el=document.querySelector('#ndlab');
   const cards=el?[...el.querySelectorAll('.parts [data-part]')]:[];
   return {visible:!!el, cards:cards.length, painted:cards.filter(b=>{const c=b.querySelector('canvas');if(!c)return false;const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=3;i<a.length;i+=4)if(a[i])return true;return false;}).length,atlases:Object.fromEntries(['kit_classic_icons.webp','kit_household_icons.webp','kit_inventions_icons.webp'].map(n=>[n,!!ready(img(n))])),body:el?.innerText.slice(0,300)};
  },
  fight(kind,count){
   const dialog=document.querySelector('#ndlab');if(dialog)dialog.querySelector('.exit').click();
   D.army={[kind]:count};
   if(typeof screen!=='undefined'&&screen!=='home')throw Error('Expected fresh home: '+screen);
   if(!U[kind])throw Error('Unknown troop '+kind);
   enterRaid(15);R.pick=kind;
   const h=R.headquarters;let pts=[];
   for(let r=4;r<24&&pts.length<12;r++)for(let k=0;k<24&&pts.length<12;k++){
    const x=h.x+Math.cos(k*Math.PI/12)*r,y=h.y+Math.sin(k*Math.PI/12)*r;
    if(canDeploy(x,y))pts.push([x,y]);
   }
   if(!pts.length)throw Error('No deployment cells');
   for(let i=0;i<count;i++){R.pick=kind; if(!deploy(...pts[i%pts.length]))throw Error('Deployment failed at '+i);}
   window.qaBattle=R; window.qaFrames=[];let last=performance.now();let start=last;
   function observe(t){window.qaFrames.push(t-last);last=t;if(t-start<45000)requestAnimationFrame(observe);}requestAnimationFrame(observe);
   return this.status();
  },
  status(){const r=window.qaBattle||R;const ds=r.buildings;return {screen, deployed:r.deployed, living:r.troops.filter(t=>t.side==='duck'&&!t.dead).length,cats:r.troops.filter(t=>t.side==='cat'&&!t.dead).length, damage:Math.round(ds.reduce((s,b)=>s+b.max-b.hp,0)),destroyed:ds.filter(b=>b.dead).length, buildings:ds.length, shots:r.shots.length,over:r.over, pct:r.pct||0,stars:r.stars||0,time:r.time,frames:window.qaFrames?.length||0,frameP95:(()=>{let a=(window.qaFrames||[]).slice().sort((a,b)=>a-b);return a[Math.floor(a.length*.95)]||0;})()};}
 };
})();
