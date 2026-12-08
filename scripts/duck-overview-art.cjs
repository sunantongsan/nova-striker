// Rebuild the overview sheet after editing any of the building level sprites.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

async function main() {
  const base = path.join(__dirname, '../features/duck-base');
  const source = fs.readFileSync(path.join(base, 'game.js'), 'utf8');
  const rows = JSON.parse(source.match(/^var OVERVIEW_BUILDINGS = (\[.*\]);$/m)[1]);
  const cell = Number(source.match(/^var OVERVIEW_CELL = (\d+);$/m)[1]);
  const levels = 15;
  const layers = [];
  for (const [row, kind] of rows.entries()) {
    for (let n = 0; n < levels; n++) {
      const stage = 1 + Math.floor(n / 3);
      const suffix = n % 3 ? '_v' + (1 + n % 3) : '';
      const file = path.join(base, 'assets', 'b_' + kind + '_' + stage + suffix + '.webp');
      const input = await sharp(file).ensureAlpha().resize(cell, cell, {fit: 'fill'})
        .linear([1.16, 1.16, 1.16, 1], [-24, -24, -24, 0])
        .sharpen({sigma: 0.75, m1: 0.5, m2: 1.1}).png().toBuffer();
      layers.push({input, left: n * (cell + 2) + 1, top: row * (cell + 2) + 1});
    }
  }
  await sharp({create: {width: levels * (cell + 2), height: rows.length * (cell + 2),
    channels: 4, background: {r: 0, g: 0, b: 0, alpha: 0}}})
    .composite(layers).webp({quality: 94, alphaQuality: 100, effort: 6})
    .toFile(path.join(base, 'assets/building-overview.webp'));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
