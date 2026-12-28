# Connected alliance island (draft, not released)
This follows the approved lab in PR #100 and the server review branch. The new
connected module integrates with the actual game's `allyProfile`, `enterRaid`,
`basePreview`, `raidHud` and replay lifecycle. It supports the real server API
when deliberately loaded on a loopback test origin with a loopback raid URL.
It will refuse to install on a live endpoint, and no live patch builder includes
it. Both shipped client variants contain the necessary global hooks; actual
native71 and older Android builds still need full-device validation.

- Requests, replay and pending result use an independent per-account journal.
  No normal save, training, honey, medals, item grants, ads or diamond wallet
  is credited/debited by the connected stage. War uses server-verified allocated
  troops, and ordinary supported attacks preserve the old personal nest.
- Server reserves verified troops for each war ticket and returns unused units
  after verified replay; failed/expired tickets return the reserved roster
  without restoring the daily attempt. Hero, fitness and weapon ownership bonuses
  remain disabled for the staged war roster pending an authoritative adapter.
- `backend/drafts/duck_island_wallet.sql` is **not an applied migration**.
  It binds a random server challenge to authenticated non-anonymous identity.
  Service-only proof lookup and durable wallet receipt are separate from any
  client-provided balance. The wallet credit is atomic with the receipt;
  duplicate receipts do not credit again. Parts/blueprints are still pending
  entitlement records until the actual weapon inventory adapter is available.
- Native authenticated link RPC and server-to-wallet credentials are NOT
  configured. Existing live player-trained troops and honey are not
  authoritative on the raid service; never fund verified allocations from a
  raw local save. A production-grade economy migration and real multi-device
  account linking are still necessary. Do not use the separate staging
  inventory as an unapproved replacement for players' real armies.
- Run `node --test tests/clan-island-connected.test.cjs`; browser component
  test requires Playwright and isolated server checkout via DUCK_ISLAND_SERVER.
  Run the synthetic SQL test with PGlite. None of these tests alone constitutes
  Android visual acceptance, a production backup/restore rehearsal, or an
  end-to-end live wallet/weapon delivery test.
- Production lock: no manifest/version bump, no merge, no new app upload,
  no database change and no activation until reviewed and tested, including
  the currently pending Google Play release and physical Android devices.
