# Duck Clans assembly v2 — isolated QA, not a release

Client base: native71 patch 203 (3afa68b8c523230a485de0607ced34c5a6f3c040). Do not merge to main or increment the production manifest until the release gates below pass.

- Preserve all original unit IDs, original five custom slots, resources, fitness, army counts and pending tasks. No player save migration or database operation is needed merely to open the new UI.
- V2 adds a stable body ID to a seven-field duck blueprint, keeping legacy blueprints byte-for-byte unchanged. All 19 trainable unit profiles are selectable subject to the original unlock and workshop rules. Movement parts control branch membership. Body housing, HP and speed are retained; weapon damage budget scales with housing. Old troops and their original prebuilt weapons remain available.
- Design library supports up to 480 slots, with stable IDs and paginated saved designs/training menus. This is a safety ceiling to control memory and the existing server request size; no five-design cap. New templates are researched and recruited separately; occupied or queued templates cannot be deleted.
- Existing ordinary units can open the editor directly from the training card. New designs use the existing modular duck rig, not individual weapon-stripped body art for all old species. The original baked unit artwork is unmodified.
- V2 plans use assemblyVersion 1. Production requests from a QA save that contains a V2 or expanded plan are blocked in the client. Remove that guard only after coordinated staging server and Android review. Public sharing of V2 plans remains blocked.
- The server candidate is based on the live revision 6f9577086274adfe721dd71fa8dcffd9dd758033 in sunantongsan/wew-app (former duck-war). The server candidate validates body, slot, housing, fitness and version; an older client cannot overwrite a V2 server snapshot or replay an incompatible battle. No new SQL tables or schema migration.

## Tested in isolated environments
- Existing native71 refit and hub tests; complete existing npm test suite prior to final roster paging refinements; targeted native71 tests after refinements.
- 1425 body/weapon/movement combinations, all 480 IDs, no change to old fit/rank/army, occupied-plan deletion blocked and write failure rollback (tests/duck-native71-assembly-v2.cjs).
- Native71 actual browser editor and training menus, 11 plans researched with synthetic account, old data and save reload, recruit, land/sea/air menus. Browser simulation of server fixture: 360 troops and exact authoritative stars, destruction and loot.
- Server local temporary SQLite test with 19 body profiles, ID 480, invalid layouts and oversized army rejected, original resources and layout unchanged, restart, deterministic full-camp battle, no live account used. Existing household, blueprints, alliance, tower power, map, raid, revenge tests.

## Release gates (still pending)
1. Final body-specific visual asset work: preserve recognizable original silhouettes while removing baked-in weapon props and fitting existing modular parts. Test all selected body types and parts in Android at real phone size, inspect all assets.
2. Finalize compatibility for older installed clients, including linked cloud saves and rollback with new army IDs; validate actual-device upgrades and restore. Do not introduce unknown IDs into production/cloud saves before these checks.
3. Stage exact client and server together on a nonproduction server; test full lifecycle/real network tickets, account sync, pending attacks, report/replay and returning to previous version.
4. Run full suite again, test performance of maximum current 360 and future 480 troops on Android, validate all three branches including water/air, and verify server content revision. Only then release in coordinated server-first/client-second order.
