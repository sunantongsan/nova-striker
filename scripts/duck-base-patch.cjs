// The host APK supplies unchanged artwork. Publish only new or replaced images in assets/.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const chunker = require('./patch-chunks.cjs');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const scripts = ['index.html', 'game.js', 'bridge.js', 'services.js', 'transition.js'];

function buildDuckPatch(source, output, {nativeVersion, contentVersion}, images = []) {
  if (![nativeVersion, contentVersion].every(n => Number.isSafeInteger(n) && n > 0)) throw Error('Invalid Duck patch version');
  // Never include the offline lab in normal production content. Enable explicitly for a local test build.
  const lab = process.env.DUCK_ISLAND_LAB === '1';
  const labRoot = fs.existsSync(path.join(source,'clan-island')) ? source : path.dirname(source);
  const labDir = path.join(labRoot,'clan-island');
  const paths = scripts.concat(images.slice().sort().map(name => {
    if (!/^[a-zA-Z0-9_-]+\.webp$/.test(name)) throw Error('Unsupported Duck artwork: ' + name);
    return 'assets/' + name;
  }));
  if (lab) paths.push('assets/clan_island.webp');
  if (paths.length > 512) throw Error('Too many Duck patch files');
  const objects = output && path.join(output, 'objects');
  if (objects) fs.mkdirSync(objects, {recursive:true});
  const files = paths.map(name => {
    let bytes = fs.readFileSync(lab && name==='assets/clan_island.webp' ? path.join(labDir,'island.webp') : path.join(source, name));
    if (lab && name==='game.js') {
      const rules=fs.readFileSync(path.join(labDir,'rules.js'),'utf8');
      const engine=fs.readFileSync(path.resolve(labRoot,'../../backend/duck-clan-island.cjs'),'utf8');
      const ui=fs.readFileSync(path.join(labDir,'lab.js'),'utf8');
      bytes=Buffer.concat([bytes,Buffer.from('\n;window.DUCK_ISLAND_LAB=true;\n'+rules+
        '\n;(function(){const module={exports:{}};const require=()=>window.DuckIslandRules;\n'+engine+
        '\nwindow.DuckIslandDomain=module.exports;})();\n'+ui)]);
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

