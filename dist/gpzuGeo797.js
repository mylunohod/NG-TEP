/* Read-only document geometry. It is an historical, local-plane preview,
 * never an EGRN/CRS verification or evidence of complete restrictions. */
(function(root){
'use strict';
const node=typeof module==='object',G=()=>node?require('./map-engine'):root.Map30,D=()=>node?require('./land-doc-engine'):root.LandDocs,clip=()=>node?require('./vendor/clip'):root.polygonClipping;
const copy=x=>JSON.parse(JSON.stringify(x)),need=(a,m)=>{if(!a)throw Error(m)},finite=Number.isFinite,
 area=ps=>ps.reduce((s,p)=>s+p.reduce((a,r,i)=>a+(i?-1:1)*Math.abs(G().signed(r)),0),0),
 areaOK=(a,b)=>finite(a)&&finite(b)&&b>0&&Math.abs(a-b)<=Math.max(1,b*.005),
 clean=s=>String(s??'').replace(/[\u00a0\u202f]/g,' ').replace(/\r/g,''),
 layout=p=>p&&!p.ocr&&!p.suspect?clean(p.layout||p.text):'',
 num=s=>Number(s.replace(/\s/g,'').replace(',','.')),
 coords='([+-]?(?:\\d{1,3}(?: \\d{3})+|\\d+)[,.]\\d{1,8})',
 rowRE=new RegExp('^\\s*(\\d{1,8})\\s+'+coords+'\\s+'+coords+'\\s*$'),
 points=(t,closed)=>{
 const lines=t.split('\n'),heads=lines.map((l,i)=>/^\s*[XХ]\s+[YУ]\s*$/iu.test(l)?i:-1).filter(i=>i>=0);
 need(heads.length===1,'Не выделена единственная таблица X/Y.');
 const tail=lines.slice(heads[0]+1).map(l=>l.trim()).filter(Boolean),rs=[];
 for(const raw of tail){const m=raw.match(rowRE);need(m,'Неоднозначная строка координат; проверьте таблицу.');const x=num(m[2]),y=num(m[3]);need(finite(x)&&finite(y)&&Math.abs(x)<1e8&&Math.abs(y)<1e8,'Координата вне диапазона.');rs.push({id:m[1],point:[y,x]});}
 need(rs.length>=3&&rs.length<=201,'Количество координат вне диапазона.');
 const first=rs[0],last=rs[rs.length-1],isClosed=first.id===last.id&&first.point.every((v,i)=>v===last.point[i]);
 need(!closed||isClosed,'Нет явно замкнутого контура участка.');
 if(isClosed)rs.pop();
 need(new Set(rs.map(x=>x.id)).size===rs.length,'Повтор или неоднозначность номеров вершин.');
 const p=[[rs.map(r=>r.point)]];G().validatePoly(p[0]);return p;
};
const signature=p=>JSON.stringify([p.cad,p.region,p.polys,p.gpzu797?.declaredArea,p.gpzu797?.placementPolys,p.gpzu797?.doc,p.gpzu797?.parcelPage,p.gpzu797?.placementPage]);
function validateMetadata(p){
 const m=p.gpzu797;if(m==null)return p;
 need(m&&typeof m==='object'&&Object.keys(m).every(k=>['kind','declaredArea','coordinateArea','doc','parcelPage','placementPage','placementPolys','axis','historical','stamp'].includes(k))&&m.kind==='gpzu-coordinate-preview'&&m.historical===true&&m.axis==='Y/X'&&m.parcelPage===1&&typeof m.doc==='string'&&m.doc.trim().length>4&&m.doc.length<=500&&finite(m.coordinateArea)&&areaOK(m.coordinateArea,m.declaredArea)&&typeof m.stamp==='string'&&m.stamp.length<=100000,'Повреждён протокол геометрии ГПЗУ.');
 if(m.placementPolys!==null){need(m.placementPage===2&&Array.isArray(m.placementPolys)&&m.placementPolys.length===1,'Повреждена зона размещения ГПЗУ.');G().validatePoly(m.placementPolys[0]);}else need(m.placementPage===null,'Нет однозначной страницы зоны размещения.');return p;
}
function inspectMap(p){
 G().valid(p);validateMetadata(p);
 const m=p.gpzu797;
 need(m?.kind==='gpzu-coordinate-preview'&&m.historical===true&&m.axis==='Y/X'&&p.origin===null&&p.coverageIncomplete===true&&!p.egrnCrs66&&!p.geo60&&!p.cad48,'Историческая геометрия ГПЗУ не прошла проверку.');
 need(m.parcelPage===1&&typeof m.doc==='string'&&m.doc.trim().length>4&&m.doc.length<=500&&finite(m.coordinateArea)&&areaOK(m.coordinateArea,m.declaredArea)&&Math.abs(area(p.polys)-m.coordinateArea)<=.001&&m.stamp===signature(p),'Изменены исходные координаты, площадь или документ ГПЗУ.');
 if(m.placementPolys!==null){need(m.placementPage===2&&Array.isArray(m.placementPolys)&&m.placementPolys.length===1,'Неоднозначная зона размещения по ГПЗУ.');G().validatePoly(m.placementPolys[0]);const a=area(m.placementPolys),inA=area(clip().intersection(m.placementPolys,p.polys));need(a>0&&areaOK(inA,a),'Граница зоны размещения лежит за пределами участка.');need(p.zones.some(z=>z.kind==='pzz'&&z.mode==='check'&&JSON.stringify(z.polys)===JSON.stringify(m.placementPolys)),'Зона планируемого размещения не совпадает с исходной таблицей.');}
 else need(m.placementPage===null,'Нет однозначной страницы зоны размещения.');
 return p;
}
function extract(doc,s){
 const pages=doc?.pages||[],first=pages.find(p=>p.page===1),second=pages.find(p=>p.page===2),t=layout(first),t2=layout(second),g=s?.gip?.land||{},p=s?.planning?.site||{},reg=s?.opt?.region;
 need(doc?.kind==='gpzu'&&/^\s*Градостроительный план земельного участка/im.test(t),'Нужен читаемый титульный лист ГПЗУ, без OCR.');
 const begin=t.search(/Описание границ земельного участка\s*:/iu),end=t.search(/Кадастровый номер земельного участка\s*\(/iu);
 need(begin>=0&&end>begin,'Не найдена однозначная таблица границ участка на первой странице.');
 const endLand=t.search(/Площадь земельного участка\s*:?[ \t]*[\d ]+(?:[,.]\d+)?\s+(?:кв\.?\s*м|м[²2])/iu);
 need(endLand>end,'Не найдена площадь в документе.');
 const known=[...new Set(t.slice(end,endLand).match(/\b\d{2}:\d{2}:\d{6,7}:\d{1,12}\b/g)||[])];need(known.length===1,'Кадастровый номер титула неоднозначен.');
 const cad=G().number(known[0],reg),stateCads=[...new Set([g.cad,p.demo?'':p.cad,s?.decision35?.land?.main?.cad].flatMap(x=>D().cadastralList(x??'')))];
 need(s?.opt?.scope==='shared'&&s?.opt?.contour==='lot'&&stateCads.length===1&&stateCads[0]===cad&&!D().contextError(s,cad)&&!(s.decision35?.land?.mode==='project'&&(s.decision35.land.parts||[]).length),'Контур ГПЗУ не совпадает с единым участком проекта.');
 const am=t.slice(endLand).match(/^Площадь земельного участка\s*:?[ \t]*([\d ]+(?:[,.]\d+)?)\s+(?:кв\.?\s*м|м[²2])/iu),declaredArea=am?num(am[1]):NaN;
 const actualLand=[g.land,p.demo?null:p.land,s?.shared?.land].filter(x=>x!=null&&String(x).trim()!=='').map(x=>num(String(x)));
 need(finite(declaredArea)&&declaredArea>0&&actualLand.length&&actualLand.every(x=>finite(x)&&Math.abs(x-declaredArea)<=.01),'Площадь документа не совпадает с проектом.');
 const polys=points(t.slice(begin,end),true),coordinateArea=area(polys);need(areaOK(coordinateArea,declaredArea),'Расчётная площадь контура не совпадает с площадью ГПЗУ.');
 // The source is accepted by the document workflow, not inferred from a region or number.
 need(typeof g.gpzu==='string'&&g.gpzu.trim().length>4&&g.provenance?.gpzu?.parcel===cad&&g.provenance.gpzu.value===g.gpzu&&!D().stale(g,g.provenance.gpzu),'Сначала примите реквизиты этого ГПЗУ в проекте.');
 const sourceName=String(doc.name||'');
 need(g.provenance.gpzu.sources?.some(x=>x.kind==='gpzu'&&!x.ocr&&x.file===sourceName),'Реквизиты геометрии не совпадают с принятым документом.');
 const refs=D().extract(pages,sourceName,'gpzu').found.filter(x=>x.key==='gpzu'&&!x.ocr&&x.bound&&x.parcel===cad);
 need(refs.length===1&&refs[0].value===g.gpzu,'Номер или дата загруженного ГПЗУ отличаются от принятых реквизитов.');
 const docName=(g.gpzu+' · '+sourceName).slice(0,500);
 let placementPolys=null,placementReason='';
 if(/Информация о границах зоны планируемого размещения объекта капитального\s+строительства в соответствии с утвержденным проектом планировки территории/iu.test(t)&&t2){
  try{const he=t2.search(/Обозначение\s+Перечень координат характерных точек/iu),en=t2.search(/Реквизиты проекта планировки территории/iu);need(he>=0&&en>he,'Не выделена отдельная таблица зоны размещения.');const q=points(t2.slice(he,en),false),a=area(q);need(areaOK(area(clip().intersection(q,polys)),a),'Зона размещения существенно выходит за границу участка.');placementPolys=q;}catch(e){placementReason='Зона размещения не прочитана однозначно: '+e.message;}
 }
 const map={cad,region:reg,origin:null,source:('ГПЗУ · '+docName+' · исторический контур по координатам стр. 1 · локальные метры, Y/X; СК не установлена, не для совмещения слоёв; актуальность и комплектность ограничений не подтверждены').slice(0,3000),polys,zones:placementPolys?[{name:'Зона планируемого размещения ОКС по ППТ · ГПЗУ стр. 2 · историческая, режим требует проверки',kind:'pzz',mode:'check',polys:placementPolys}]:[],coverageIncomplete:true,opt:{...G().defaults,price:null,cost:null,extra:0,setback:0},gpzu797:{kind:'gpzu-coordinate-preview',declaredArea,coordinateArea,doc:g.gpzu,parcelPage:1,placementPage:placementPolys?2:null,placementPolys,axis:'Y/X',historical:true,stamp:''}};
 map.gpzu797.stamp=signature(map);inspectMap(map);
 return {map,reason:placementReason};
}
function attach(state,doc){
 try{const x=extract(doc,state),p=x.map,db=state.maps30||[];
 if(db.some(q=>q.region===p.region&&q.cad===p.cad))return {state,added:false,reason:'Существующая карта не заменена; сравните её с таблицей ГПЗУ.'};
 const next=copy(state);next.maps30=[...db,p];G().checkDB(next.maps30);
 return {state:next,added:true,reason:'Прочитан контур ГПЗУ, стр. 1'+(p.gpzu797.placementPolys?' и зона размещения по ППТ, стр. 2':'')+'. Локальная схема; ограничения и актуальность требуют сверки. '+x.reason};
 }catch(e){return {state,added:false,reason:e.message||'Контур ГПЗУ не прочитан.'};}
}
const api={attach,extract,inspectMap,validateMetadata,areaOK};
if(node)module.exports=api;else root.GpzuGeo797=api;
})(typeof window==='undefined'?globalThis:window);
