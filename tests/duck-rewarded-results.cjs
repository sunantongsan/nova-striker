const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const game = fs.readFileSync('features/duck-base/game.js', 'utf8');
function source(from, to) {
  const start = game.indexOf('function ' + from + '(');
  const end = game.indexOf(to, start);
  assert(start >= 0 && end > start);
  return game.slice(start, end);
}
function element(tag, styleClass) {
  return {
    tag, styleClass, children: [], dataset: {}, inert: false,
    appendChild(child) { this.children.push(child); this.lastElementChild = child; },
    setAttribute() {}, classList: {add() {}, toggle() {}}, style: {setProperty() {}}
  };
}
const body = element('div');
let cache = true, shows = 0, bonuses = 0;
const app = {
  duckVideoWait:null, OPENING:null, clearTimeout(){}, honeyValue:r=>r.honey, kitText:x=>x,
  D: {tut: 'done'}, R: null, TEST: false,
  document: {hidden: false, querySelectorAll: () => []}, navigator: {onLine: true},
  window: {DuckAds: {rewardCached: () => typeof cache === 'function' ? cache() : cache,
    showRewarded() { shows++; }}},
  openSheet(title, render) { body.children = []; render(body); },
  h: element, duckText: s => s, toast() {}, icon: s => s, fmt: String,
  RES: {honey:{}, veggie:{}, syrup:{}, coin:{}},
  grantCatLoot(result, multiplier) { assert.equal(multiplier, 2); bonuses++; return {}; },
  restoreGameAds() {}, writeSave() {}, hud() {}, flyResources() {}
};
vm.createContext(app);
vm.runInContext(source('canPlayRewardedVideo', 'var COLONEL =') +
                source('playCatBonus', '// ---- src/05-render') +
                source('battleReport', 'function goHome('), app);
function report() {
  const result = {cat:true, stars:0, pct:0, newStars:0, got:{honey:3, veggie:0, syrup:0}};
  app.battleReport({}, result);
  return body.children.find(el => el.styleClass === 'battle-actions');
}
const actions = report();
assert.equal(actions.children.length, 2);
let reads = 0;
cache = () => { reads++; return false; };
app.document.createElement=()=>({querySelector:()=>({}),setAttribute(){},remove(){}});
app.document.body={appendChild(){}};
app.hourglass=()=>'';app.adsBattle=()=>{};app.setTimeout=()=>0;
actions.children[1].onclick();
assert.ok(app.duckVideoWait && reads>0);app.cancelDuckVideoWait();
assert.equal(actions.inert, false, 'normal claim must remain available when the cache expires at the tap');
cache = true;
for (const event of ['unavailable', 'closed', 'earned']) {
  actions.children[1].onclick();
  const callback = app.window.duckAdResult;
  assert.equal(typeof callback, 'function');
  actions.children[1].onclick();
  callback(event);
  callback(event);
  assert.equal(actions.inert, false);
  assert.equal(bonuses, event === 'earned' ? 1 : 0);
}
assert.equal(shows, 3);
app.D.tut = 5;
assert.equal(report().children.length, 1, 'first tutorial raid offers the normal reward only');
app.D.hasReturnedFromRaid = true;
assert.equal(report().children.length, 2, 'subsequent raids retain the optional bonus');
console.log('PASS Duck PvE rewards: expiring cache, no fill, dismissal, duplicate callbacks, earned bonus and tutorial');
