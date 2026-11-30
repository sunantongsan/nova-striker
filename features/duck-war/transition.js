(() => {
  const services = document.getElementById('duck-services');
  const note = document.getElementById('duck-note');
  const sheet = document.getElementById('sheet');
  const home = document.getElementById('home-ui');
  home.querySelector('.dock').append(services);
  const checkin = document.getElementById('duck-checkin');
  home.append(checkin);
  function openServices(entry) {
    sessionStorage.setItem('duckwar.services.entry', entry);
    writeSave();
    window.DuckHost?.openServices();
  }
  services.onclick = () => openServices('wallet');
  checkin.onclick = () => openServices('checkin');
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
