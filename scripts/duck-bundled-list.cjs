// node scripts/duck-bundled-list.cjs   Writes native-71.json: the pictures that ship inside app 71. Run it when that app is built, never later.
const fs = require('node:fs'), path = require('node:path'), {sha} = require('./duck-base-patch.cjs'), base = path.join(__dirname, '../features/duck-base'), list = {};
for (const name of fs.readdirSync(path.join(base, 'assets')).filter(n => n.endsWith('.webp')).sort()) list[name] = sha(fs.readFileSync(path.join(base, 'assets', name)));
fs.writeFileSync(path.join(base, 'native-71.json'), JSON.stringify(list, null, 0).replace(/,/g, ',\n') + '\n');
console.log(Object.keys(list).length, 'pictures');
