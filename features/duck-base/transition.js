(() => {
  const patchVersion = Number(document.getElementById('home-ui').dataset.contentVersion);
  if (Number.isSafeInteger(patchVersion) && patchVersion > 0) {
    try {
      const key = 'duck.base.lastShownPatch';
      if (localStorage.getItem(key) !== String(patchVersion)) {
        toast('อัปเดตแพตช์ฐาน ' + patchVersion + ' แล้ว');
        localStorage.setItem(key, String(patchVersion));
      }
    } catch (_) {}
  }
  let opener;
  let queuedService;
  function openService(button, entry) {
    if (window.duckViewingPanel) return;
    if (navigator.onLine === false && (entry === 'shop' || entry === 'checkin')) {
      toast(entry === 'shop' ? 'ต่ออินเทอร์เน็ตเพื่อเปิดร้านค้า' : 'ต่ออินเทอร์เน็ตเพื่อเช็กอิน'); return;
    }
    if (entry === 'wallet' && navigator.onLine === false) {
      openSheet('กระเป๋า DUCK', function (body) {
        const total = window.duckAvailable();
        if (total !== null) body.appendChild(h('p','', 'ยอดรวมล่าสุด ' + total.toLocaleString('en-US') + ' DUCK'));
        body.appendChild(h('b','', 'ใช้ในฐานออฟไลน์ได้ ' + localSpendable().toLocaleString('en-US') + ' DUCK'));
        if (D.duckPurchase) body.appendChild(h('p','note','รายการที่ค้างจะตรวจยอดเมื่อกลับมาออนไลน์'));
      });
      return;
    }
    if (paymentOpen) { queuedService = {button, entry}; return; }
    if (entry === 'wallet' && navigator.onLine !== false && D.duckPurchase) { openPurchase(); return; }
    opener = button;
    writeSave();
    DuckHost.openPlayerPanel(entry);
  }
  document.querySelectorAll('[data-home-service]').forEach(button => {
    button.onclick = () => openService(button, button.dataset.homeService);
  });
  window.duckPlayerSettings = function (body) {
    const group = document.getElementById('duck-player-actions').content.cloneNode(true);
    group.querySelectorAll('[data-service]').forEach(button => {
      button.onclick = () => openService(button, button.dataset.service);
    });
    body.prepend(group);
  };

  const walletButton = document.getElementById('duck-wallet-shortcut');
  const baseOwner = SAVE_KEY.slice('duckwar.save.v1.'.length);
  let accountBalance = null;
  let visibleTotal;
  let paymentOpen = false;
  let paymentTimer;
  let sentPurchase;
  function walletOwner() { return JSON.parse(NovaCloud.accountInfo()).id || ''; }
  function baseCoins() { return Math.max(0, Math.floor(D.res.coin || 0)); }
  function localSpendable() {
    const p = D.duckPurchase;
    return Math.max(0, baseCoins() - (p ? p.price - p.amount : 0));
  }
  window.duckAvailable = function () {
    if (baseOwner === 'guest') return baseCoins();
    return accountBalance === null ? null : accountBalance + baseCoins();
  };
  window.duckRefreshTotal = function () {
    const amount = window.duckAvailable();
    const value = amount === null ? 'กระเป๋า' : amount.toLocaleString('en-US');
    if (value === visibleTotal) return;
    visibleTotal = value;
    walletButton.querySelector('b').textContent = value;
    walletButton.setAttribute('aria-label', 'กระเป๋า DUCK ' + value);
  };
  function restoreWalletLabel() {
    accountBalance = null;
    try {
      if (baseOwner !== 'guest' && baseOwner === walletOwner()) {
        const cached = JSON.parse(localStorage.getItem('duck.wallet.balance.' + baseOwner));
        const saved = cached === null && JSON.parse(localStorage.getItem('novaRTS1'));
        const value = cached !== null ? cached : saved && saved.onlineCrystal && saved.onlineCrystal.owner === baseOwner ? saved.gems : null;
        if (Number.isSafeInteger(value) && value >= 0) accountBalance = value;
      }
    } catch (_) {}
    window.duckRefreshTotal();
  }
  window.duckWalletConfirmed = function (owner, amount) {
    if (owner !== baseOwner || owner !== walletOwner()) return;
    storeBalance(amount);
  };
  function storeBalance(amount) {
    if (!Number.isSafeInteger(amount) || amount < 0) return;
    accountBalance = amount;
    try { localStorage.setItem('duck.wallet.balance.' + baseOwner, JSON.stringify(amount)); } catch (_) {}
    window.duckRefreshTotal();
  }
  restoreWalletLabel();

  // Earned and previously held DUCK are spent first. Only the unpaid part is debited
  // from the account. Client-provided rewards can never mint paid wallet currency.
  function openPurchase() {
    if (navigator.onLine === false || !D.duckPurchase || paymentOpen || window.duckViewingPanel || document.hidden) return;
    paymentOpen = true;
    sentPurchase = null;
    // Also recover if Android was not ready to route callbacks after a restart.
    paymentTimer = setTimeout(() => {
      paymentOpen = false;
      toast('ยังติดต่อกระเป๋าไม่ได้ แตะ DUCK เพื่อลองอีกครั้ง');
      DuckHost.backToDucks();
    }, 12000);
    DuckHost.openPlayerPanel('wallet');
  }
  window.duckFundAction = function (purpose, price, target) {
    const pending = D.duckPurchase;
    if (pending) {
      // Keep only the local contribution to the unfinished purchase reserved.
      // A different action can use newly earned coins without retrying the wallet.
      const sameTarget = purpose === pending.purpose && (purpose === 'training' ||
        (purpose === 'hero' && target.key === pending.target.key) ||
        (purpose === 'fill' && target.resource === pending.target.resource) ||
        (purpose === 'building' && target.id === pending.target.id));
      if (!sameTarget && price <= localSpendable()) return true;
      if (navigator.onLine === false) toast('มีรายการเดิมรออินเทอร์เน็ต เล่นฐานต่อได้');
      else openPurchase();
      return false;
    }
    if (price <= baseCoins() || baseOwner === 'guest') return true;
    if (navigator.onLine === false) {
      toast('ในเครื่องมี ' + baseCoins().toLocaleString('en-US') + ' DUCK · ต่อเน็ตเพื่อใช้ยอดจากบัญชี');
      return false;
    }
    // The RPC compares this base owner to auth.uid(). Account reads here would
    // synchronously decrypt Android Keystore data on the input path.
    toast('กำลังใช้ ' + price.toLocaleString('en-US') + ' DUCK…');
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, n => n.toString(16).padStart(2,'0')).join('');
    const id = [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
    D.duckPurchase = {owner:baseOwner, id, purpose, target, price, amount:price-baseCoins()};
    if (!writeSave()) { delete D.duckPurchase; toast('พื้นที่ไม่พอบันทึกรายการ ยังไม่ได้หัก DUCK'); return false; }
    openPurchase();
    return false;
  };
  function useFundedAction(p) {
    const target = p.target;
    if (target.until && coinsFor(target.until-now()) > p.price) return;
    if (p.purpose === 'fill' && fillCoins(target.resource) <= p.price && fillMissing(target.resource)) {
      fillWithCoins(target.resource);
    } else if (p.purpose === 'building') {
      const b = D.buildings.find(b => b.id === target.id);
      if (b && b.up && b.up.until === target.until && b.up.until > now()) finishNow(b);
    } else if (p.purpose === 'training' && D.queue.length &&
        D.queue[D.queue.length-1].until === target.until && target.until > now()) {
      finishTraining();
    } else if (p.purpose === 'hero' && D.heroRest && D.heroRest[target.key] === target.until && target.until > now()) {
      heroWake(target.key);
    }
  }
  function receivePayment(event, message) {
    const p = D.duckPurchase;
    if (!paymentOpen || !p || !message || message.request_id !== p.id || p.owner !== baseOwner) return;
    clearTimeout(paymentTimer);
    const result = message.data, receipt = result && result.duck_spend;
    if (event !== 'war' || !receipt || result.owner !== p.owner || receipt.id !== p.id ||
        receipt.purpose !== p.purpose || receipt.amount !== p.amount || typeof receipt.paid !== 'boolean' ||
        !Number.isSafeInteger(result.test_gems) || result.test_gems < 0) {
      toast('ข้อมูลยังมาไม่ครบ แตะ DUCK เพื่อลองอีกครั้ง');
      DuckHost.backToDucks();
      return;
    }
    const before = D.res.coin;
    if (receipt.paid) D.res.coin = baseCoins() + p.amount;
    delete D.duckPurchase;
    // Persist the receipt and its value together BEFORE applying the local action. If
    // the app closes here the player still owns the full value and can spend it again.
    if (!writeSave()) {
      D.res.coin = before; D.duckPurchase = p;
      toast('พื้นที่บันทึกไม่พอ เคลียร์พื้นที่แล้วแตะ DUCK อีกครั้ง');
      DuckHost.backToDucks();
      return;
    }
    storeBalance(result.test_gems);
    if (!receipt.paid) toast('DUCK ไม่พอ');
    else if (screen === 'home') useFundedAction(p);
    else toast('ยอด DUCK พร้อมใช้เมื่อกลับฐาน');
    if (screen === 'home') {
      hud();
      if (p.purpose === 'training' && $('sheet').classList.contains('open') && $('sheet').dataset.title === 'กองทัพเป็ด') armyMenu();
      else if (selected && !moving) selectBuilding(selected,true);
    }
    DuckHost.backToDucks();
  }
  const paymentWindow = {novaCloudEvent:receivePayment};
  function sendPayment() {
    const p = D.duckPurchase;
    if (!p || p.owner !== baseOwner) { DuckHost.backToDucks(); return; }
    if (sentPurchase === p.id) return;
    sentPurchase = p.id;
    NovaCloud.warRequest('test_claim',JSON.stringify({duck_spend:true,owner:p.owner,request_id:p.id,
      purpose:p.purpose,amount:p.amount}),p.id);
  }
  const layer = document.getElementById('duck-service-layer');
  const wait = document.getElementById('duck-service-wait');
  const status = wait.querySelector('[role="status"]');
  const gear = document.getElementById('btn-sound');
  const labels = {account:'บัญชี', wallet:'กระเป๋า DUCK', shop:'ร้านค้า', checkin:'เช็กอิน'};
  let panel = null;
  wait.querySelector('button').onclick = () => DuckHost.backToDucks();
  window.duckBeginPanel = function (entry) {
    if (paymentOpen) { sendPayment(); return; }
    window.duckViewingPanel = true;
    closeSheet();
    layer.hidden = false;
    wait.hidden = false;
    status.textContent = 'กำลังเปิด' + labels[entry] + '…';
    wait.querySelector('button').focus();
  };
  window.duckPanelProgress = function (message) {
    const percent = message.match(/\d+%/);
    if (percent) status.textContent = 'กำลังเตรียมเมนู ' + percent[0];
  };
  window.duckPanelError = function () {
    if (panel) panel.remove();
    panel = null;
    wait.hidden = false;
    status.textContent = 'เปิดเมนูไม่สำเร็จ กรุณากลับฐานแล้วลองอีกครั้ง';
  };
  window.duckPanelWindow = () => paymentOpen ? paymentWindow : panel && panel.contentWindow;
  window.duckLoadPanel = function (entry, generation) {
    if (paymentOpen) { sendPayment(); return; }
    if (panel) panel.remove();
    const frame = document.createElement('iframe');
    panel = frame;
    frame.title = labels[entry];
    frame.style.visibility = 'hidden';
    const fail = () => { if (panel === frame) DuckHost.panelLoaded(generation, false); };
    frame.onerror = fail;
    frame.onload = function () {
      if (panel !== frame) return;
      const service = frame.contentWindow;
      if (!service.novaPatchReady || service.novaPatchError) return fail();
      const script = service.document.createElement('script');
      script.src = 'duck/services.js';
      script.onerror = fail;
      script.onload = function () {
        if (panel !== frame) return;
        try { service.duckOpenService(entry); } catch (error) { fail(); return; }
        wait.hidden = true;
        frame.style.visibility = 'visible';
        frame.focus();
        DuckHost.panelLoaded(generation, true);
      };
      service.document.body.append(script);
    };
    frame.src = '../index.html';
    layer.append(frame);
  };
  window.duckClosePanel = function () {
    const wasPayment = paymentOpen;
    clearTimeout(paymentTimer);
    paymentOpen = false;
    if (panel) panel.remove();
    panel = null;
    layer.hidden = true;
    window.duckViewingPanel = false;
    const owner = JSON.parse(NovaCloud.accountInfo()).id || 'guest';
    if (SAVE_KEY !== 'duckwar.save.v1.' + owner) return true;
    bannerVisible = null;
    syncHomeBanner();
    window.duckRefreshTotal();
    if (!wasPayment) (opener && opener.isConnected ? opener : gear).focus();
    if (queuedService) {
      const next = queuedService; queuedService = null;
      opener = next.button; DuckHost.openPlayerPanel(next.entry);
    }
    return false;
  };
  // Reuse the saved receipt ID if the previous session ended before its reply.
  window.addEventListener('load', () => { if (D.duckPurchase) setTimeout(openPurchase, 700); });
  window.addEventListener('online', openPurchase);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && D.duckPurchase) openPurchase();
    bannerVisible = null;
    syncHomeBanner();
  });
  bannerVisible = null;
  syncHomeBanner();
})();
