const assert=require('assert/strict'),fs=require('fs');
const invite=require('../api/duck-invite.js'), now=Date.now;
Date.now=()=>Date.parse('2026-12-20T00:00Z');
for(const lang of Object.keys(require('../localization/duck-invite.json'))){
 let html;invite({query:{lang,code:'ABCDEF123456'}},{status(){return this},setHeader(){},send:s=>html=s});
 const u=new URL(html.match(/<a href="([^"]+)"/)[1].replaceAll('&amp;','&'));
 assert.equal(u.searchParams.get('referrer'),'duck_invite=ABCDEF123456')
}
Date.now=now;
const vm=require('node:vm');
for (const mode of ['guest','google','old','offline','linked','other','cancel','double','return','lost','late','error','dismiss','slow','prompt']){
 const el=()=>({dataset:{},classList:{contains:()=>false,add(){}},append(...items){for(const item of items)if(item.id)buttons[item.id]=item},style:{},querySelector:()=>el(),hasAttribute:()=>false,focus(){},setAttribute(){},addEventListener(k,v){this[k]=v},showModal(){this.open=true},close(){this.open=false}});
 const buttons={},els={},get=id=>els[id]??=el(), owner=['linked','other'].includes(mode)?'uid':'guest',calls=[],timers=new Map(),storage={getItem(){return null},setItem(){},removeItem(){}};
 let i=0,uid=owner,changed=false; const events={},slot=new Map();
 storage.getItem=k=>slot.get(k)??null;storage.setItem=(k,v)=>slot.set(k,v);storage.removeItem=k=>slot.delete(k);
 const ctx={diamondsInFlight:0,duckAccountGain(){},navigator:{onLine:mode!=='offline'},screen:'home',localStorage:storage,sessionStorage:storage,document:{getElementById:get,documentElement:{lang:'th'},querySelectorAll:()=>[],querySelector:()=>null,readyState:'complete',addEventListener(k,fn){(events[k]??=[]).push(fn)}},addEventListener(){},setTimeout(f,delay){timers.set(++i,{f,delay});return i},clearTimeout(id){timers.delete(id)},crypto,console,$:get,h:el,duckText:x=>x,toast(){},hud(){},closeSheet(){},bootRaids(){},duckGain(){},restoreGameAds(){},writeSave:()=>true,sheetIs:()=>false,SAVE_KEY:'duckwar.save.v1.'+owner,D:{name:owner==='uid'?'Test':'',res:{coin:0},tut:'done'},
 DuckHost:{openPlayerPanel(e){ctx.duckBeginPanel(e);ctx.duckLoadPanel(e,1)},panelLoaded(){},backToDucks(){changed=ctx.duckClosePanel()}},
 NovaCloud:{accountInfo:()=>JSON.stringify({id:uid==='guest'?'':uid}),login(){calls.push('google')},pendingDuckInvite:()=> 'ABCDEF123456',warRequest(action,json,id){let payload=JSON.parse(json);calls.push(payload);ctx.setTimeout(()=>ctx.duckPanelWindow().novaCloudEvent('war',{request_id:id,data:{owner:mode==='other'&&payload.duck_referral?'other':'uid',test_gems:payload.duck_referral?2000:0,duck_linked:true,referral:{state:'credited'}}}),5)}}};
 if(mode==='old')delete ctx.NovaCloud.pendingDuckInvite;
 ctx.window=ctx;vm.createContext(ctx);
 const base='features/duck-base/';
 const game=fs.readFileSync(base+'game.js','utf8');
 vm.runInContext(game.slice(game.indexOf('function askBaseName()'),game.indexOf('// ---------- DUCK confirm')),ctx);
 vm.runInContext(fs.readFileSync(base+'transition.js','utf8'),ctx);
 if(owner==='guest'){
 vm.runInContext("Date.now = () => Date.parse('2027-01-31T23:59:59+07:00')",ctx);
 get('base-naming').toggle();
 assert.equal(get('base-name-hint').textContent,'💎 เชื่อมบัญชีครั้งแรก รับสูงสุด 3,027 เพชร');
 vm.runInContext("Date.now = () => Date.parse('2027-02-01T00:00:00+07:00')",ctx);
 get('base-naming').toggle();
 assert.match(get('base-name-hint').textContent,/1,000 เพชร$/);
 ctx.askBaseName();let form=get('base-name-form');
 // Capture submitter for the dynamically created buttons.
 let ev={submitter:['guest','old'].includes(mode)?buttons['duck-guest']:null,preventDefault(){}};
 assert.equal(buttons['duck-facebook'],undefined);
 form.submit(ev);form.onsubmit(ev);assert(ctx.D.name);
 assert.deepEqual(calls,['guest','old','offline'].includes(mode)?[]:['google']);
 if(mode==='cancel'){ctx.duckClosePanel();assert(ctx.D.name);const controls=[];ctx.openSheet=(label,build)=>build({append(...items){controls.push(...items)}});get('duck-invite-shortcut').onclick();assert.equal(controls.length,3);controls[1].onclick();assert.deepEqual(calls,['google','google'])}
 function visibility(hidden){ctx.document.hidden=hidden;events.visibilitychange.forEach(f=>f())}
 function expire(){for(const [id,t] of [...timers])if(t.delay===45000){timers.delete(id);t.f()}}
 if(mode==='double'){form.onsubmit(ev);ctx.duckLoadPanel('account',1);ctx.duckLinkNamedBase();assert.deepEqual(calls,['google'])}
 if(mode==='return'||mode==='late'){
  visibility(true);if(mode==='return')uid='new';visibility(false);
  if(mode==='late'){uid='new';ctx.duckPanelWindow().novaCloudEvent('signed_in',{id:uid})}
  expire();assert(changed);assert.equal(slot.get('duck.linkingGuest'),'1');assert.equal(slot.get('duck.justSignedIn'),'new')
 }
 if(mode==='lost'||mode==='slow'||mode==='dismiss'){
  visibility(true);expire();assert(ctx.duckViewingPanel);visibility(false);
  if(mode==='slow'){visibility(true);expire();assert(ctx.duckViewingPanel);visibility(false)}
  if(mode==='dismiss')ctx.duckClosePanel();else expire();
  assert(!ctx.duckViewingPanel);assert(!slot.has('duck.linkingGuest'));assert(ctx.D.name);
  ctx.duckLinkNamedBase();assert.deepEqual(calls,['google','google'])
 }
 if(mode==='error'){ctx.duckPanelWindow().novaCloudEvent('status',{message:'cancel'});assert(!ctx.duckViewingPanel);assert(ctx.D.name);assert(!slot.has('duck.linkingGuest'))}
 if(mode==='prompt'){visibility(true);visibility(false);uid='new';expire();assert(changed)}

 }else{
 for(let j=0;j<8;j++){let first=[...timers].sort((a,b)=>a[1].delay-b[1].delay)[0];if(!first||first[1].delay>1500)break;timers.delete(first[0]);first[1].f()}
 assert.equal(calls.filter(c=>c.duck_referral&&c.code==='ABCDEF123456').length,1);
 assert.equal(ctx.duckAvailable?.()??ctx.D.res.coin,mode==='other'?0:2000);
 }
 console.log('PASS',mode)
}
