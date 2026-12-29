# Duck Clans campaign calendar — native71 integration WIP

Issue #99. Based on native71 patch 203 (3afa68b8c523230a485de0607ced34c5a6f3c040), not the legacy layout. This branch is an isolated port of the existing WIP calendar; do not publish or merge until release gates are met. No patch-config or game.js changes.

- Existing welcome gift: reuses Google account link/wallet UI. Server determines eligibility and grants the gift at most once; no client-side grants. Actual existing promotion has a separate Play display window.
- All three future campaigns have `verified:false` and stay non-actionable even after their proposed dates. Dates, rules and reward amounts in this WIP are proposals, not announcements or production commitments. Do not ship the speculative cards until owner accepts rules/rewards and actual release dates.
- 10 game language bundles, including game-language codes for all six storefront languages.
- Node syntax check and isolated VM regression test: `node --check features/duck-base/native71/transition.js` and `node tests/duck-campaign-native71.cjs`. This checks locale strings, date calculations and gating with mocked DOM; it is not Android/device or backend E2E QA.
- Remaining: authoritative raid service implementation/staging access, authenticated submission/voting/ranking and moderation, verified PvE outcomes, idempotent reward ledger, abuse prevention, real Android/gameplay QA for each event, approved real artwork (six Play locales), and owner approval of campaign rules/dates. PR #100's separate combat/workshop QA does not validate campaign backends.
- Hold new Promotional Content. Preserve four-day spacing between launches and submit each at least four days ahead; if Jan 1 gate fails, reschedule the three new events together. Do not duplicate the currently live New Year promotion. No live reward mutation or store changes.
