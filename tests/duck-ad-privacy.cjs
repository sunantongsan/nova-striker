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

assert.match(body('void begin()'), /startConsent\(prefs.getString\(AGE_GROUP, "unspecified"\), false\)/);
assert.doesNotMatch(body('void begin()'), /askAge|openPrivacyForm/);
assert.match(body('void requestConsent()'), /requestConsent\(false\)/);
assert.match(body('void requestConsent(boolean'), /if \(openSettingsAfterUpdate && foreground && privacyRequired\(\)\) openPrivacyForm\(\);/);
assert.match(body('boolean adsPermitted()'), /currentConsent && consent.canRequestAds\(\)/);
for (const signature of ['void preloadReward()', 'void loadBanner()', 'void levelComplete()', 'void showDuckRewarded()']) {
    assert.match(body(signature), /adsPermitted\(\)/, signature);
    assert.doesNotMatch(body(signature), /askAge|openPrivacyForm|loadAndShowConsentForm/);
}
assert.match(body('void load()'), /IABTCF_TCString/);
console.log('Verified silent startup, ad buttons, retries, and fullscreen fallback guard');
