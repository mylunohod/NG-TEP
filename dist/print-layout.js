/* Read-only preparation of the isolated print DOM: one page contract, safe column percentages. */
(function(root){
'use strict';
const pageCSS='@page{size:A4 portrait;margin:15mm}';
function normalizeWidths(widths){
 const values=widths.map(v=>typeof v==='string'&&/^\s*\d+(?:\.\d+)?%\s*$/.test(v)?Number(v.trim().slice(0,-1)):typeof v==='number'&&Number.isFinite(v)&&v>0?v:null);
 const count=values.length;if(!count)return [];
 const known=values.reduce((sum,v)=>sum+(v??0),0),missing=values.filter(v=>v==null||v<=0).length;
 const fallback=missing?(known<100?(100-known)/missing:100/count):0;
 const weights=values.map(v=>v>0?v:fallback||100/count);
 const total=weights.reduce((sum,v)=>sum+v,0);let used=0;
 return weights.map((v,i)=>{const a=i===count-1?Math.round((100-used)*1e6)/1e6:Math.round(v/total*100*1e6)/1e6;used+=a;return a;});
}
function prepare(container){
 if(!container)return;
 for(const table of container.querySelectorAll('table')){
  const cols=[...table.querySelectorAll(':scope > colgroup > col')];
  if(!cols.length)continue;
  const widths=normalizeWidths(cols.map(c=>c.style.width||c.getAttribute('width')||''));
  cols.forEach((c,i)=>{c.removeAttribute('width');c.style.width=widths[i]+'%';});
  table.setAttribute('data-print-cols','normalized');
 }
}
function css(text=''){return String(text).replace(/@page\s*\{[^{}]*\}/g,'')+'\n'+pageCSS;}
const api={pageCSS,normalizeWidths,prepare,css};
if(typeof module==='object')module.exports=api;else root.PrintLayout67=api;
})(globalThis);
