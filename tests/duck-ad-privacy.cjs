const assert = require('node:assert/strict');
const fs = require('node:fs');
const source = fs.readFileSync('app/src/main/java/com/sunantongsan/novastriker/GameAds.java', 'utf8');

function body(signature) {
    const start = source.indexOf(signature);
    assert.notEqual(start, -1, signature);
    const open = source.indexOf('{', start);
    let depth = 1;
    for (let i = open + 1; i < source.length; i++) {
        if (source[i] === '{') depth++;
        if (source[i] === '}' && --depth === 0) return source.slice(open + 1, i);
    }
    throw Error('Incomplete method: ' + signature);
}

assert.match(body('void begin()'), /requestConsent\(false\)/);
assert.match(body('void begin()'), /TAG_FOR_CHILD_DIRECTED_TREATMENT_UNSPECIFIED/);
assert.doesNotMatch(body('void begin()'), /openPrivacyForm/);
// The Play listing sets the audience age; the game never asks players for theirs.
assert.doesNotMatch(source, /askAge|AGE_GROUP|knownMinor|AlertDialog|setTagForUnderAgeOfConsent|disableMediationAdapterInitialization/);
assert.doesNotMatch(body('boolean privacyRequired()'), /unspecified/);
assert.match(body('void requestConsent()'), /requestConsent\(false\)/);
assert.match(body('void requestConsent(boolean'), /if \(openSettingsAfterUpdate && foreground && privacyRequired\(\)\) openPrivacyForm\(\);/);
assert.match(body('boolean adsPermitted()'), /return consent.canRequestAds\(\)/);
for (const signature of ['void preloadReward()', 'void loadBanner()', 'void showDuckRewarded()']) {
    assert.match(body(signature), /adsPermitted\(\)/, signature);
    assert.doesNotMatch(body(signature), /openPrivacyForm|loadAndShowConsentForm/);
}
// No interstitials: the Duck game never shows one, so loading it only added wasted requests.
assert.doesNotMatch(source, /InterstitialAd|3978484391/);
assert.doesNotMatch(body('void levelComplete()'), /show|load/);
// Every player gets normal requests: no forced npa=1 or child-directed tag.
assert.doesNotMatch(source, /"npa"|TAG_FOR_CHILD_DIRECTED_TREATMENT_TRUE/);
// Google owns retry, expiration and replacement. Only failed starts use our timer.
const loader = body('void preloadReward()');
assert.match(loader,/RewardedAdPreloader\.start\(id, config/);
assert.match(loader,/setBufferSize\(singleSlot \? 1 : 2\)/);
assert.match(loader,/!consentAttemptFinished.*!sdkReady.*duckBattle.*destroyed.*privacyFormOpen/);
assert.match(loader,/!foreground.*!adsPermitted\(\).*showing.*baseBusy/);
assert.match(loader,/postDelayed\(rewardRetry, REWARD_RETRY_MS\)/);
assert.doesNotMatch(loader,/RewardedAd\.load\(/);
assert.doesNotMatch(body('void recordRewardFailure('),/scheduleReward|preloadReward|postDelayed/);
assert.match(body('void stopPreload()'),/RewardedAdPreloader\.destroy\(old\)/);
for(const method of ['void settings()', 'void destroy()', 'void trimRewardCache()'])
    assert.match(body(method), /stopPreload\(\)/);
for(const method of ['void showDuckRewarded()', 'void rewardVerified(']){
    const code=body(method);
    assert.match(code,/takeRewardAndPreloadNext\(\)/);
    assert.match(code,/if \(ad == null\)/);
    assert.match(code,/earned\[0\]/);
}
assert.match(body('void rewardVerified('),/setUserId\(owner\)\.setCustomData\(intent\)/);
assert.match(body('void rewardVerified('),/if\(earned\[0\]\|\|destroyed\) return/);
assert.match(body('RewardedAd takeRewardAndPreloadNext()'),/RewardedAdPreloader\.pollAd\(preloadId\)/);
assert.match(body('void loadBanner()'), /ERROR_CODE_NETWORK_ERROR \? 15000L : 60000L/);
assert.doesNotMatch(source, /backoff\(|currentConsent/);
for (const event of ['"request"', '"loaded"', '"impression"', '"earned"', '"tap_unavailable"'])
    assert.match(source, new RegExp('stats\\.count\\("reward",[^;]*' + event), event);
console.log('Verified silent startup, no interstitials, SDK preloading and verified rewards, no age prompt or forced child/npa ads, and ad funnel counters');
