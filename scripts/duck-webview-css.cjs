'use strict';
// Add explicit fallbacks before supported CSS declarations, not after them.
// Only process style blocks; never change JS, attributes, text, or stored game data.
function withFallbacks(html){
 return html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,(_,open,css,close)=>{
  css=css.replace(/([;{]\s*)inset\s*:\s*((?:(?:-?(?:\d*\.)?\d+(?:px|%|vh|vw|rem|em)?|auto)\s*){1,4})(!important\s*)?(?=;|})/gi,(match,prefix,value,important='')=>{
   const v=value.trim().split(/\s+/);if(v.length<1||v.length>4)return match;
   const [t,r=t,b=t,l=r]=v;
   const explicit=[['top',t],['right',r],['bottom',b],['left',l]].map(([k,x])=>k+':'+x+important+';').join('');
   return prefix+explicit+'inset:'+value+important;
  });
  // Dynamic viewport units postdate old WebViews; retain vh/vw first.
  css=css.replace(/([;{]\s*)([\w-]+)\s*:\s*([^;{}]*\b\d+(?:\.\d+)?dv[hw]\b[^;{}]*)(?=;|})/gi,(match,prefix,prop,value)=>prefix+prop+':'+value.replace(/(\d)dv([hw])\b/gi,'$1v$2')+';'+prop+':'+value);
  return open+css+close;
 });
}
module.exports={withFallbacks};
