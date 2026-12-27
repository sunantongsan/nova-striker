// Regression: renderer only. Use: node tests/duck-map-raid-render.cjs [path/to/game.js]
const fs=require('node:fs'), assert=require('node:assert/strict'), path=require('node:path'), vm=require('node:vm');
const file=process.argv[2]||path.join(__dirname,'../features/duck-base/game.js');
const game=fs.readFileSync(file,'utf8'); new vm.Script(game);
function between(a,b){const x=game.indexOf(a),y=game.indexOf(b,x+a.length);assert(x>=0&&y>x,a);return game.slice(x,y);}
function mapTest(){
  let pending=[], requested=[], calls=[], overlays=0, ordinary=0;
  const oldTile={},oldSmall={},LAND={tiles:new Map([['0:0:20:320:1,1',oldTile]]),small:[oldSmall],seen:'0:0'};
  const env={LAND,LAND_ART:{},LAND_COLS:3,LAND_ROWS:2,LAND_WIDE:104,LAND_TALL:64,OPENING:null,dirty:false,
    screen:'home',R:null,placing:{k:'wall'},moving:null,CUR:{art:'bay',sky:'#fff'},MAP:90,cam:{s:17,x:0,y:0},view:{w:1200,h:600,dpr:1},
    cameraFrame:{},gesture:null,crowdedRaid:false,fieldChanged(){},drawGround:null,
    ctx:{getTransform:()=>({a:1}),save(){},restore(){},fillRect(){},drawImage(im){assert(im.ok);calls.push(im.src)}},
    plotMask(){return []},areaOutline(){overlays++},paintDeployZone(){overlays++},groundTheme(){ordinary++;throw Error('art map incorrectly uses canvas tile cache')},
    toScreen(){return{x:600,y:300}},now(){return 1000},
    Image:class {constructor(){this.naturalWidth=1600;} set src(v){this._src=v;requested.push(v)} get src(){return this._src} decode(){return {then:(ok)=>pending.push(ok)}}}
  };
  const ground=between('function drawLandOverlays()','\nmakeDecor =');
  const art=between('function landArt(name)','\npaintGround =');
  const boot=new Function('env','with(env){'+ground+'\n'+art+';return {draw:drawGround,art:landArt};}');
  const api=boot(env);env.OPENING={images:new Set(),warm:false,visible:false};api.draw();assert.equal(env.OPENING.visible,false,'never unlock an undrawn map');assert.equal(pending.length,1);pending.shift()();api.draw();assert(env.OPENING.visible&&env.OPENING.warm,'overview must satisfy the base gate');for(let i=0;i<10;i++)api.draw();assert.equal(requested.length,1,'optional sharp tiles must wait until base opens');env.OPENING=null;
  for(let i=0;i<100;i++)api.draw();
  assert.equal(requested.length,1);assert.equal(pending.length,0);assert(calls.length>=100);
  env.cameraFrame=null;env.placing=null;
  for(let i=0;i<6;i++){api.draw();assert.equal(pending.length,1);for(let j=0;j<10;j++)api.draw();assert.equal(pending.length,1);pending.shift()();}
  api.draw();assert.equal(requested.length,7);assert.equal(pending.length,0);
  assert.equal(LAND.tiles.get('0:0:20:320:1,1'),oldTile);assert.equal(LAND.small[0],oldSmall);assert.equal(LAND.seen,'0:0');
  assert.equal(ordinary,0);assert(overlays>=100);
  env.screen='raid';env.R={pick:'fan',over:false};const o=overlays;api.draw();assert.equal(overlays,o+1);
  return {overview:1,sharp:6,parallelDecodes:1,proceduralCachePreserved:true,overlayPreserved:true};
}
const poses=between('var ATK_POSE =','// ---------- shots and effects');
const gusts=new Function('var cam={s:40};'+poses+';return ATK_POSE.blow;')();
function wind(n){let strokes=0,segments=0;const c={beginPath(){},moveTo(){},lineTo(){segments++},stroke(){strokes++}};
  for(let i=0;i<n;i++)gusts(.35).over(c,100,100,1,0,.35,{h:.75});
  assert.equal(strokes,n);assert.equal(segments,n*3);assert.equal(c.globalAlpha,1);
  return {units:n,strokes,segments};}
const split=between('function spawnAround(t, kind, n, r)','\nfunction step(');
const create=new Function('var MAP=90,R={online:false,troops:[],fx:[],nextDuck:0}, U={fanlet:{hp:45}},clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),battleClock=()=>0;'+split+';return function(n){for(let i=0;i<n;i++)spawnAround({x:20,y:20}, "fanlet",6,1);return R.troops;};')();
assert.equal(create(12).length,72);
const shot=between('function drawShot(s)','// Only merge the visual burst');
const projectile=new Function("var view={w:800,h:400},cam={s:40},SHOT={pebble:['#000',3.5]}, drawn=0, trails=0, ctx={beginPath(){},ellipse(){},arc(){},fill(){drawn++},stroke(){}},toScreen=(x,y,z)=>({x,y}),trailFx=()=>trails++;"+shot+";return function(){const shots=[{kind:'pebble',x:100,y:100},{kind:'pebble',x:-1000,y:100},{kind:'pebble',x:1000,y:100}];shots.forEach(drawShot);return {drawn,trails,shots};};")()();
assert.equal(projectile.drawn,2,'only on-screen shadow and projectile');assert.equal(projectile.trails,3,'trail update preserved');assert.equal(projectile.shots.length,3);
console.log(JSON.stringify({file,testMap:mapTest(),fullCapacity:360,fanParents:12,fanChildren:72,wind:[wind(72),wind(360)],projectiles:{drawn:projectile.drawn,trails:projectile.trails}},null,2));
