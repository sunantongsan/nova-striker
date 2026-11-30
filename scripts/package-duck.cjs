const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = path.join(root, 'vendor/duck-war/web');
const integration = path.join(root, 'features/duck-war');
const output = path.join(root, 'app/build/generated/duckAssets/duck');
if (!fs.existsSync(path.join(source, 'game.js'))) throw Error('Initialize the pinned Duck War submodule with git submodule update --init');
fs.rmSync(output, {recursive:true, force:true});
fs.mkdirSync(output, {recursive: true});
fs.cpSync(path.join(source, 'assets'), path.join(output, 'assets'), {recursive: true});
const html = fs.readFileSync(path.join(source, 'index.html'), 'utf8');
const marker = '<script src="game.js"></script>';
if (!html.includes(marker)) throw Error('Missing Duck War startup script');
fs.writeFileSync(path.join(output, 'index.html'), html.replace(marker,
  fs.readFileSync(path.join(integration, 'controls.html'), 'utf8') + '\n' + '<script src="bridge.js"></script>' + marker + '\n<script src="transition.js"></script>'));
const info = JSON.parse(fs.readFileSync(path.join(source, '../patch-config.json'), 'utf8'));
if (info.label !== '0.4.10') throw Error('Unexpected Duck War content');
const game = fs.readFileSync(path.join(source, 'game.js'), 'utf8');
const key = "var SAVE_KEY = 'duckwar.save.v1';";
if (!game.includes(key)) throw Error('Review Duck War save schema before packaging');
const testFlag = /^var TEST = .*?;$/m;
if (!testFlag.test(game) || !game.includes("'duckwar.raid.device.v1'")) throw Error('Review release mode and raid storage');
const settingsRow = "var row = h('div', 'p-row sound-row');";
const settingsStart = "function soundMenu() {\n  openSheet('เมนู', function (body) {\n    ";
if (!game.includes(settingsStart + settingsRow)) throw Error('Review the Duck War settings menu');
const frameStart = 'function frame(t) {';
if (!game.includes(frameStart)) throw Error('Review the Duck War frame loop');
const release = game
  .replace(frameStart, frameStart + '\n  if (window.duckViewingPanel) { last=t; requestAnimationFrame(frame); return; }')
  .replace(settingsStart + settingsRow, settingsStart.replace("'เมนู'", "'ตั้งค่า'") + 'window.duckPlayerSettings(body);\n    ' + settingsRow)
  .replace(testFlag, 'var TEST = false;')
  .replace(key, "var SAVE_KEY = 'duckwar.save.v1.' + (window.NovaCloud ? JSON.parse(NovaCloud.accountInfo()).id || 'guest' : 'guest');")
  .replace("'duckwar.raid.device.v1'", "SAVE_KEY + '.raid-device'");
const content = {label:info.label, contentVersion:info.contentVersion, channel:'live'};
fs.writeFileSync(path.join(output, 'game.js'), 'window.DuckContent=' + JSON.stringify(content) + ';\n' + release);
for (const script of ['transition.js', 'services.js', 'bridge.js']) {
  fs.copyFileSync(path.join(integration, script), path.join(output, script));
}

const duckConfig = JSON.parse(fs.readFileSync(path.join(root, 'patch-config.json'), 'utf8')).duckBase;
const baseline = require('./duck-base-patch.cjs').buildDuckPatch(output, null, duckConfig);
fs.writeFileSync(path.join(output, 'patch-bundled.json'), JSON.stringify(baseline));
