(function(root){
'use strict';
const node=typeof module==='object',E=node?require('./rso-engine'):root.RSOEngine,X=node?require('./executive42'):root.Executive42;
const ok='Проверка расчётной базы отмечена пользователем',valid=Number.isFinite, nonempty=v=>typeof v==='string'&&v.trim().length>0,meaningful=v=>nonempty(v)&&v.trim().length>=3&&!/^(?:[-—–?.\s]+|нет(?: данных| документа| сведений)?|не (?:проверено|указано|задано|установлено)|неизвестно|уточнить|unknown|n\/a|б\/?н)$/i.test(v.trim());
function row(key,a){
 const l=X.line(key,a),c=a.c||{},stale=l.stale,na=l.na&&meaningful(c.basis),naRequested=c.mode==='na',r=a.compared;
 const under=a.warnings.some(w=>w.startsWith('Запрос ниже ')),over=a.warnings.some(w=>w.startsWith('Запрос превышает '));
 const full=a.status==='Расчётный лист для проверки ГИПом',reviewed=full&&a.review===ok&&!stale;
 const req=stale||naRequested?null:a.requested,lim=naRequested?null:l.limit;
 const missing=[];if(a.schemeConflict)missing.push('Согласовать схему инженерного обеспечения и применимость сети');if(naRequested){if(!na)missing.push('Указать основание неприменимости')}else{
 if(stale)missing.push('Повторить сверку расчёта');
 if(!full)missing.push(l.display==null?'Заполнить исходные данные расчёта':'Уточнить предварительную оценку / неполный расчёт');
 if(!E.filled66(c.basis))missing.push('Основание расчёта');
 if(!E.filled66(c.org)||!E.filled66(c.point))missing.push('Организация и точка подключения');
 if(full&&!reviewed&&!stale)missing.push('Отметка профильного специалиста');
 if(!valid(req)||!E.filled66(c.basis34))missing.push('Запрос и его обоснование');
 if(!valid(lim))missing.push('Подтверждённый лимит ТУ');
 if(valid(lim)&&['water','sewer','fire'].includes(key)&&a.tuIssue66!=='')missing.push('Сверка режима и границы ТУ');
 }
 let tone='wait',status='Нужно уточнить';
 if(a.schemeConflict){tone='risk';status='Конфликт схемы — перепроверить'}else if(na){tone='na';status='Не требуется по основанию'}
 else if(naRequested){status='Указать основание неприменимости'}
 else if(stale){tone='risk';status='Перепроверить расчёт'}
 else if(under||over||l.shortage){tone='risk';status=l.shortage?'Дефицит по ТУ':under?'Запрос ниже потребности':'Запрос выше лимита'}
 else if(!full){status=l.display==null?'Нет расчётных данных':'Предварительно / неполный расчёт'}
 else if(a.requestIssue89){status='Уточнить запрос'}
 else if(a.tuIssue66){status='Лимит по ТУ не подтверждён'}
 else if(!reviewed){status='Требуется сверка расчёта'}
 else if(!valid(req)||!E.filled66(c.basis34)){status='Уточнить запрос'}
 else if(!valid(lim)){status='Лимит по ТУ не подтверждён'}
 else if(l.delta==null){status='Сверить режим и границу ТУ'}
 else if(!missing.length){tone='record';status='Расчёт и запрос сверены'}
 const p=a.rows.find(v=>v.label===l.label&&v.value===l.display);
 return {key,title:l.title,tone,status,na,calc:naRequested?null:l.display,calcUnit:l.unit,calcLabel:l.label,calcKind:naRequested?'':l.demandKind,formula:p?.formula||'',request:req,requestUnit:a.requestUnit,limit:lim,limitUnit:l.limitUnit,delta:naRequested||under||over?null:l.delta,point:c.point||'',org:c.org||'',ref:a.ref,limitRef:c.tuRef||'',basis:c.basis||'',review:a.review,rawStatus:a.status,missing,warnings:a.warnings,notes:l.note,source:l.source,supplement56:a.rows.filter(r=>(r.supplement56||r.supplement60)&&Number.isFinite(r.value)&&/Массовый расход|Объёмный расход|нагрев наружного воздуха|минимальные абонентские|всех одинаковых помещений|Расход одного кровельного|Совместный ориентир ОВ|Отопление \+ вентиляция \(ориентир\)|Магистраль · ориентир|Наружное ПТ · оценка/.test(r.label))};
}
function fromAssessment(a){return {base:a.base,issue:a.issue,meta:a.meta,rows:E.keys.map(k=>row(k,a.systems[k])),preview:a.preview||[],previewNote:a.previewNote}}
function assess(s,p,x,now){return fromAssessment(E.assess(s,p,x,now))}
const api={row,fromAssessment,assess};if(node)module.exports=api;else root.Net54=api;
})(globalThis);
