(() => {
  // The legacy panels and receipts still use the original product IDs and wallet.
  // Translate their rendered currency labels, including asynchronous reward messages.
  function currencyLabel(value) {
    return value.replace(/(?<!หุ่น )\bNOVA\b(?!\s+(?:Mech|Striker|War|RTS)\b)/g, 'DUCK');
  }
  const attributes = ['title', 'aria-label', 'alt'];
  function updateLabel(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const label = currencyLabel(node.data);
      if (label !== node.data) node.data = label;
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || node.matches('script,style,input,textarea,[contenteditable=true]')) return;
    for (const name of attributes) {
      const old = node.getAttribute(name);
      if (old && currencyLabel(old) !== old) node.setAttribute(name, currencyLabel(old));
    }
    node.childNodes.forEach(updateLabel);
  }
  let confirmed = null;
  function renderBalance() {
    const balance = document.querySelector('.wallet412 .bal412');
    if (!balance) return;
    const localLabel = balance.querySelector('#bal412');
    if (!localLabel) return;
    let serverLabel = balance.querySelector('[data-duck-balance]');
    if (confirmed === null) {
      if (serverLabel) serverLabel.remove();
      if (localLabel.hidden) localLabel.hidden = false;
      return;
    }
    if (!serverLabel) {
      serverLabel = document.createElement('b');
      serverLabel.dataset.duckBalance = '';
      balance.append(serverLabel);
    }
    if (!localLabel.hidden) localLabel.hidden = true;
    if (serverLabel.textContent !== confirmed) serverLabel.textContent = confirmed;
  }
  const labels = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'childList') record.addedNodes.forEach(updateLabel);
      else updateLabel(record.target);
    }
    renderBalance();
  });
  for (const panel of document.querySelectorAll('#modal,#toast')) {
    updateLabel(panel);
    labels.observe(panel, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:attributes});
  }
  // Use the signed-in account's wallet response for the base shortcut. A dedicated
  // status request has no purchase, reward, or gameplay side effects in the UI.
  const balanceRequest = 'duck-balance-' + Date.now();
  const previousEvent = window.novaCloudEvent;
  window.novaCloudEvent = function (event, message) {
    const result = message && message.data;
    if (event === 'signed_in' || event === 'signed_out') {
      // Return directly to the Duck base before the legacy onboarding handlers run.
      DuckHost.backToDucks();
      return;
    }
    if (event === 'war' && result && Number.isSafeInteger(result.test_gems) && result.test_gems >= 0 &&
        result.owner && result.owner === JSON.parse(NovaCloud.accountInfo()).id) {
      if (typeof parent.duckWalletConfirmed === 'function') parent.duckWalletConfirmed(result.owner, result.test_gems);
      const total = typeof parent.duckAvailable === 'function' ? parent.duckAvailable() : result.test_gems;
      if (Number.isSafeInteger(total)) confirmed = total.toLocaleString('en-US');
      renderBalance();
    }
    if (message && message.request_id === balanceRequest) return;
    const handled = previousEvent.apply(this, arguments);
    // Check-in: once the claim (free or video x3) is confirmed, go straight back to the base,
    // where a short congratulation shows the DUCK received. No result windows to tap through.
    const c = result && result.checkin233;
    if (claimTapped && event === 'war' && c && c.claimed && Number(c.reward) > 0 && !celebrated) {
      celebrated = true;
      const reward = Number(c.reward);
      setTimeout(() => {
        if (typeof parent.duckCheckinDone === 'function') parent.duckCheckinDone(reward);
        DuckHost.backToDucks();
      }, 350);
    }
    return handled;
  };
  let claimTapped = false, celebrated = false;
  document.addEventListener('click', event => {
    if (event.target.closest('button[onclick*="checkinFree395"],button[onclick="Game.checkin()"]')) claimTapped = true;
  }, true);
  // The shared account and checkout panels currently ship in Thai and English.
  if (window.NovaI18n) window.NovaI18n.setLanguage(parent.document.documentElement.lang === 'th' ? 'th' : 'en');
  const actions = {
    account: () => Game.cloud(),
    wallet: () => Game.treasury(),
    shop: () => Game.shop348('nova'),
    checkin: () => Game.openDaily340()
  };
  window.duckOpenService = function (entry) {
    if (!Object.prototype.hasOwnProperty.call(actions, entry)) entry = 'account';
    if (entry === 'wallet' && typeof parent.duckAvailable === 'function') {
      const total = parent.duckAvailable();
      if (Number.isSafeInteger(total)) confirmed = total.toLocaleString('en-US');
    }
    document.documentElement.classList.add('duck-over-base');
    actions[entry]();
    // Pack prices and purchases share the native cloud worker. Leave it free for billing.
    if (entry !== 'shop' && window.NovaCloud && NovaCloud.hasAccount() && NovaCloud.warAvailable() && NovaCloud.warRequest)
      NovaCloud.warRequest('test_status', '{}', balanceRequest);
    const rootPanel = {
      account: 'button[onclick="Game.cloudLogin()"],button[onclick="Game.accountLogout282()"]',
      wallet: '.wallet412', shop: '.store348', checkin: '.daily-card340'
    }[entry];
    document.addEventListener('click', event => {
      const back = event.target.closest('.novaHead360 button:not(.window-close243)');
      if (!back || !document.querySelector('#modal').querySelector(rootPanel)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      DuckHost.backToDucks();
    }, true);
  };
})();
