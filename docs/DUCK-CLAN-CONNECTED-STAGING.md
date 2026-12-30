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

## Additional staging iteration
- New original workshop inventory art: 67 existing legacy and native71 ID cells over three transparent compressed
  WebP atlases (two 800×640, one 1120×640), about 856 KiB combined (cell gutters cleaned).
  The local-only builder hooks just the workshop part thumbnail renderer;
  gameplay sprites, models, equipment statistics and existing saved IDs do
  not change. Lazy decode and existing per-icon cache; missing art falls back
  to existing art. The last classic grid cell is intentionally unused. Native71 household,
  transport and wearable items (40–48, 50–58, 60–69) have their own atlas.
- Lost non-war command dismissal now requires an atomic cancel/receipt
  confirmation from the staging server. The same nonce persists through
  disconnection. Link proof is only available through an explicitly supplied
  authenticated native adapter, never an owner ID asserted by the client.
- The draft PostgreSQL inbox lists only the signed-in owner's immutable reward
  receipts. It does NOT transform entitlements into equipped items or import
  them into the live local save. Wallet, visual, native and real identity
  gates remain. Do not release based on mock results alone.
- Local Node validation: 6 connected client tests, 4 icon tests, 14 original
  domain/UI tests, 10 server tests passed. Physical Android remains to be verified; isolated PGlite and Chromium
  integration passed on GitHub Actions run 52268686511; no live manifests or player DB changed.
