const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('features/duck-base/game.js','utf8');
const bridge = fs.readFileSync('features/duck-base/bridge.js', 'utf8');
const adCalls = [];
const host = {NovaAds: {
  bannerLayoutAllowed: allowed => adCalls.push(allowed),
  showDuckRewarded: () => adCalls.push('reward')
}};
vm.runInNewContext(bridge.slice(0, bridge.indexOf('// Hold the display')), {window:host});
assert.deepEqual(adCalls, [false]);
assert.equal(host.DuckAds.cornerBanner, undefined);
assert.equal(host.DuckAds.levelComplete, undefined);
host.DuckAds.showRewarded();
assert.deepEqual(adCalls, [false, 'reward']);
const handlers = new Map(), pending = [];
const calls = [];
const context = {
  window: {addEventListener: (event, fn) => handlers.set(event, fn)},
  screen: 'home', R: null, document: {hidden:false}, navigator: {onLine:true},
  requestAnimationFrame: fn => pending.push(fn),
  adsBattleState: null,
  adsBattle: active => { context.adsBattleState = !!active; calls.push(active); },
  refreshVideoButtons: () => calls.push('video')
};
vm.runInNewContext(source.slice(source.indexOf('var adRestoreFrame'),source.indexOf('function closeSheet()')),context);
function resume() {
  for (const event of ['online','focus','pageshow']) handlers.get(event)();
  assert.ok(pending.length <= 1);
  if (pending.length) pending.shift()();
  return calls.splice(0);
}
assert.deepEqual(resume(), [false,'video']);
// Ads already running: focus/panel/online returns must not trigger new Android ad requests.
assert.deepEqual(resume(), ['video']);
context.adsBattleState=true;
context.screen='raid'; context.R={over:false};
assert.deepEqual(resume(), ['video']);
context.R.over=true;
assert.deepEqual(resume(), [false,'video']);
context.adsBattleState=null;
context.screen='home'; context.window.duckAdResult=()=>{};
assert.deepEqual(resume(), ['video']);
context.window.duckAdResult=null; context.navigator.onLine=false;
assert.deepEqual(resume(), ['video']);
context.navigator.onLine=true; context.window.duckViewingPanel=true;
assert.deepEqual(resume(), []);
context.window.duckViewingPanel=false; context.document.hidden=true;
assert.deepEqual(resume(), []);
context.document.hidden=false;
assert.deepEqual(resume(), [false,'video']);
assert.deepEqual(resume(), ['video']);
console.log('PASS Duck ad lifecycle recovery');
