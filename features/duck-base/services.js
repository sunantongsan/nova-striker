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
  const labels = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'childList') record.addedNodes.forEach(updateLabel);
      else updateLabel(record.target);
    }
  });
  for (const panel of document.querySelectorAll('#modal,#toast')) {
    updateLabel(panel);
    labels.observe(panel, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:attributes});
  }
  const actions = {
    account: () => Game.cloud(),
    wallet: () => Game.treasury(),
    shop: () => Game.shop348('nova'),
    checkin: () => Game.openDaily340()
  };
  window.duckOpenService = function (entry) {
    if (!Object.prototype.hasOwnProperty.call(actions, entry)) entry = 'account';
    actions[entry]();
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
