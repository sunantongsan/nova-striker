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
for (const mode of ['guest','google','facebook','old','offline','linked','other','cancel']){
 const el=()=>({dataset:{},classList:{contains:()=>false,add(){}},append(...items){for(const item of items)if(item.id)buttons[item.id]=item},style:{},querySelector:()=>el(),hasAttribute:()=>false,focus(){},setAttribute(){},addEventListener(k,v){this[k]=v},showModal(){this.open=true},close(){this.open=false}});
 const buttons={},els={},get=id=>els[id]??=el(), owner=['linked','other'].includes(mode)?'uid':'guest',calls=[],timers=new Map(),storage={getItem(){return null},setItem(){},removeItem(){}};
 let i=0;
 const ctx={diamondsInFlight:0,duckAccountGain(){},navigator:{onLine:mode!=='offline'},screen:'home',localStorage:storage,sessionStorage:storage,document:{getElementById:get,documentElement:{lang:'th'},querySelectorAll:()=>[],querySelector:()=>null,readyState:'complete',addEventListener(){}},addEventListener(){},setTimeout(f,delay){timers.set(++i,{f,delay});return i},clearTimeout(id){timers.delete(id)},crypto,console,$:get,h:el,duckText:x=>x,toast(){},hud(){},closeSheet(){},bootRaids(){},duckGain(){},restoreGameAds(){},writeSave:()=>true,sheetIs:()=>false,SAVE_KEY:'duckwar.save.v1.'+owner,D:{name:owner==='uid'?'Test':'',res:{coin:0},tut:'done'},
 DuckHost:{openPlayerPanel(e){ctx.duckBeginPanel(e);ctx.duckLoadPanel(e,1)},panelLoaded(){},backToDucks(){ctx.duckClosePanel()}},
 NovaCloud:{accountInfo:()=>JSON.stringify({id:owner}),login(){calls.push('google')},facebookTestBuild:()=>mode==='facebook',loginFacebook(){calls.push('facebook')},pendingDuckInvite:()=> 'ABCDEF123456',warRequest(action,json,id){let payload=JSON.parse(json);calls.push(payload);ctx.setTimeout(()=>ctx.duckPanelWindow().novaCloudEvent('war',{request_id:id,data:{owner:mode==='other'&&payload.duck_referral?'other':'uid',test_gems:payload.duck_referral?2000:0,duck_linked:true,referral:{state:'credited'}}}),5)}}};
 if(mode==='old')delete ctx.NovaCloud.loginFacebook;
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
 let ev={submitter:mode==='facebook'?buttons['duck-facebook']:['guest','old'].includes(mode)?buttons['duck-guest']:null,preventDefault(){}};
 assert.equal(buttons['duck-facebook'].hidden,mode!=='facebook');
 form.submit(ev);form.onsubmit(ev);assert(ctx.D.name);
 assert.deepEqual(calls,['guest','old','offline'].includes(mode)?[]:[mode==='facebook'?'facebook':'google']);
 if(mode==='cancel'){ctx.duckClosePanel();assert(ctx.D.name)}
 }else{
 for(let j=0;j<8;j++){let first=[...timers].sort((a,b)=>a[1].delay-b[1].delay)[0];if(!first||first[1].delay>1500)break;timers.delete(first[0]);first[1].f()}
 assert.equal(calls.filter(c=>c.duck_referral&&c.code==='ABCDEF123456').length,1);
 assert.equal(ctx.duckAvailable?.()??ctx.D.res.coin,mode==='other'?0:2000);
 }
 console.log('PASS',mode)
}
