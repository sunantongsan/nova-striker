(() => {
  const note = document.getElementById('duck-note');
  window.duckPlayerSettings = function (body) {
    const group = document.getElementById('duck-player-actions').content.cloneNode(true);
    group.querySelectorAll('[data-service]').forEach(button => {
      button.onclick = () => {
        sessionStorage.setItem('duckwar.services.entry', button.dataset.service);
        writeSave();
        window.DuckHost.openServices();
      };
    });
    body.prepend(group);
  };
  const key = 'duckwar.nova-welcome.v1';
  if (!localStorage.getItem(key) && (localStorage.getItem('novaRTS1') || window.NovaCloud?.hasAccount() || window.DuckHost?.upgraded())) {
    note.showModal();
  } else {
    localStorage.setItem(key, '1');
  }
  document.getElementById('duck-note-ok').onclick = () => note.close();
  note.addEventListener('close', () => localStorage.setItem(key, '1'));
  note.addEventListener('close', syncHomeBanner);
  document.addEventListener('visibilitychange', function () {
    bannerVisible = null;
    syncHomeBanner();
  });
  bannerVisible = null;
  syncHomeBanner();
})();
