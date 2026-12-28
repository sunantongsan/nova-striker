'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {withFallbacks}=require('../scripts/duck-webview-css.cjs');
const source=fs.readFileSync(require.resolve('../features/duck-base/clan-island/webview-compat.js'),'utf8');
test('older WebView CSS keeps explicit edges before inset, dynamic viewport fallbacks, and script unchanged',()=>{
 const input='<head><style>.a{inset:0;min-height:100dvh}.b{inset:6% 8%!important}.c{inset:-20% auto -20% -60%;}</style><script>const t="inset:0"</script></head>';
 const s=withFallbacks(input);
 assert.match(s,/top:0;right:0;bottom:0;left:0;inset:0/);
 assert.match(s,/min-height:100vh;min-height:100dvh/);
 assert.match(s,/top:6%!important;right:8%!important;bottom:6%!important;left:8%!important;inset:6% 8%!important/);
 assert.match(s,/top:-20%;right:auto;bottom:-20%;left:-60%;inset:-20% auto -20% -60%/);
 assert.ok(s.includes('<script>const t="inset:0"</script>'));
});
test('fallback APIs are installed only when absent and UUID remains cryptographic; no persistent storage',()=>{
 const context=vm.createContext({});
 vm.runInContext(`
  class N {constructor(doc){this.ownerDocument=doc;this.children=[];this.nodeType=1;} get firstChild(){return this.children[0];} appendChild(n){if(n.nodeType===11){for(const a of n.children.slice())this.appendChild(a);n.children=[];}else {if(n.parent)n.parent.removeChild(n);this.children.push(n);n.parent=this;}return n;} removeChild(n){this.children.splice(this.children.indexOf(n),1);n.parent=null;return n;}}
  class E extends N{};class F extends N{constructor(d){super(d);this.nodeType=11;}}
  const doc={createDocumentFragment(){return new F(this);},createTextNode(s){const n=new N(this);n.nodeType=3;n.text=s;return n;}};
  let seeds=0;window={document:doc,Element:E,DocumentFragment:F,crypto:{getRandomValues(a){seeds++;a.fill(7);return a;}}};
  delete Object.hasOwn;delete Array.prototype.at;
 `,context);
 vm.runInContext(source,context);
 assert.equal(vm.runInContext('Object.hasOwn({a:1},"a")&&!Object.hasOwn(Object.create({a:1}),"a")',context),true);
 assert.equal(vm.runInContext('[1,2,3].at(-1)',context),3);
 assert.equal(vm.runInContext('window.crypto.randomUUID()',context),'07070707-0707-4707-8707-070707070707');
 assert.equal(vm.runInContext('seeds',context),1);
 assert.equal(vm.runInContext('const a=new E(doc), b=new E(doc); a.appendChild(b);a.replaceChildren(b,"hello");a.children.length===2&&a.children[0]===b&&a.children[1].text==="hello"',context),true);
 vm.runInContext('const native=E.prototype.replaceChildren;',context);
 vm.runInContext(source,context);
 assert.equal(vm.runInContext('native===E.prototype.replaceChildren',context),true);
});
