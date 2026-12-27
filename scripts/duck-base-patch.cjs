// The host APK supplies unchanged artwork. Publish only new or replaced images in assets/.
// Apps before 71 stay on the content they already have: its code is in features/duck-base/before-71 and images.json there names
// its pictures. A picture that changes for newer apps must keep its old copy in before-71/assets. From 71 on the app carries
// every picture, listed with its checksum in native-71.json, and a patch holds only the ones that differ from that list.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const chunker = require('./patch-chunks.cjs');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const scripts = ['index.html', 'game.js', 'bridge.js', 'services.js', 'transition.js'];

function carried(source, name) { return name && fs.existsSync(path.join(source, name)) ? JSON.parse(fs.readFileSync(path.join(source, name))) : null; }
function changedImages(source, images, bundled) {
  const list = carried(source, bundled); if (!list) return images;
  return images.filter(name => list[name] !== sha(fs.readFileSync(path.join(source, 'assets', name))));
}
function buildDuckPatches(source, output, config, images) { // every app version this repository serves
  const out = {}, all = c => [c.nativeVersion, ...(c.compatibleNativeVersions || [])], current = changedImages(source, images, config.bundled);
  for (const nativeVersion of all(config)) out[nativeVersion] = buildDuckPatch(source, output, {...config, nativeVersion}, current);
  const old = config.before; if (!old) return out;
  const base = path.join(source, old.source), names = JSON.parse(fs.readFileSync(path.join(base, 'images.json')));
  const find = name => fs.existsSync(path.join(base, name)) ? path.join(base, name) : path.join(source, name);
  for (const nativeVersion of all(old)) out[nativeVersion] = buildDuckPatch(base, output, {...old, nativeVersion}, names, find);
  return out;
}

function buildDuckPatch(source, output, {nativeVersion, contentVersion}, images = [], find = name => path.join(source, name)) {
  if (![nativeVersion, contentVersion].every(n => Number.isSafeInteger(n) && n > 0)) throw Error('Invalid Duck patch version');
  const paths = scripts.concat(images.slice().sort().map(name => {
    if (!/^[a-zA-Z0-9_-]+\.webp$/.test(name)) throw Error('Unsupported Duck artwork: ' + name);
    return 'assets/' + name;
  }));
  if (paths.length > 512) throw Error('Too many Duck patch files');
  const objects = output && path.join(output, 'objects');
  if (objects) fs.mkdirSync(objects, {recursive:true});
  const files = paths.map(name => {
    let bytes = fs.readFileSync(find(name));
    if (name === 'index.html') {
      bytes = Buffer.from(bytes.toString('utf8').replace('data-content-version="__DUCK_BASE_VERSION__"',
        'data-content-version="' + contentVersion + '"'));
    }
    if (!bytes.length || bytes.length > 16 * 1024 * 1024) throw Error('Invalid size for ' + name);
    const file = {path:name, sha256:sha(bytes), size:bytes.length};
    if (objects) fs.writeFileSync(path.join(objects, file.sha256), bytes);
    if (bytes.length >= chunker.THRESHOLD) {
      file.chunks = chunker.chunks(bytes).map(({offset,size,sha256}) => {
        if (objects) fs.writeFileSync(path.join(objects, sha256), bytes.subarray(offset, offset + size));
        return {size,sha256};
      });
    }
    return file;
  });
  if (files.reduce((total, f) => total + f.size, 0) > 64 * 1024 * 1024) throw Error('Duck patch too large');
  const manifest = {schema:1, channel:'duck', nativeVersion, contentVersion, files};
  manifest.id = sha(Buffer.from(JSON.stringify(manifest)));
  if (output) {
    const dest = path.join(output, 'patches/duck/native-' + nativeVersion);
    fs.mkdirSync(dest, {recursive:true});
    fs.writeFileSync(path.join(dest, 'manifest.json'), JSON.stringify(manifest));
  }
  return manifest;
}
module.exports = {buildDuckPatch, buildDuckPatches, changedImages, sha};
