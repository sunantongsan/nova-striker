# Duck Clans — Fusion forms and original-defense mounts (design prototype)
Status: isolated, non-release proposal. No game imports, no database changes, no schema migration.
Based on native71 workshop source, commit 60ad1570765761c296158836353b9d6f2ef79579.

## User goal
- A designed duck should look like a newly formed character, not the same duck with props placed on top.
- A defense should visually evolve into one integrated machine. Retain the existing weapon and allow up to four distinct crafted additions unlocked as levels rise (five types total).
- Extend meaningful progression beyond HQ rush; never remove, replace, reset or re-charge a player's existing possessions.

## Proposed progression (subject to balance tests)
| Mount | HQ | Original tower | Forge | Supplemental nominal DPS budget | First-install research time |
|---|---:|---:|---:|---:|---:|
| 1 | 5 | 5 | 1 | 12% | 2 h |
| 2 | 8 | 8 | 4 | 10% | 6 h |
| 3 | 11 | 11 | 7 | 8% | 12 h |
| 4 | 14 | 14 | 10 | 5% | 24 h |

Existing forge max is HQ-4, so the gates are reachable at HQ 15. Carrot tower has a separate cap; check actual bMaxLv before enabling. Each gun has its existing research-level gate. Dragon jar currently uses two sockets; preserve that special rule and existing one-per-base restriction. Preserve original attack (incl. targeting, cadence, air/ground limits). Do not convert slingshot to b.kit or apply legacy kit stat override to regular towers. Add a separate mount extension only after validation and release version negotiation. New supplemental DPS percentages are a **proposed budget**, not proof of battle balance. A single supplemental attack should consume its assigned damage budget including all shots, area, control and status; status effects need explicit caps. Only one supplemental firing event per tower at any moment, with staggered cooldown.
Cost preview consumes proportions of existing HONEY_LIMIT by slot (18/24/32/40%); actual resource payment/research must quote only non-owned parts + new research and use a server-owned atomic ledger, stable job ID, idempotency, recovery, original timestamps, safe cancel path. No payable changes in prototype.

## Art and renderer acceptance
- Land: wheels become integrated axle/chassis; spring becomes articulated legs; suit changes body silhouette, not just overlay.
- Air: umbrella wing, rotor-body, balloon pod have different silhouettes and movement. Rotor joins torso/canopy, not floating. Keep visible duck beak/face and chosen weapons; existing attack origin remains exact.
- Water: hull/tub wraps lower body, oars and armor join the hull; snorkel creates dive shell. Preserve existing swim, ferry, dive mechanics rather than introducing a fake mode.
- Two movement IDs: preserve both and use actual air/land/water engine precedence. Preserve 8 colors, 25 weapons, 27 clothing, 10 movement IDs. Avoid generated art on device; create original modular animated sprites in established Duck Clans art style, aligned at all 8 directions/pose anchors. Use deterministic full-blueprint cache key for same fused appearance in workshop, inventory, battle and share preview. Reuse texture atlases and compose at design/visible pose level, not per instance/frame; bounded LRU and low-quality mode. No per-frame pixel readback / expensive filters.
- Ordinary defense: keep recognizable base and original functions, e.g. toaster + mortar/whisk becomes integrated mechanical toaster turret; watergun keeps original anti-air nozzle and new gun mounts in chassis. Add structurally different foundations and housings per socket count, preserve footprint and damage origin, collapse/upgrade artwork. Custom b.kit towers continue to work exactly as before; optional future upgrades need separately designed compatibility path.

## Integration and release acceptance (not completed)
1. Original/legacy player cloud and local data unchanged on read; optional versioned mount field only on explicit installation. Save/rollback and old-client incompatibility prevention; existing kit arrays remain intact. No live migration until backups/restores verified.
2. Client, server replay and validated opponent placements use identical definitions, targeting, attack scheduling, power/HP/range semantics and economy. Explicit capability negotiation: never match an older client against unrepresentable mounted tower. No new rewards or honey granted twice.
3. All 26 current tower weapons and 62 duck parts, 8 dyes, all move-specific abilities, 1–4 additions, original-only and old custom towers, mixed all-three-service armies at 360 housing. Test at each threshold and unlock, reload/offline/reconnect/replay, simultaneous building/attack/upgrade, insufficient funds and interrupted transactions.
4. Visual inspection with actual workshop and actual combat screenshots, 8 directions/attack frames, no clipping, cache bounds. Benchmark same 360 army/defense fixture on Android emulator and physical low/mid-tier device against pre-change frame times; no new stutters, crash or hang. Verify war/PvP/Raid compatibility.
5. Keep this separate from alliance QA candidate. Do not deploy or submit until existing release gates and new feature acceptance pass, including review state.
