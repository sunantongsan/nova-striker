'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const out=process.argv[2];if(!out)throw Error('Missing prepared QA directory');
const read=n=>fs.readFileSync('qa/duck-android/'+n,'utf8');
const source=read('test.cjs');
function section(a,b){const i=source.indexOf(a),j=source.indexOf(b,i+1);if(i<0||j<=i)throw Error('QA extraction anchor changed');return source.slice(i,j);}
const harness=`(async function(){
const logs=[],reports={},errors=[];
window.addEventListener('error',e=>errors.push(String(e.message||e)));
window.addEventListener('unhandledrejection',e=>errors.push(String(e.reason)));
const log=(...a)=>{if(!String(a[0]).includes('PROGRESS'))logs.push(a.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' '));};
const console={log};
function assert(v,msg){if(!v)throw Error(msg||'Assertion failed');}
assert.equal=(a,b,m)=>assert(Object.is(a,b),(m||'Equal')+': '+JSON.stringify([a,b]));
function ordered(x){if(Array.isArray(x))return x.map(ordered);if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).sort().map(k=>[k,ordered(x[k])]));return x;}
assert.deepEqual=(a,b,m)=>assert(JSON.stringify(ordered(a))===JSON.stringify(ordered(b)),(m||'Deep equal')+': '+JSON.stringify([a,b]));
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const scene=${JSON.stringify(read('scene.js'))};
const sources=${JSON.stringify(Object.fromEntries(['sprite-batch.js','stress-480.js'].map(n=>['qa/duck-android/'+n,read(n)])))};
const dir='reports',fs={readFileSync:n=>{if(!(n in sources))throw Error('Unknown source '+n);return sources[n];},writeFileSync:(n,s)=>{reports[n]=JSON.parse(s);}};
const evaluate=async s=>(0,eval)(s);
const screenshot=async()=>{}; // Test Lab captures device video.
${section('async function poll','async function runCustomArmy')}
${section('async function stress480','async function builderOnly')}
const scenario=Number(new URL(location.href).searchParams.get('scenario')||1);
const modes=['--stressbodies-webgl-cap80-normal-mixed','--stressbodies-webgl-cap80-heavy-mixed','--stressbodies-webgl-cap80-mixed','--stressbodies-webgl-clear-cap80-normal-mixed','--stressbodies-webgl-clear-cap80-heavy-mixed','--stressbodies-webgl-clear-cap80-mixed'];
let failure=null;
try{
 assert(scenario>=1&&scenario<=modes.length,'Invalid scenario');
 await poll(()=>evaluate('!!window.duckReady'),120000);
 await evaluate(scene);log('SETUP',await evaluate('QA.setup()'));
 await stress480(modes[scenario-1]);
 assert(errors.length===0,'Unexpected JS errors');
}catch(e){failure=String(e.stack||e);}
const report={scenario,mode:modes[scenario-1],passed:!failure,failure,errors,reports,logs,userAgent:navigator.userAgent,viewport:[innerWidth,innerHeight,devicePixelRatio]};
document.body.insertAdjacentHTML('beforeend','<div id="qa-finish" style="position:fixed;inset:0;background:#fff;color:#111;z-index:99999;display:grid;place-items:center;font:24px sans-serif"></div>');
document.getElementById('qa-finish').textContent=report.passed?'QA PASS':'QA FAIL';
window.TestLabResult.complete(JSON.stringify(report));
})();`;
new vm.Script(harness,{filename:'firebase-runner.js'});
const html=path.join(out,'index.html');
let h=fs.readFileSync(html,'utf8');if(!h.includes('</body>'))throw Error('HTML anchor missing');
h=h.replace('<head>','<head><script>localStorage.clear();sessionStorage.clear();</script>');
h=h.replace('</body>','<script src="firebase-runner.js"></script></body>');
fs.writeFileSync(html,h);fs.writeFileSync(path.join(out,'firebase-runner.js'),harness);
