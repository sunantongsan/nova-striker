// Apps before 71 keep exactly the content they had; app 71 carries every picture and its patches stay small.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), root = path.join(__dirname, '..'), base = path.join(root, 'features/duck-base');
const {buildDuckPatches, sha} = require('../scripts/duck-base-patch.cjs'), config = JSON.parse(fs.readFileSync(path.join(root, 'patch-config.json')));
const images = fs.readdirSync(path.join(base, 'assets')).filter(n => n.endsWith('.webp')), all = buildDuckPatches(base, null, config.duckBase, images), old = config.duckBase.before;
// The manifests that were live before the big update. If a fix for older apps is published on purpose, raise before.contentVersion and update these.
if (old && old.contentVersion === 175) {
  assert.equal(all[70].id, '08b86252cf057682298568f1a86ada4596775796250a606957917a5e905be948', 'app 70 sees no change');
  assert.equal(all[53].id, '9a7a4ea677f8643943dd689e68c60f89625209a2e01263ef314a23c702d61a2d', 'app 53 sees no change');
}
if (old) for (const v of [53, ...old.compatibleNativeVersions]) { assert.equal(all[v].contentVersion, old.contentVersion); assert(config.compatibleNativeVersions.includes(v)); }
assert(!fs.readFileSync(path.join(base, 'before-71/game.js'), 'utf8').includes('landVersion:2'));
const now = all[71]; assert(config.compatibleNativeVersions.includes(71) || config.nativeVersion === 71); assert(now.contentVersion >= 200); assert(now.files.length <= 512);
if (fs.existsSync(path.join(base, config.duckBase.bundled))) {
  const list = JSON.parse(fs.readFileSync(path.join(base, config.duckBase.bundled)));
  for (const n of images) assert(list[n] === sha(fs.readFileSync(path.join(base, 'assets', n))) || now.files.some(f => f.path === 'assets/' + n), n + ' reaches app 71');
}
console.log('PASS app versions:', old ? '53-70 unchanged at ' + old.contentVersion : 'app 71 build', '- 71 at', now.contentVersion, 'with', now.files.length, 'patch files');
