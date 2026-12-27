// Bundle the same base that installed clients download, with all offline artwork.
const fs = require('node:fs');
const path = require('node:path');
const {buildDuckPatch, sha} = require('./duck-base-patch.cjs');
const config = require('../patch-config.json');
const root = path.resolve(__dirname, '..');
const base = path.join(root, 'features/duck-base');
const out = path.join(root, 'app/build/generated/duckAssets/duck');
// The manifest names only the code. The pictures go into the app as they are, and later patches replace the ones that change.
const images = fs.readdirSync(path.join(base, 'assets')).filter(n => n.endsWith('.webp'));
const manifest = buildDuckPatch(base, null, {...config.duckBase, nativeVersion:config.nativeVersion}, []);
const list = JSON.parse(fs.readFileSync(path.join(base, config.duckBase.bundled)));
for (const name of images) if (list[name] !== sha(fs.readFileSync(path.join(base, 'assets', name)))) throw Error('native-71.json is out of date: ' + name);
if (Object.keys(list).length !== images.length) throw Error('native-71.json is out of date');
fs.rmSync(out, {recursive:true, force:true});
fs.mkdirSync(out, {recursive:true});
fs.cpSync(path.join(root, 'vendor/duck-war/web/assets'), path.join(out,'assets'), {recursive:true});
for (const name of images) fs.copyFileSync(path.join(base, 'assets', name), path.join(out, 'assets', name));
for (const file of manifest.files) {
  let bytes = fs.readFileSync(path.join(base,file.path));
  if (file.path === 'index.html') bytes = Buffer.from(bytes.toString().replace('__DUCK_BASE_VERSION__',String(manifest.contentVersion)));
  fs.writeFileSync(path.join(out,file.path),bytes);
}
fs.writeFileSync(path.join(out,'patch-bundled.json'),JSON.stringify(manifest));

// Offline art prototypes, not part of the Duck OTA patch manifest.
require('./package-duck-kitchen.cjs').packKitchen(path.join(root,'art/duck-kitchen/v1/runtime'),path.join(out,'kitchen-v1'));

