(() => {
  // The legacy panels and receipts still use the original product IDs and wallet.
  // Translate their rendered currency labels, including asynchronous reward messages.
  function currencyLabel(value) {
    return window.NovaCurrency.label(value);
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
    if (!serverLabel) {
      serverLabel = document.createElement('b');
      serverLabel.dataset.duckBalance = '';
      balance.append(serverLabel);
    }
    if (!localLabel.hidden) localLabel.hidden = true;
    const value = confirmed === null ? '…' : confirmed;
    if (serverLabel.textContent !== value) serverLabel.textContent = value;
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
  const serviceOwner = JSON.parse(NovaCloud.accountInfo()).id;
  // Keep the original verified check-in button disabled until its receipt AND
  // native cache are ready. A separate tap can wait for that exact offer.
  function installCheckinWait() {
    const modal=document.getElementById('modal');
    if(!modal || typeof parent.waitDuckVideo!=='function')return;
    const style=document.createElement('style');
    style.textContent='#modal button[onclick="Game.checkin()"]:not(:disabled):not([data-wait-video]){background:linear-gradient(#78ce40,#25832b)!important;color:white!important;text-shadow:0 1px 2px #18441d}';
    document.head.appendChild(style);
    const update=()=>{
      const offer=modal.querySelector('button[onclick="Game.checkin()"][data-wait-video]');
      if(!offer || !offer.disabled || offer.nextElementSibling?.classList.contains('duck-wait-tap'))return;
      const tap=document.createElement('button');
      tap.className=offer.className+' duck-wait-tap';
      tap.textContent=parent.kitText('▶ ดูโฆษณา ×3','▶ Watch ad ×3');
      const oldDisplay=offer.style.display;
      offer.style.display='none';offer.after(tap);
      const observer=new MutationObserver(()=>{
        if(offer.hasAttribute('data-wait-video'))return;
        observer.disconnect();tap.remove();offer.style.display=oldDisplay;
      });
      observer.observe(offer,{attributes:true,attributeFilter:['data-wait-video']});
      tap.onclick=()=>{
        const valid=()=>offer.isConnected && modal.style.display==='flex' && !document.hidden;
        parent.waitDuckVideo(()=>!offer.disabled && !offer.hasAttribute('data-wait-video'),()=>{
          if(valid() && serviceOwner===JSON.parse(NovaCloud.accountInfo()).id)offer.click();
        },reason=>{
          if(reason!=='cancel' && tap.isConnected)tap.textContent=reason==='offline'
            ? parent.kitText('ไม่มีอินเทอร์เน็ต','Offline')
            : parent.kitText('ลองอีกครั้ง ×3','Retry ×3');
        },valid,null,true);
      };
    };
    new MutationObserver(update).observe(modal,{childList:true,subtree:true,attributes:true,attributeFilter:['data-wait-video']});
    update();
  }
  installCheckinWait();
  const previousEvent = window.novaCloudEvent;
  window.novaCloudEvent = function (event, message) {
    const result = message && message.data;
    if (event === 'signed_in' || event === 'signed_out') {
      // Return directly to the Duck base before the legacy onboarding handlers run.
      DuckHost.backToDucks();
      return;
    }
    if (event === 'war' && result?.checkin233 && typeof parent.duckDailyStatus === 'function') parent.duckDailyStatus(result);
    if (event === 'war' && result && Number.isSafeInteger(result.test_gems) && result.test_gems >= 0 &&
        result.owner && result.owner === JSON.parse(NovaCloud.accountInfo()).id) {
      if (typeof parent.duckWalletConfirmed === 'function') parent.duckWalletConfirmed(result.owner, result.test_gems, !reward && message.request_id === balanceRequest);
      const total = typeof parent.duckAvailable === 'function' ? parent.duckAvailable() : result.test_gems;
      if (Number.isSafeInteger(total)) confirmed = total.toLocaleString('en-US');
      renderBalance();
    }
    if (message && message.request_id === balanceRequest) return;
    if (message && message.request_id === rewardBalanceRequest) {
      finishReward();
      return;
    }
    return previousEvent.apply(this, arguments);
  };

  const rewardBalanceRequest = balanceRequest + '-reward';
  let reward = null, returned = false, rewardTimer;
  function finishReward() {
    if (!reward || returned) return;
    returned = true;
    clearTimeout(rewardTimer);
    if (reward.owner === JSON.parse(NovaCloud.accountInfo()).id) {
      parent.duckCheckinDone(reward.amount);
    }
    DuckHost.backToDucks();
  }
  // Called only after the claim handler has matched and saved its receipt.
  window.duckCheckinReward = function (result, amount) {
    if (reward || !Number.isSafeInteger(amount) || amount <= 0 ||
        !result.owner || result.owner !== JSON.parse(NovaCloud.accountInfo()).id) return;
    reward = {owner:result.owner, amount};
    if (Number.isSafeInteger(result.test_gems)) {
      finishReward();
      return;
    }
    // Some receipts only carry the grant. Read the account total before returning.
    rewardTimer = setTimeout(finishReward, 4000);
    try { NovaCloud.warRequest('test_status', '{}', rewardBalanceRequest); }
    catch (_) { finishReward(); }
  };
  window.duckPurchased = function (data) {
    if (!serviceOwner || serviceOwner !== JSON.parse(NovaCloud.accountInfo()).id) return;
    parent.duckWalletConfirmed(serviceOwner,data.gems);
    parent.duckAccountGain(data.nova);
  };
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
