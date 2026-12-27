// The plastic-bag duck's sheets: 21 x 8 cells, sizes that match the game's numbers, and safe for a phone GPU.
const fs=require('node:fs'),assert=require('node:assert/strict'),root=__dirname+'/../features/duck-base/';
const game=fs.readFileSync(root+'game.js','utf8'),a=JSON.parse(/"balloon":(\{"file":"u_balloon\.webp"[^}]*\})/.exec(game)[1]);
function size(f){const b=fs.readFileSync(root+'assets/'+f+'.webp');assert.equal(b.toString('ascii',12,16),'VP8X',f);return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];}
assert.deepEqual(size('u_balloon'),[a.cw*21,a.ch*8]);assert(a.cw*21<=4096);
const [w,h]=size('raid_u_balloon');assert(w%21===0&&h%8===0&&w<=4096);assert(Math.abs(w/21/a.cw-h/8/a.ch)<.001,'the battle sheet keeps the same shape');assert(h/8>=160,'sharp enough for a tall duck');
assert(a.ax===a.cw/2&&a.ay<a.ch&&a.h<a.ay);size('p_balloon');
// Every other battle sheet still reads as 90 by 96 cells, wrapped royal sheets included.
assert(game.includes("rw1 = compact.naturalWidth / 21, rh1 = a.wrap ? 96 : compact.naturalHeight / 8"));
for(const k of ['royal_colonel','royal_king','royal_queen'])assert.equal(size('raid_u_'+k)[0],1890);
// The patch file budget is checked per app version in duck-app-versions.cjs.
console.log('PASS bag duck art');
