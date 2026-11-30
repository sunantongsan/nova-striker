(() => {
  window.duckPlayerSettings = function (body) {
    const group = document.getElementById('duck-player-actions').content.cloneNode(true);
    group.querySelectorAll('[data-service]').forEach(button => {
      button.onclick = () => {
        writeSave();
        window.DuckHost.openPlayerPanel(button.dataset.service);
      };
    });
    body.prepend(group);
  };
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
    gear.focus();
    return false;
  };
  document.addEventListener('visibilitychange', function () {
    bannerVisible = null;
    syncHomeBanner();
  });
  bannerVisible = null;
  syncHomeBanner();
})();
