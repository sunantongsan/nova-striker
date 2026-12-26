// Private testing branch only: the game itself renders synthetic local state in phone viewports.
const fs=require('node:fs');
const out='patch-dist/qa-duck';
fs.cpSync('features/duck-base',out,{recursive:true});
const index=fs.readFileSync(out+'/index.html','utf8');
const script=`<script>
(function fixture(){
if(!window.duckReady)return setTimeout(fixture,50);
RAID_SERVER.enabled=false;
if(OPENING)openBase(OPENING);
D.tut='done';D.name='QA Duck';D.res.honey=4500;D.res.coin=10000;D.builders=7;
D.buildings.find(b=>b.k==='hq').lv=6;
for(const k of ['honeypump','honeyjar','camp','barracks','lab','slingshot','boxtower']){
  const limit=maxCount(k,6);
  while(count(k)<limit)D.buildings.push({id:D.next++,k,x:35+count(k),y:35+Object.keys(B).indexOf(k)%8,lv:1});
}
if(POP_OPEN)popClose();tutTick();buildNews(true);closeSheet();hud();
document.getElementById('duck-checkin-shortcut').dataset.dailyState=new URLSearchParams(location.search).get('state')||'ready';
document.getElementById('duck-community-shortcut').querySelector('small').textContent='ร่วมสร้างเกม';
})();
</script>`;
fs.writeFileSync(out+'/index.html',index.replace('<head>','<head><script>localStorage.setItem("duck.language","th");</script>').replace('</body>',script+'</body>'));
fs.writeFileSync(out+'/phones.html','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{background:#eee;margin:8px;font:14px system-ui}iframe{border:0;display:block;margin:7px 0 18px}</style><b>844 × 390</b><iframe src="index.html" width="844" height="390"></iframe><b>640 × 320</b><iframe src="index.html?state=claimed" width="640" height="320"></iframe>');
