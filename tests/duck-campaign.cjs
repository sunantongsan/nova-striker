const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const source=fs.readFileSync('features/duck-base/transition.js','utf8');
const html=fs.readFileSync('features/duck-base/index.html','utf8');
assert.equal((html.match(/id="duck-campaign-shortcut"/g)||[]).length,1);
const code=source.slice(source.indexOf('  // Campaign calendar:'),source.indexOf('  // Build Together:'));
class Node{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.attributes={}}
 append(...children){this.children.push(...children)}
 querySelector(tag){return this.children.find(c=>c.tag===tag)}
 setAttribute(k,v){this.attributes[k]=v}
}
for(const lang of ['th','en','ja']){
 const button=new Node('button');button.append(new Node('small'));
 const document={documentElement:{lang},createElement:tag=>new Node(tag),getElementById:id=>id==='duck-campaign-shortcut'?button:null};
 const ctx={document,window:{},navigator:{onLine:true},screen:'home',paymentOpen:false,dailyRequest:null,dailyAction:null,baseOwner:'guest',Date:class extends Date{static now(){return Date.parse('2027-01-02T00:00:00+07:00')}},Intl};
 let linkCount=0,walletCount=0,refreshCount=0,sheet;
 ctx.openSheet=(title,render)=>{sheet=new Node('div');render(sheet)};
 ctx.addLinkButton=node=>{linkCount++;node.append(new Node('button'))};
 ctx.openWallet=()=>walletCount++;
 ctx.scheduleLink=()=>refreshCount++;
 vm.createContext(ctx);
 vm.runInContext(code+'\nthis.states={campaignState,campaignList};',ctx);
 assert.equal(typeof button.onclick,'function');
 button.onclick();
 assert.equal(linkCount,1);
 const cards=sheet.children[0].children;
 assert.equal(cards.length,4);
 assert.equal(cards[0].dataset.state,'eligible');
 for(const card of cards.slice(1)){assert.equal(card.dataset.state,'planned');assert.ok(!card.children.some(c=>c.tag==='button'))}
 const welcome=ctx.states.campaignList[0];
 assert.equal(ctx.states.campaignState(welcome,Date.parse('2027-01-31T23:59:59+07:00')),'eligible');
 assert.equal(ctx.states.campaignState(welcome,Date.parse('2027-02-01T00:00:00+07:00')),'closed');
 for(const e of ctx.states.campaignList.slice(1))assert.equal(ctx.states.campaignState(e,Date.parse('2027-01-20T00:00:00+07:00')),'planned');
 ctx.baseOwner='linked';button.onclick();sheet.children[0].children[0].children.find(c=>c.tag==='button').onclick();
 assert.equal(walletCount,1);assert.equal(refreshCount,1);
 const prev=sheet;ctx.screen='raid';button.onclick();assert.equal(sheet,prev);
 ctx.screen='home';ctx.window.duckViewingPanel=true;button.onclick();assert.equal(sheet,prev);
 ctx.window.duckViewingPanel=false;ctx.dailyRequest={};button.onclick();assert.equal(typeof ctx.dailyAction,'function');assert.equal(sheet,prev);
 ctx.dailyRequest=null;ctx.baseOwner='guest';ctx.navigator.onLine=false;button.onclick();assert.equal(linkCount,1);
 assert.equal(button.attributes['aria-label'],button.children[0].textContent);
}
console.log('Campaign calendar checks passed: Thai/English/Japanese labels, four cards, server-pending gate, UTC+7 end, account and offline actions, raid/panel/daily guards.');
