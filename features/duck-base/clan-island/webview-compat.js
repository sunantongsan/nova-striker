/* Staging compatibility for older Android System WebView. No game-state access. */
(function(root){
  'use strict';
  if(typeof root.document!=='object')return;
  const define=(obj,key,value)=>{if(typeof obj[key]!=='function')Object.defineProperty(obj,key,{value,writable:true,configurable:true});};
  // Chrome 83 lacks ParentNode.replaceChildren. Preserve the DOM operation:
  // convert arguments to nodes, then atomically replace the existing children.
  function replaceChildren(){
    const doc=this.ownerDocument||this,frag=doc.createDocumentFragment();
    // Validate insertion before touching the destination in normal game usage.
    for(let i=0;i<arguments.length;i++){
      const v=arguments[i];frag.appendChild(v&&typeof v.nodeType==='number'?v:doc.createTextNode(String(v)));
    }
    while(this.firstChild)this.removeChild(this.firstChild);
    this.appendChild(frag);
  }
  define(root.Element.prototype,'replaceChildren',replaceChildren);
  define(root.DocumentFragment.prototype,'replaceChildren',replaceChildren);
  define(Object,'hasOwn',function(obj,key){
    if(obj==null)throw new TypeError('Cannot convert undefined or null to object');
    return Object.prototype.hasOwnProperty.call(Object(obj),key);
  });
  define(Array.prototype,'at',function(i){
    if(this==null)throw new TypeError('Array.prototype.at called on null or undefined');
    const o=Object(this),n=Math.min(Math.max(Math.trunc(Number(o.length))||0,0),Number.MAX_SAFE_INTEGER);
    let k=Math.trunc(Number(i))||0;if(k<0)k+=n;return k<0||k>=n?undefined:o[k];
  });
  // Cryptographic UUIDs only, not Math.random. Never change an existing API.
  if(root.crypto&&typeof root.crypto.getRandomValues==='function')define(root.crypto,'randomUUID',function(){
    const a=new Uint8Array(16);root.crypto.getRandomValues(a);
    a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;
    const h=Array.from(a,x=>x.toString(16).padStart(2,'0')).join('');
    return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
  });
})(window);
