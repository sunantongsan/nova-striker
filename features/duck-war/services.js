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
  const entry = sessionStorage.getItem('duckwar.services.entry');
  sessionStorage.removeItem('duckwar.services.entry');
  const actions = {
    account: () => Game.cloud(),
    wallet: () => Game.treasury(),
    shop: () => Game.shop348('nova'),
    checkin: () => Game.openDaily340()
  };
  if (Object.prototype.hasOwnProperty.call(actions, entry)) actions[entry]();
  else if (window.NovaCloud.hasAccount()) Game.treasury();
  else Game.cloud();
})();
