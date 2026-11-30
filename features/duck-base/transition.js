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
  function openService(button, entry) {
    if (window.duckViewingPanel) return;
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
  function walletOwner() {
    return JSON.parse(NovaCloud.accountInfo()).id || '';
  }
  function showWalletBalance(amount) {
    const known = Number.isSafeInteger(amount) && amount >= 0;
    const value = known ? amount.toLocaleString('en-US') : 'กระเป๋า';
    walletButton.querySelector('b').textContent = value;
    walletButton.setAttribute('aria-label', known ? 'กระเป๋า DUCK ยอดล่าสุด ' + value : 'กระเป๋า DUCK');
  }
  function restoreWalletLabel() {
    showWalletBalance(null);
    try {
      const owner = walletOwner();
      if (!owner) return;
      const cached = localStorage.getItem('duck.wallet.balance.' + owner);
      if (cached !== null) return showWalletBalance(JSON.parse(cached));
      const saved = JSON.parse(localStorage.getItem('novaRTS1'));
      if (saved && saved.onlineCrystal && saved.onlineCrystal.owner === owner) showWalletBalance(saved.gems);
    } catch (_) { /* The wallet stays available if its local cache is missing. */ }
  }
  window.duckWalletConfirmed = function (owner, amount) {
    if (!owner || owner !== walletOwner() || !Number.isSafeInteger(amount) || amount < 0) return;
    showWalletBalance(amount);
    try { localStorage.setItem('duck.wallet.balance.' + owner, JSON.stringify(amount)); } catch (_) {}
  };
  restoreWalletLabel();
  const layer = document.getElementById('duck-service-layer');
  const wait = document.getElementById('duck-service-wait');
  const status = wait.querySelector('[role="status"]');
  const gear = document.getElementById('btn-sound');
  const labels = {account:'บัญชี', wallet:'กระเป๋า DUCK', shop:'ร้านค้า', checkin:'เช็กอิน'};
  let panel = null;
  wait.querySelector('button').onclick = () => DuckHost.backToDucks();
  window.duckBeginPanel = function (entry) {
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
  window.duckPanelWindow = () => panel && panel.contentWindow;
  window.duckLoadPanel = function (entry, generation) {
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
    if (panel) panel.remove();
    panel = null;
    layer.hidden = true;
    window.duckViewingPanel = false;
    const owner = JSON.parse(NovaCloud.accountInfo()).id || 'guest';
    if (SAVE_KEY !== 'duckwar.save.v1.' + owner) return true;
    bannerVisible = null;
    syncHomeBanner();
    restoreWalletLabel();
    (opener && opener.isConnected ? opener : gear).focus();
    return false;
  };
  document.addEventListener('visibilitychange', function () {
    bannerVisible = null;
    syncHomeBanner();
  });
  bannerVisible = null;
  syncHomeBanner();
})();
