# Duck Clans campaign calendar — native71 integration WIP

Issue #99. Based on native71 patch 216 (b3399ef843a6770ab4049ca774803088cf3d32ed), not the legacy layout. This branch is an isolated port of the existing WIP calendar; do not publish or merge until release gates are met. No patch-config or game.js changes.

- Existing welcome gift: reuses Google account link/wallet UI. Server determines eligibility and grants the gift at most once; no client-side grants. Actual existing promotion has a separate Play display window.
- All three future campaigns have `verified:false` and stay non-actionable indefinitely. The proposed Jan 5/9/13 dates are on hold. Removed unconfirmed date, rule and reward copy from all ten game locale bundles and future cards; only display titles and planned status. Do not ship until real readiness and approvals.
- 10 game language bundles, including game-language codes for all six storefront languages.
- Node syntax check and isolated VM regression test: `node --check features/duck-base/native71/transition.js` and `node tests/duck-campaign-native71.cjs`. This checks locale strings, welcome expiration and fail-closed gating with mocked DOM; it is not Android/device or backend E2E QA.
- Remaining: authoritative raid service implementation/staging access, authenticated submission/voting/ranking and moderation, verified PvE outcomes, idempotent reward ledger, abuse prevention, real Android/gameplay QA for each event, approved real artwork (six Play locales), and owner approval of campaign rules/dates. PR #100's separate combat/workshop QA does not validate campaign backends.
- Hold new Promotional Content. Preserve four-day spacing between launches and submit each at least four days ahead; as the readiness gates are still open, defer the three new events together. Do not duplicate the currently live New Year promotion. No live reward mutation or store changes.
