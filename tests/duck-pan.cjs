const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/../features/duck-base/game.js','utf8');
const cam={x:-700,y:-970,s:29},view={w:844,h:390};
let draws=0;
const env={canvas:{style:{}},cam,view,gesture:{cx:cam.x,cy:cam.y},placing:null,moving:null,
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
console.log('PASS home drag: full coverage, exact camera, forward reuse, reversal, placement and raid');
