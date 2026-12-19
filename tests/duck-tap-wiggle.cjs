// A tapped building squirms, settles exactly where it stood, and big buildings move less than small ones.
const fs=require('node:fs'),assert=require('node:assert/strict');
const s=fs.readFileSync(__dirname+'/../features/duck-base/game.js','utf8'),a=s.indexOf('var TAP_WIGGLE'),b=s.indexOf('function wobble(o)');
const {w,len}=new Function('B',s.slice(a,b)+'return{w:tapWiggle,len:TAP_WIGGLE};')({hq:{size:4},slingshot:{size:2},wall:{size:1}});
const peak=k=>{let m=0;for(let t=0;t<len;t+=8){const q=w({k,tapAt:1000},1000+t);assert(Math.abs(q.lean)<.4&&q.sx>.7&&q.sy>.7&&q.hop>=0&&q.hop<.3);m=Math.max(m,Math.abs(q.lean));}return m;};
assert(peak('slingshot')>.15&&peak('hq')<peak('slingshot')&&peak('hq')>.1);
assert.equal(w({k:'hq'},1e12),null);assert.equal(w({k:'hq',tapAt:1000},1000+len),null);
const end=w({k:'wall',tapAt:1000},1000+len-1);assert(Math.abs(end.lean)<.002&&Math.abs(end.sy-1)<.002&&end.hop===0,'no snap at the end');
console.log('PASS tap wiggle');
