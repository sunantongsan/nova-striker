// Protocol-v2 QA, in memory only. Exercise the actual native71 game functions.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/../features/duck-base/native71/game.js','utf8');
let success=true,saves=0;
const D={buildings:[{id:1,k:'hq',lv:15},{id:2,k:'studio',lv:11},{id:3,k:'barracks',lv:15},{id:4,k:'hangar',lv:11}],res:{honey:100000000,coin:2027},army:{fork:12,maker:2},queue:[],maker:[10,13,16,4],makerName:'old',makers:{maker2:[10,13,16,4,0,62,0],maker3:[10,13,16,4,0,65,0],maker4:[10,13,16,4,0,63,0],maker5:[10,13,16,4,0,66,0]},makerNames:{maker2:'old water'},fitnessRanks:{maker:2,pot:3}};
const e={D,duckText:x=>x,kitText:(a,b)=>b,now:()=>123456,writeSave:()=>{saves++;return success},baseChanged(){},sfx(){},toast(){},pay:(k,n)=>{if(D.res[k]<n)return false;D.res[k]-=n;return true}};
const line=prefix=>{const s=src.split('\n').find(l=>l.startsWith(prefix));assert(s,prefix);return s;};
vm.runInNewContext([line('var HONEY_LIMIT'),line('var HONEY_SLOT'),line('var AIR_LEVEL')].join('\n'),e);
vm.runInNewContext(src.slice(src.indexOf('var U = {'),src.indexOf('var AIR_ALT')),e);
for(const name of ['stationLevel','barracksLv','recruitOpen','cleanTowerName','freeStudio','designName','setDesign','designJob','designUsed','freeDesignSlot','startDesign','dropDesign','fitnessRank']){
 const i=src.indexOf('function '+name+'(');assert(i>=0,name);
 let end=src.indexOf('\n',i);
 if(!src.slice(i,end).split('//')[0].trim().endsWith('}'))end=src.indexOf('\n}',i)+2;
 vm.runInNewContext(src.slice(i,end),e);
}
e.registerMakerList(D);
const before=JSON.stringify([D.maker,D.army,D.res.coin,D.fitnessRanks]);
const legacy=e.kitStats(D.maker,false,11);
assert.equal(e.freeDesignSlot(),'maker6');assert.equal(e.kitLevel(D.maker,false),1);assert.equal(e.fitnessRank('maker'),2);
const guns=Array.from(e.DUCK_GUNS),bodies=Array.from(e.TROOP_BODIES);let count=0;
for(let body=1;body<=bodies.length;body++)for(const gun of guns)for(const move of [60,62,66]){
 const p=[10,13,16,gun,0,move,0,body];assert(e.kitLevel(p,false)<=11,JSON.stringify(p));assert.equal(e.kitBody(p),bodies[body-1]);
 const stats=e.kitStats(p,false,11),cost=e.kitPrice(p,false,15,2);assert(Number.isFinite(cost)&&cost>0);assert(stats.hp>0&&stats.delay>0&&stats.power>0);const bare=[0,0,0,gun,0,move,0,body];assert(e.kitLevel(bare,false)<=11);assert(Number.isFinite(e.kitPrice(bare,false,15,2)));assert(e.kitStats(bare,false,11).hp>0);count++;
}
assert.equal(e.kitLevel([0,0,0,4],false),99);
for(const p of [[10,13,16,4,0,0,60,1],[10,13,16,4,0,66,62,1],[10,13,16,4,0,0,0,20],[10,13,16,4,8,0,0,1],[10,13,16,4,0,0,0,0]])assert.equal(e.kitLevel(p,false),99);
const studio=D.buildings[1],p=[10,13,16,4,0,60,0,12],honey=D.res.honey;
success=false;assert(!e.startDesign(studio,p,'test'));assert.equal(D.res.honey,honey);assert(!studio.craft);
success=true;assert(e.startDesign(studio,p,'test'));assert.equal(studio.craft.i,'maker6');assert.equal(D.res.honey,honey-e.designQuote(p,11).price);
e.setDesign(studio.craft.i,studio.craft.p,studio.craft.n);delete studio.craft;e.applyMakerProfile('maker6',p);
assert.equal(e.U.maker6.space,e.U.pot.space);assert.equal(e.fitnessRank('maker6'),3);assert.equal(e.freeDesignSlot(),'maker7');
D.army.maker6=1;assert(!e.dropDesign('maker6'));delete D.army.maker6;D.queue.push({k:'maker6'});assert(!e.dropDesign('maker6'));D.queue=[];
for(let i=7;i<=480;i++)e.setDesign('maker'+i,[10,13,16,4,0,0,0,1],'type'+i);
assert.equal(e.makerKeys().length,480);assert.equal(e.freeDesignSlot(),undefined);
assert(!e.validMakerKey('maker481'));assert(!e.validMakerKey('maker06'));assert(!e.validMakerKey('__proto__'));
assert.equal(JSON.stringify([D.maker,D.army,D.res.coin,D.fitnessRanks]),before);
assert.deepEqual(e.kitStats(D.maker,false,11),legacy);
assert(src.includes('requiresAssembly?assemblyServerReady():Promise.resolve()'),'New armies require a compatible server before upload');
assert(src.includes("h.service!=='duck-war'||h.assemblyVersion!==1"));
console.log('PASS assembly v2:',count,'body/weapon/movement combinations, old data and rank, 480 library slots, no occupied-plan deletion and save rollback');

// Never allow the new army format to reach a rolled-back or unsupported server.
(async()=>{
 let reply={service:'duck-war',version:1},requests=[];
 const ctx={Promise,Date,AbortController,setTimeout,clearTimeout,RAID_SERVER:{url:'https://example.invalid/duck-war/v1',enabled:true},D:{},makerKeys:()=>['maker6'],makerNumber:()=>6,kitBody:()=>null,designOf:()=>[],screen:'home',navigator:{onLine:true},oldRaidApp:()=>false,deviceTicket:()=> '0'.repeat(64),
 fetch:async(url,opts)=>{requests.push(url);return {ok:true,json:async()=>url.endsWith('/health')?reply:{ok:true}}}};
 vm.runInNewContext(src.slice(src.indexOf('var assemblyServerUntil='),src.indexOf('function raidQueue(')),ctx);
 await assert.rejects(ctx.raidCall('uploadBase',{}),/assembly server unavailable/);
 assert.equal(requests.length,1);assert(requests[0].endsWith('/health'));
 reply={service:'duck-war',version:1,assemblyVersion:1};
 await ctx.raidCall('uploadBase',{});assert(requests[2].endsWith('/uploadBase'));
 console.log('PASS assembly protocol guard: unsupported server blocked; compatible server accepts new army');
})().catch(e=>{console.error(e);process.exitCode=1});
