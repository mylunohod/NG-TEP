(function(root){
'use strict';
const R=root.Review34||(typeof module==='object'?require('./review34-engine'):null);
const G=root.Map30||(typeof module==='object'?require('./map-engine'):null);
function report(s,z){
 const raw=R.geometry(s,z.t.land), c=z.land, ids=[...new Set([...R.cad(s.planning?.site?.cad),...R.cad(s.gip?.land?.cad),...R.cad(c.main?.cad)])];
 const known=(s.maps30||[]).filter(p=>ids.includes(p.cad)&&p.region===s.opt.region&&!/^Учебный контур/.test(p.source||''));
 const p=raw.p||(known.length===1?known[0]:null);
 if(!p)return {reason:raw.reason,ready:false,p:null};
 const g=raw.g||G.geometry(p), composite=s.opt.scope==='separate'||ids.length!==1||c.active==='project'&&(c.parts?.length>0||c.project!==c.legal)||z.splitMismatch;
 const noReg=[s.gip?.land?.regStatus,s.planning?.site?.regStatus].includes('Градостроительный регламент не установлен');
 const ready=!!raw.applied&&!composite&&!noReg&&c.main?.checked===true&&z.checks?.reg?.pinned===true;
 const reason=composite?'Показан только участок '+p.cad+'. Для всего варианта нужны координаты остальных частей и подтверждённая граница.':
  noReg?'Градостроительный регламент не установлен. Контур посадки не подтверждён.':
  raw.differs?raw.reason:!c.main?.checked?'Сверьте границу и реквизиты участка.':
  !raw.reviewed?'Подтвердите состав слоёв, отступы и режимы ограничений.':
  !z.checks?.reg?.pinned?'Подтвердите применимый градостроительный регламент.':
  !raw.applied?'После сверки примените карту: «Участок и ограничения», блок «Сверка слоёв».':'Площадь по введённым и сверенным ограничениям, не гарантия посадки здания.';
 return {p,g,ready,reason,composite,available:ready?g.free:null,metres:G.projection(p.origin)};
}
function shape(m){
 if(!m.p)return '';
 const {p,g,ready}=m,pts=p.polys.flat(2), xs=pts.map(t=>t[0]),ys=pts.map(t=>t[1]), loX=Math.min(...xs),hiX=Math.max(...xs),loY=Math.min(...ys),hiY=Math.max(...ys);
 const w=540,h=265,k=Math.min((w-34)/(hiX-loX),(h-34)/(hiY-loY));
 const point=([x,y])=>[(w/2+(x-(loX+hiX)/2)*k).toFixed(2),(h/2-(y-(loY+hiY)/2)*k).toFixed(2)].join(',');
 const path=r=>'M'+r.map(point).join('L')+'Z', polys=a=>a.map(poly=>poly.map(path).join('')).join('');
 const edge=polys(p.polys), shades={check:'#7954af',foot:'#bd6f0b',ban:'#b84132',allow:'#588196'};
 return '<svg class="fit43svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Граница участка и известные слои. Полнота ограничений указана рядом.">'+
 '<defs><clipPath id="fit43Boundary">'+p.polys.map(poly=>'<path d="'+polys([poly])+'" clip-rule="evenodd"/>').join('')+'</clipPath></defs>'+
 '<path d="'+edge+'" fill="#eaf1f7" fill-rule="evenodd"/><g clip-path="url(#fit43Boundary)">'+
 (ready?'<path d="'+g.cells.map(path).join('')+'" fill="#b9e8d4"/>':'')+
 p.zones.filter(z=>z.mode!=='allow').map(z=>'<path d="'+polys(z.polys)+'" fill="'+shades[z.mode]+'" fill-opacity=".29" fill-rule="evenodd" stroke="'+shades[z.mode]+'" stroke-width="1"/>').join('')+'</g>'+
 '<path d="'+edge+'" fill="none" stroke="#1b374f" stroke-width="2"/>'+
 G.designs48(p).map(q=>'<path fill-rule="evenodd" d="'+polys([q])+'" fill="#326ec8" fill-opacity=".18" stroke="#326ec8" stroke-dasharray="5 3" stroke-width="2"/>').join('')+(p.cad48?.lines||[]).map(l=>'<polyline points="'+l.points.map(point).join(' ')+'" stroke="'+(l.kind==='red'?'#bc2538':'#506b7e')+'" stroke-dasharray="5 3" fill="none"/>').join('')+'</svg>';
}
const api={report,shape};
if(typeof module==='object')module.exports=api;else root.Fit43=api;
})(globalThis);
