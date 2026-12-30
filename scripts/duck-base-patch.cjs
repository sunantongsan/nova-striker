// The host APK supplies unchanged artwork. Publish only new or replaced images in assets/.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const chunker = require('./patch-chunks.cjs');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const scripts = ['index.html', 'game.js', 'bridge.js', 'services.js', 'transition.js'];

function buildDuckPatch(source, output, {nativeVersion, contentVersion}, images = []) {
  if (![nativeVersion, contentVersion].every(n => Number.isSafeInteger(n) && n > 0)) throw Error('Invalid Duck patch version');
  const paths = scripts.concat(images.slice().sort().map(name => {
    if (!/^[a-zA-Z0-9_-]+\.webp$/.test(name)) throw Error('Unsupported Duck artwork: ' + name);
    return 'assets/' + name;
  }));
  if (paths.length > 512) throw Error('Too many Duck patch files');
  const objects = output && path.join(output, 'objects');
  if (objects) fs.mkdirSync(objects, {recursive:true});
  const files = paths.map(name => {
    let bytes = fs.readFileSync(path.join(source, name));
    // Native71 only: append the isolated renderer to the signed game.js payload.
    if (name === 'game.js' && nativeVersion === 71) {
      const bread = path.join(source, 'bread-artillery.cjs');
      if (fs.existsSync(bread)) bytes = Buffer.from(require(path.resolve(bread))(bytes.toString('utf8')));
      const artillery = path.join(source, 'artillery-ammo.cjs');
      if (fs.existsSync(artillery)) bytes = Buffer.from(require(path.resolve(artillery))(bytes.toString('utf8')));
      const limit = path.join(source, 'artillery-limit.cjs');
      if (fs.existsSync(limit)) bytes = Buffer.from(require(path.resolve(limit))(bytes.toString('utf8')));
      const refund = path.join(source, 'artillery-refund.cjs');
      if (fs.existsSync(refund)) bytes = Buffer.from(require(path.resolve(refund))(bytes.toString('utf8')));
      const troop = path.join(source, 'troop-access.cjs');
      if (fs.existsSync(troop)) bytes = Buffer.from(require(path.resolve(troop))(bytes.toString('utf8')));
      const renderer = path.join(source, 'webgl-render.js');
      if (fs.existsSync(renderer)) bytes = Buffer.concat([bytes, Buffer.from('\n;\n'), fs.readFileSync(renderer)]);
    }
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
module.exports = {buildDuckPatch};
