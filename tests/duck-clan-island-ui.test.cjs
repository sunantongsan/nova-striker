const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),os=require('node:os');
const dir=path.resolve(__dirname,'../features/duck-base/clan-island');
class Node {
  constructor(tag){this.tag=tag;this.children=[];this.style={};this.dataset={};this.attrs={};this.textContent='';this.scrollTop=0;}
  append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}
  prepend(n){n.parent=this;this.children.unshift(n);}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}
  replaceChildren(...n){this.children=[];this.append(...n);}
  setAttribute(k,v){this.attrs[k]=v;}
}
function all(o,fn){return [o,...o.children.flatMap(n=>all(n,fn))].filter(fn);}
const make=(code,lang='en')=>{
 const head=new Node('head'),body=new Node('body'),document={head,body,documentElement:{lang},createElement:tag=>new Node(tag)};
 const context={document,structuredClone,console,Date,Intl};context.window=context;
 vm.createContext(context);
 vm.runInContext("window.allyProfile=function(body,a,mine){body.append(document.createElement('div'));};\n"+code,context);
 return {context,body,head};
};
const labCode=()=>{
 const rules=fs.readFileSync(path.join(dir,'rules.js'),'utf8'),server=fs.readFileSync(path.resolve(__dirname,'../backend/duck-clan-island.cjs'),'utf8'),ui=fs.readFileSync(path.join(dir,'lab.js'),'utf8');
 return 'window.DUCK_ISLAND_LAB=true;\n'+rules+'\n(function(){const module={exports:{}};const require=()=>window.DuckIslandRules;\n'+server+'\nwindow.DuckIslandDomain=module.exports;})();\n'+ui;
};
function run(lang){
 const {context,body}=make(labCode(),lang);const th=lang==='th';
 const get=(type,text)=>all(body,x=>x.tag===type&&x.textContent===text)[0];
 const click=(en,thai)=>{const b=get('button',th?thai:en);assert.ok(b,'missing '+en);assert.equal(b.disabled,false);b.onclick();};
 const profile=new Node('section');body.append(profile);context.allyProfile(profile,{},false);assert.equal(all(profile,x=>x.dataset.islandLab!==undefined).length,0);
 context.allyProfile(profile,{},true);click('🏝 Alliance island (LAB)','🏝 เกาะพันธมิตร (ทดลอง)');
 assert.equal(all(body,x=>x.id==='duck-island-lab').length,1);
 click('Troops','กำลังพล');all(body,x=>x.tag==='input')[0].value='5';
 click('Borrow attack','เบิกช่วยรบ');
 assert.ok(all(body,x=>x.textContent===(th?'จัดกำลังสำเร็จ':'Support assigned')).length);
 assert.ok(get('button',th?'เบิกป้องกัน':'Borrow defense').disabled);
 click('War','สงคราม');click('Test match 3 vs 3','จับคู่ทดลอง 3 ต่อ 3');click('Practice raid','บุกเกาะคู่แข่ง (ทดลอง)');
 const attack=()=>{const b=all(body,x=>x.attrs['aria-label']===(th?'ป้อมฉีดน้ำ':'Water tower'))[0];assert.ok(b&&!b.disabled);b.onclick();};
 attack();attack();click('Finish practice','จบการซ้อม');
 assert.ok(all(body,x=>x.textContent===(th?'ผลซ้อม: 10/100':'Practice score: 10/100')).length);
 click('Close','ปิด');assert.equal(all(body,x=>x.id==='duck-island-lab').length,0);
 assert.equal(context.D,undefined); // no game save read or written
}
test('English island profile entry, donation and practice war flow',()=>run('en'));
test('Thai island profile entry and mobile panel controls',()=>run('th'));
test('lab absent from normal builds (guard)',()=>{
 const code=labCode().replace('window.DUCK_ISLAND_LAB=true;','window.DUCK_ISLAND_LAB=false;'),{context}=make(code);
 assert.equal(context.DuckIslandLab,undefined);
});
test('patch builder includes lab only with explicit flag, for both native feeds',()=>{
 const build=require('../scripts/duck-base-patch.cjs').buildDuckPatch;
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'duck-island-patch-'));
 try{
  const base=path.join(tmp,'features','duck-base'),next=path.join(base,'native71');
  fs.mkdirSync(path.join(base,'clan-island'),{recursive:true});
  for(const n of ['rules.js','lab.js','island.webp'])fs.copyFileSync(path.join(dir,n),path.join(base,'clan-island',n));
  fs.mkdirSync(path.join(tmp,'backend'),{recursive:true});fs.copyFileSync(path.resolve(__dirname,'../backend/duck-clan-island.cjs'),path.join(tmp,'backend','duck-clan-island.cjs'));
  for(const feed of [base,next]){
    fs.mkdirSync(feed,{recursive:true});
    for(const n of ['index.html','game.js','bridge.js','services.js','transition.js'])fs.writeFileSync(path.join(feed,n),n==='index.html'?'<main data-content-version="__DUCK_BASE_VERSION__"></main>':'// original\n');
    const clean=path.join(tmp,'clean'),lab=path.join(tmp,'lab'),config={nativeVersion:feed===next?71:53,contentVersion:201};
    delete process.env.DUCK_ISLAND_LAB;
    const m=build(feed,clean,config,[]);
    assert.equal(m.files.length,5);
    const cleanJS=fs.readFileSync(path.join(clean,'objects',m.files.find(f=>f.path==='game.js').sha256),'utf8');assert.equal(cleanJS,'// original\n');
    process.env.DUCK_ISLAND_LAB='1';
    const v=build(feed,lab,config,[]);
    assert.ok(v.files.some(f=>f.path==='assets/clan_island.webp'));
    const js=fs.readFileSync(path.join(lab,'objects',v.files.find(f=>f.path==='game.js').sha256),'utf8');
    const {context}=make(js);assert.ok(context.DuckIslandLab);
  }
 }finally{delete process.env.DUCK_ISLAND_LAB;fs.rmSync(tmp,{recursive:true,force:true});}
});
