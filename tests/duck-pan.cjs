const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/../features/duck-base/game.js','utf8');
const cam={x:-700,y:-970,s:29},view={w:844,h:390};
let draws=0;
const env={canvas:{style:{}},cam,view,gesture:{cx:cam.x,cy:cam.y},placing:null,moving:null,panRest:0,wheelZoomUntil:0,
 draw(){draws++},quality:'high',QUALITY:{high:{raidCameraMs:0}}};
vm.runInNewContext(src.slice(src.indexOf('var HOME_PAN_PADDING'),src.indexOf('function frame(t)')),env);
function step(x,y,raid=null){
 cam.x=x;cam.y=y;
 env.drawMovingCamera(100,.016,raid);
 const [dx,dy,s]=env.canvas.style.transform.match(/\(([^p]+)px,([^p]+)px,0\) scale\(([^)]+)\)/).slice(1).map(Number);
 const a=env.cameraFrame;
 assert.ok(Math.abs(a.x*s+dx-x)<1e-6 && Math.abs(a.y*s+dy-y)<1e-6);
 assert.ok(Math.abs(dx)<=(s-1)*view.w/2 && Math.abs(dy)<=(s-1)*view.h/2);
 assert.equal(cam.x,x);assert.equal(cam.y,y);assert.equal(cam.s,29);
}
for(let i=1;i<=48;i++)step(-700+i*520/48,-970+i*227/48);
assert.equal(draws,2);
for(let i=48;i>=0;i--)step(-700+i*520/48,-970+i*227/48);
env.placing={plan:{}};step(0,0);assert.equal(env.cameraFrame.x,0);
env.placing=null;step(200,100,{deployed:1});assert.equal(env.cameraFrame.x,200/1.3);
// After the finger lifts: the painted picture is reused, a fast swipe glides to a stop inside the map, a tap does neither.
{
  let clock=1000;const g={performance:{now:()=>clock},screen:'home',gesture:null,pointers:new Map(),moving:null,placing:null,sheetOpen:()=>false,MAP:64,view,cam:{x:0,y:0,s:29},dirty:false,toWorld:()=>({x:30,y:30})};
  vm.runInNewContext(src.slice(src.indexOf('var panRest = 0'),src.indexOf('function beginPinch()')),g);
  const swipe=(px,gap)=>{g.gesture={moved:true,x:0,y:0};for(let i=1;i<=8;i++){clock+=16;g.trackSwipe(i*px,0);}clock+=gap;g.releaseSwipe();g.gesture=null;};
  swipe(1,5);assert.equal(g.glide,null,'a slow drag stops where it is');assert(g.panRest>clock);
  swipe(20,200);assert.equal(g.glide,null,'a finger that stopped first does not glide');
  swipe(20,5);assert(g.glide);let n=0;while(g.glide&&n<200){clock+=16;g.glideStep(.016);n++;}assert(n>10&&n<90&&g.cam.x>60&&g.cam.x<360,'glide '+n+' '+g.cam.x);
  swipe(20,5);g.toWorld=()=>({x:-3,y:30});g.glideStep(.016);assert.equal(g.glide,null,'never glides off the map');
  g.gesture={moved:false};g.releaseSwipe();assert.equal(g.panRest,0,'a tap shows its result at once');
}
console.log('PASS home drag: full coverage, exact camera, forward reuse, reversal, placement and raid');
