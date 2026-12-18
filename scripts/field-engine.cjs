// Copies the battle source (sections 02, 03, 04 and 08 of features/duck-base/game.js) into the raid server, so both
// replay the same battle. Run it after changing any of those sections, and deploy the server before the game patch.
// Usage: node scripts/field-engine.cjs <checkout of the raid server>/functions/game.js
const fs=require('node:fs'),path=require('node:path');
const game=fs.readFileSync(path.join(__dirname,'../features/duck-base/game.js'),'utf8'),file=process.argv[2];
const source=['02-data','03-home','04-battle','08-field'].map(name=>{const a=game.indexOf('// ---- src/'+name+'.js ----\n');if(a<0) throw Error(name);return game.slice(a,game.indexOf('\n// ---- src/',a+10)+1);}).join('');
const server=fs.readFileSync(file,'utf8'),head='const fieldSource = [\n',a=server.indexOf(head),b=server.indexOf("\n].join('\\n');",a);
if(a<0||b<0) throw Error('Not the raid server');
const next=server.slice(0,a+head.length)+source.split('\n').map(line=>JSON.stringify(line)).join(',\n')+server.slice(b);
fs.writeFileSync(file,next);
console.log(next===server?'Already in step':'Updated '+file);
