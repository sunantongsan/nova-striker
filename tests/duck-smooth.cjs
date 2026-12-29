// Battle catch-up and the automatic picture level, plus one copy of the module in each bundle.
const fs=require('fs'),assert=require('assert'),src=fs.readFileSync(__dirname+'/../tools/duck-smooth/smooth.js','utf8').trim();
for(const f of ['game.js','native71/game.js']){
  const s=fs.readFileSync(__dirname+'/../features/duck-base/'+f,'utf8');
  assert.equal(s.split(src).length,2,f);assert(s.includes('ratio = Math.min(ratio, smoothRatio());'));assert.equal(s.split('  smoothSample();\n').length,2);
}
let clock=0;const steps=[];
const api=new Function('performance','steps',`var R={over:false},ctx={},OPENING=null,document={hidden:false},CUR={};function paintLandArt(){}function fieldChanged(){}function framePart(){}
var cameraFrame=null,gesture=null,HOME_PAN_PADDING=1.3,LAND_COLS=2,LAND_ROWS=2,last=0,view={w:800,h:400},cam={x:0,y:0,s:1};function drawMovingCamera(){}var screen='raid',placing=null,moving=null,selected=null,guardPick=null,NEST_TOUR=null,SCOUT_EL=null;function sheetOpen(){return false;}
function advanceRaid(dt){steps.push(dt)}${src}
return {advanceRaid:d=>advanceRaid(d),sample:smoothSample,ratio:smoothRatio,SMOOTH}`)({now:()=>clock},steps);
clock=1000;api.advanceRaid(.016);assert.deepEqual(steps.splice(0),[.016]);
clock+=200;api.advanceRaid(.05);assert.equal(steps.length,4);assert(Math.abs(steps.splice(0).reduce((a,b)=>a+b)-.2)<1e-9);
clock+=9000;api.advanceRaid(.05);const n=steps.splice(0);assert(n.length===5&&n.every(d=>d<=.05+1e-9),'a long pause is not replayed');
const run=(ms,k)=>{for(let i=0;i<k;i++){clock+=ms;api.sample();}};
run(17,300);assert.equal(api.SMOOTH.level,0);run(33,300);assert.equal(api.SMOOTH.level,0);run(120,50);assert.equal(api.SMOOTH.level,1);assert.equal(api.ratio(),1.25);run(120,400);assert.equal(api.SMOOTH.level,2);assert.equal(api.ratio(),1);
console.log('smooth ok');
