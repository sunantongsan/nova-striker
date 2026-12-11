const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const game = fs.readFileSync('features/duck-base/game.js', 'utf8');
const wallet = fs.readFileSync('features/duck-base/transition.js', 'utf8');
const state = {builders:2, res:{coin:18600}};
const context = vm.createContext({
  D:state, window:{}, hud(){}, toast(){}, duckText:text=>text, writeSave:()=>true,
  pay(resource, price) {
    if (state.res[resource] < price) return false;
    state.res[resource] -= price;
    return true;
  }
});
vm.runInContext(game.slice(game.indexOf('var BUILDER_PRICES'), game.indexOf('function buildAvailability')), context);
vm.runInContext(wallet.slice(wallet.indexOf('  function useFundedAction('), wallet.indexOf('  function receivePayment(')), context);
assert.equal(context.hireBuilder(4), false);
for (const [index, price] of [600,1200,2400,4800,9600].entries()) {
  const slot = index + 3;
  const balance = state.res.coin;
  const receipt = {purpose:'building', target:{builderSlot:slot}, price};
  context.useFundedAction({...receipt, price:price-1});
  assert.equal(state.builders, slot-1);
  context.useFundedAction(receipt);
  context.useFundedAction(receipt);
  assert.equal(state.builders, slot);
  assert.equal(state.res.coin, balance-price);
}
assert.equal(context.hireBuilder(8), false);
assert.equal(state.res.coin, 0);
state.builders = 2;
assert.equal(context.hireBuilder(3), false);
state.duckBudget = {spent:0};
context.window.duckFundAction = (purpose, price, target) => {
  assert.equal(purpose, 'building');
  assert.equal(target.builderSlot, 3);
  state.duckBudget.spent += price;
  state.res.coin += price;
  return true;
};
context.writeSave = () => false;
assert.equal(context.hireBuilder(3), false);
assert.equal(state.builders, 2);
assert.equal(state.duckBudget.spent, 0);
assert.equal(state.res.coin, 0);
console.log('PASS builder prices, slot order, receipt replay, cap, insufficient funds and save rollback');
