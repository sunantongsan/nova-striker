// Overlapping construction clocks must always settle into rows. Moving a clock by exactly the 19px test distance could
// round to just under it and loop forever, freezing the base screen.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert');
const source = fs.readFileSync(path.join(__dirname, '../features/duck-base/game.js'), 'utf8');
const from = source.indexOf('function drawConstructionTimers('), to = source.indexOf('// ---------- smoke:', from);
assert(from > 0 && to > from, 'construction timer code moved');
const rows = [], noop = () => {};
const context = vm.createContext({cam:{s:13}, rows, clamp:(v, a, b) => Math.min(b, Math.max(a, v)), constructionTime:() => '1:00',
  paintHourglass:(x, y) => rows.push(y), ctx:{save:noop, restore:noop, measureText:() => ({width:30}), strokeText:noop, fillText:noop}});
vm.runInContext(source.slice(from, to), context);
let seed = 7; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
for (let run = 0; run < 3000; run++) {
  context.jobs = Array.from({length:7}, () => ({x:100 + random() * 20, y:random() * 160 - 40, end:60000}));
  rows.length = 0;
  vm.runInContext('drawConstructionTimers(jobs, 0)', context, {timeout:2000});
  rows.sort((a, b) => a - b);
  for (let i = 1; i < rows.length; i++) assert(rows[i] - rows[i - 1] >= 19, 'clocks overlap');
}
console.log('PASS overlapping construction clocks settle');
