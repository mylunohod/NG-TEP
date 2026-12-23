(function(root){
'use strict';
const node=typeof module==='object';
const G=node?require('./map-engine'):root.Map30;
const reject=t=>{throw Error(t)};
const cadPat=/^\d{2}:\d{2}:\d{6,7}:\d{1,12}$/;
const clean=v=>String(v??'').replace(/[\u00a0\u202f]/g,' ').replace(/[^\S\n]+/g,' ').trim();
const unavailable=/^(?:нет(?: данных| сведений)?|не (?:указан[оа]?|установлен[оа]?|выявлен[оа]?|обнаружен[оа]?)|отсутству(?:ет|ют)|—|-|\s*)$/i;
function iso(v){
 const m=/^(\d{2})\.(\d{2})\.(\d{4})$/.exec(v)||/^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
 if(!m)return '';
 const d=m[1].length===4?m[1]+'-'+m[2]+'-'+m[3]:m[3]+'-'+m[2]+'-'+m[1];
 return Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d?d:'';
}
function parse(pages,file,region,expected='',project={}){
 if(!Array.isArray(pages)||!pages.length||pages.length>250||pages.some(p=>p.ocr))reject('Требуется читаемый текст НСПД, не OCR.');
 if(pages.some(p=>p.suspect||!String(p.text||'').trim()))reject('Есть страницы без читаемого текста. Извлеките текст по оригиналу; полнота справки не проверена.');
 const lines=pages.flatMap((p,i)=>clean(p.text).split(/\r?\n/).map(x=>({text:clean(x),page:p.page||i+1}))).filter(x=>x.text);
 if(lines.length>30000||lines.reduce((n,x)=>n+x.text.length,0)>1500000)reject('Справка слишком большая; используйте один участок.');
 if(!lines.some(l=>/градостроительная\s+проработка\s+онлайн|^справка\s+о\s+земельном\s+участке\s+с\s+кадастровым\s+номером/i.test(l.text)))reject('Заголовок «Градостроительная проработка онлайн» не найден. Проверьте вид документа.');
 const raw=(r,scope=lines)=>scope.filter(l=>r.test(l.text)).map(l=>({...l,value:clean(l.text.replace(r,''))}));
 const identity=raw(/^(?:справка о земельном участке с кадастровым номером\s*:\s*)|^кадастровый\s+номер(?:\s+(?:земельного\s+участка|зу|объекта\s+анализа))?\s*(?::|—|–|\s)\s*/i);
 if(!identity.length||identity.some(x=>!cadPat.test(x.value)))reject('Не найден однозначный кадастровый номер обследуемого участка. Проверьте заголовок; запишите строку «Кадастровый номер земельного участка: …».');
 const ids=[...new Set(identity.map(x=>x.value))];if(ids.length!==1)reject('В справке несколько кадастровых номеров. Разделите документы по участкам.');
 const cn=ids[0];G.number(cn,region);
 // Extract cadastral attributes only from the main identity page, before secondary sections.
 // Other pages can describe overlapping/adjacent objects; their area/address/VRI are not target fields.
 const main=lines.filter(x=>x.page===identity[0].page);
 const stop=main.findIndex(x=>/^(?:сведения\s+(?:об\s+объектах\s+недвижимости|о\s+(?:смежных|соседних|иных|пересекающих|территориальных|зонах|ограничениях))|пересечения\s+границ|смежные\s+(?:земельные\s+)?участки|соседние\s+(?:земельные\s+)?участки|территориальные\s+зоны|зоны\s+с\s+особыми\s+условиями\s+использования\s+территории)\s*[:.]?$/i.test(x.text));
 const primary=stop<0?main:main.slice(0,stop);
 
 if(expected&&expected!==cn)reject('Кадастровый номер справки не совпадает с запросом.');
 checkProject(project,cn,region);
 const evidence={cad:{page:identity[0].page,quote:identity[0].text}},errors=['Сведения НСПД справочные. Полнота слоёв, координаты, площадь пересечений и режимы не подтверждены.'];
 const get=(name,pat,convert=x=>x)=>{
  const candidates=raw(pat,primary).filter(x=>!unavailable.test(x.value)).map(x=>({...x,v:convert(x.value)})).filter(x=>x.v!==null&&x.v!=='');
  const uniq=[...new Set(candidates.map(x=>String(x.v)))];
  if(uniq.length>1){errors.push('Противоречивые сведения: '+name+'. Не перенесено: '+uniq.slice(0,4).join(' / '));return null}
  if(!uniq.length)return null;
  const x=candidates[0];evidence[name]={page:x.page,quote:x.text.slice(0,800)};return x.v;
 };
 const areaValue=v=>{const m=/^(\d+(?: \d{3})*(?:[,.]\d+)?)\s*(м²|м2|кв\.?\s*м\.?|га)$/i.exec(v);if(!m)return null;const n=Number(m[1].replace(/ /g,'').replace(',','.'))*(m[2].toLowerCase()==='га'?10000:1);return Number.isFinite(n)&&n>0&&n<=1e10?n:null};
 const bounded=v=>v.length<=800?v:null;
 const address=get('address',/^(?:адрес(?:\s+земельного\s+участка)?|местоположение\s+земельного\s+участка)\s*(?::|—|–)\s*/i,bounded);
 const verified=get('land',/^площадь(?:\s+(?:земельного\s+участка|зу))?(?:\s+по\s+егрн)?\s*(?::|—|–)\s*/i,areaValue);
 const use=get('vriText',/^(?:вид\s+разреш[её]нного\s+использования(?:\s+земельного\s+участка)?|разреш[её]нное\s+использование\s*\(по\s+документу\)|ври)\s*(?::|—|–)\s*/i,bounded);
 const category=get('category',/^категория\s+земель\s*(?::|—|–)\s*/i,bounded);
 const when=get('date',/^дата\s+(?:формирования(?:\s+справки|\s+отч[её]та)?|подготовки(?:\s+справки|\s+отч[её]та)?)\s*(?::|—|–)\s*/i,iso)||'';
 const pzz=[...new Set(raw(/^территориальная\s+зона(?:\s+пзз)?\s*(?::|—|–)\s*/i).map(x=>x.value).filter(x=>!unavailable.test(x)&&x.length<=800))].slice(0,100);
 // Only label-bearing text: never create geometry or assert absence.
 const zones=raw(/^(?:ЗОУИТ(?:\s+\d+)?|зона\s+с\s+особыми\s+условиями\s+использования\s+территории)\s*(?::|—|–)\s*/i)
  .filter(x=>!unavailable.test(x.value)&&x.value.length<=800).slice(0,500).map(x=>({name:x.value,reg:'',amount:null,status:'Справка НСПД · геометрия не проверена',restriction:'Стр. '+x.page+' · '+x.text.slice(0,800)}));
 if(!zones.length)errors.push('Явные строки ЗОУИТ не извлечены. Это не означает отсутствия ограничений.');
 if(!when)errors.push('Дата справки не распознана либо противоречива; дата получения не заменяет её.');
 if(!verified)errors.push('Явно указанная площадь с единицей не найдена или противоречива.');
 return {card:{cad:cn,region,channel:'nspd',coverageIncomplete:true,file:String(file||'Справка НСПД').slice(0,800),when,received:new Date().toISOString(),address:address||'',status:'Справочные сведения НСПД',category:category||'',use:use||'',verified,declared:null,cost:null,costDate:'',area:null,pzz,zones,errors,evidence},shape:null,map:null,intersections:null,sample:false,supported:true};
}
function checkProject(s,cn,region){
 if(s.opt?.region&&s.opt.region!==region)reject('Территория справки отличается от проекта.');
 if(s.opt?.scope&&s.opt.scope!=='shared')reject('Справка относится к одному ЗУ — выберите общий расчётный контур.');
 const other=[s.gip?.land?.cad,s.planning?.site?.demo?'':s.planning?.site?.cad,s.decision35?.land?.main?.cad].filter(x=>String(x||'').trim());
 if(other.some(x=>String(x).trim()!==cn))reject('Кадастровый номер проекта не совпадает со справкой. Сохранение заблокировано.');
}
const api={parse,checkProject};if(node)module.exports=api;else root.NSPD74=api;
})(globalThis);
