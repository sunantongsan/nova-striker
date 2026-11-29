// Adapt the 0.4.10 client to the native services of the existing Play app.
window.DuckHaptics = window.NovaHaptics;
window.DuckAds = {
  vpsRaids: () => true,
  cornerBanner(allowed) {
    const note = document.getElementById('duck-note');
    window.NovaAds.bannerLayoutAllowed(allowed && !document.hidden && !note.open);
  },
  battle: active => window.NovaAds.duckBattle(active),
  showRewarded: () => window.NovaAds.showDuckRewarded(),
  levelComplete: () => window.NovaAds.levelComplete(),
  privacyRequired: () => window.NovaAds.privacyRequired(),
  settings: () => window.NovaAds.settings()
};
