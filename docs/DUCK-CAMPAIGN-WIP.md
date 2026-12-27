# Duck Clans 0.5.0 campaign center (work in progress — DO NOT RELEASE)

Base: big-update / cf938faa31e9b3d794d035003bcae34e60b4c416 (native 71, content 200).
No old-client content, production store metadata, or approved artwork changed.

## Implemented
- A compact Events shortcut on the home screen and a static, scrollable four-card event calendar.
- Existing New Year first-link bonus uses the existing authenticated Google-link and wallet paths. Server decides eligibility and credits; the calendar never awards currency.
- Other three events are explicitly planned, cannot submit or claim, and are not enabled by the device clock.
- Proposed promotional starts Jan 1, 5, 9 and 13, 2027 (Asia/Bangkok); welcome campaign ends Jan 31. The other events have fourteen-day target windows.
- No new polling, animation loops, network traffic on the home/raid loop, or change to gameplay.

## Blockers before release
- The authoritative raid service at game.guardscan.xyz/duck-war/v1 is separate from the available game repository. Obtain access to its current source/test deployment, not credentials in chat. Existing client routes include publishPlan/listPlans/uploadBase/startAttack/finishAttack. Do not assume these routes validate campaign PvE wins or grant campaign rewards.
- Design the events on that service with authoritative server timestamps. Require an authenticated non-guest account and enforce account/snapshot ownership against stored plans or base. Never accept a client-supplied outcome, amount, HQ bracket, votes, or a screenshot as proof.
- Invention: two categories (duck, tower), max one existing verified design per account per category; opt-in, moderation, vote uniqueness, no self-votes, report/block; participation grant 100 once per account after approval; per-category rank grants 1000/600/300 only after finalized reviewed results.
- Egg: ingest only verified PvE victories from the authoritative battle service; deduplicate immutable battle IDs and cap daily eligible wins; milestone receipts 1/3/5/10 worth 50/100/150/250. No client save or local counter as evidence.
- Base cup: one verified existing base snapshot/account, derive HQ bracket 1–5 / 6–10 / 11–15 server-side; moderate, opt-in, vote uniqueness, no self vote. Participation 50 once; rank grants 1000/500/300 per bracket after final review.
- Grant each award in the existing server wallet, atomically with unique event/account/category/milestone receipt. No direct client wallet edits. Protect against concurrent claims, replay, fabricated evidence, cross-account votes, integer overflow, and repeat-device abuse. No personal account IDs disclosed to other users. No reward for store reviews.
- Integrate real event statuses, submission, voting, progress, receipts, moderator workflow, and localize descriptions for all game languages. The calendar must not be mistaken for completed events.
- Run complete npm test and patch packaging/compatibility checks for native 53–70 and native 71; inspect actual full-game mobile screenshots; test at high unit counts. Verify app bundle signing, package, version, and behavior against staging before any rollout. No GitHub workflow or automatic publication.
- Keep the currently submitted new Play screenshots unchanged. Once all gates pass, use Play Console, inspect pending changes, withdraw only the screenshot changes if they are the sole review items, confirm the drafts remain, then upload verified AAB and send together at 20% staged rollout.

## Local validation
- `node --check features/duck-base/transition.js` and `node tests/duck-campaign.cjs`: passed in the isolated workspace.
- `node tests/duck-campaign-browser.cjs`: written, could not run because Chromium executable is missing (system wrapper points to a non-existent binary). No visual or native-device validation performed; no signed AAB generated.
