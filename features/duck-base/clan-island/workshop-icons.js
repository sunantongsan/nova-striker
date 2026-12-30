/* Duck Clans' original inventory art. UI only, no equip or battle mutations. */
(function(root, factory) {
  'use strict';
  const api = factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  else root.DuckWorkshopIcons=api;
})(typeof window==='object'?window:globalThis, function(){
  'use strict';
  const CELL=160, HOUSE_IDS=[40,41,42,43,44,45,46,47,48,50,51,52,53,54,55,56,57,58,60,61,62,63,64,65,66,67,68,69];
  function region(id) {
    if(!Number.isInteger(id)||id<0)return null;
    let i,cols,file;
    if(id<39){i=id>=19?id-19:id;cols=5;file=id>=19?'kit_inventions_icons.webp':'kit_classic_icons.webp';}
    else {i=HOUSE_IDS.indexOf(id);if(i<0)return null;cols=7;file='kit_household_icons.webp';}
    return {file,x:i%cols*CELL,y:Math.floor(i/cols)*CELL,w:CELL,h:CELL,width:cols*CELL,height:4*CELL};
  }
  // Returns 'wait' until the atlas is ready, 'fallback' on failure, 'drawn' on success.
  // Reuse the caller's existing cache. Never cache the legacy icon while the new
  // atlas is still decoding. A missing image falls back without endless polling.
  function draw(g,id,load,ready,rect) {
    const r=region(id);
    if(!r)return 'fallback';
    let im;
    try{im=load(r.file);}catch{return 'fallback';}
    if(!im)return 'fallback';
    if(im.complete&&(im.naturalWidth!==r.width||im.naturalHeight!==r.height))return 'fallback';
    if(!ready(im))return 'wait';
    const size=Math.min(rect.w,rect.h);
    g.drawImage(im,r.x,r.y,r.w,r.h,rect.x+(rect.w-size)/2,rect.y+(rect.h-size)/2,size,size);
    return 'drawn';
  }
  // Apply to a staging copy of the full existing game; refuse unsupported code.
  // The exact hook is only the workshop's 150x116 icon canvas (not the RTS atlas).
  function inject(source){
    const marker="  function iconBox(i){",hook="    function cut(){\n";
    if(typeof source!=='string'||source.split(marker).length!==2)throw Error('Unsupported workshop icon hook');
    const start=source.indexOf(marker),at=source.indexOf(hook,start)+hook.length;
    if(at<hook.length||at-start>500)throw Error('Unsupported workshop icon hook');
    return source.slice(0,at)+[
      "      if(window.DuckWorkshopIcons){",
      "        var card=document.createElement('canvas');card.width=150;card.height=116;",
      "        var visual=window.DuckWorkshopIcons.draw(card.getContext('2d'),i,img,ready,{x:2,y:2,w:146,h:112});",
      "        if(visual==='wait')return null;",
      "        if(visual==='drawn')return kitIcons[key]=card;",
      "      }",
      ""
    ].join('\n')+source.slice(at);
  }
  return Object.freeze({region,draw,inject});
});
