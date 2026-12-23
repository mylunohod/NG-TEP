'use strict';
const A=require('node:assert/strict'),I=require('./dist/intake781'),X=require('./dist/intake781-xlsx'),T=require('./dist/tep761'),zlib=require('node:zlib');
const pass=(name,fn)=>{fn();console.log('PASS '+name)};
pass('Тип по имени или явному заголовку — только предложение; ГПЗУ не ПЗУ',()=>{
 A.equal(I.suggestType('Дом 4 ГПЗУ №927.pdf').kind,'gpzu');A.equal(I.suggestType('024-2026-ПЗУ.xlsx').kind,'pzu');A.equal(I.suggestType('ГПЗУ и ПЗЗ.pdf').kind,'other');A.equal(I.suggestType('doc.pdf','Выписка из единого государственного реестра недвижимости').kind,'egrn');
});
pass('Реальный лист/ячейка, кэш формулы отделён, скрытые/ошибочные ячейки не кандидаты',()=>{
 const c=(address,value,extra={})=>({address,value,warning:'',...extra});
 const row=(n,label,unit,value,extra={})=>({row:n,cells:[c('A'+n,label),c('B'+n,unit),c('C'+n,value,extra)]});
 const book={warnings:[],sheets:[{name:'Дом 1',visibility:'visible',rows:[row(4,'Площадь застройки','м²',1230),row(5,'Количество квартир','шт.',42,{formula:{expression:'SUM(D5:E5)',cached:true,type:'normal'}}),row(6,'Общая площадь здания','м²',null,{warning:'Формула без сохранённого результата',formula:{cached:false}}),row(7,'Площадь озеленения','м²',46000,{warning:'Формат даты или времени'})]},
 {name:'Дом 2',visibility:'visible',rows:[row(10,'Площадь застройки','м²',1231)]},
 {name:'Технический',visibility:'hidden',rows:[row(1,'Площадь застройки','м²',9999)]}]};
 const r=I.workbookCandidates(book);A.deepEqual(r.rows.map(x=>[x.where,x.value]),[['Дом 1!C4',1230],['Дом 1!C5',42],['Дом 2!C10',1231]]);A.equal(r.rows[1].formula.cached,true);A.match(r.rows[1].raw,/не пересчитан/);A.ok(I.conflicts(r.rows).has('footprint'));A.ok(r.warnings.some(x=>/Скрытый/.test(x.reason)));A.ok(r.warnings.some(x=>/Формула без/.test(x.reason)));
});
pass('Кадастровый конфликт и несколько контуров блокируются, без подстановки номера',()=>{
 const s={opt:{region:'vladimir'},gip:{land:{cad:'33:01:1234567:10'}},planning:{site:{cad:'33:01:1234567:10'}}},before=JSON.stringify(s);
 A.equal(I.compareCad(s,{rows:[{key:'cad',value:'33:01:1234567:11'}]},'gpzu').block,true);
 A.equal(I.compareCad(s,{rows:[{key:'cad',value:'33:01:1234567:10'}]},'gpzu').block,false);
 A.equal(I.compareCad(s,{rows:[]},'gpzu').block,false);A.equal(JSON.stringify(s),before);
});
pass('Адрес/формат/ссылки workbook ограничены',()=>{
 A.deepEqual(X.cellAddress('XFD1048576'),{col:16384,row:1048576,address:'XFD1048576'});A.equal(X.cellAddress('XFE1'),null);
 A.equal(X.formatKind(14),'date');A.equal(X.formatKind(166,'dd.mm.yyyy'),'date');A.equal(X.formatKind(167,'0.00%'),'percent');A.equal(X.formatKind(168,'#,##0.00 "м²"'),'number');
 A.equal(X.targetPath('/xl/worksheets/sheet2.xml'),'xl/worksheets/sheet2.xml');A.throws(()=>X.targetPath('../../secret.xml'));A.throws(()=>X.targetPath('https://outside.test/a.xml'));
});
pass('Staged TEP: кандидат остаётся отдельной ведомостью, нет мутации проекта',()=>{
 const owner={opt:{name:'Объект'},houses:[]},before=JSON.stringify(owner);T.stageDraft(owner,{type:'ПЗУ',name:'Тест',location:'лист 4'}, {rows:[{key:'footprint',value:10,unit:'м²',where:'Лист!C4'}],warnings:[]});A.equal(JSON.stringify(owner),before);A.throws(()=>T.stageDraft(owner,{},{}));
});
function crc(a){let c=-1;for(let b of a){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^-1)>>>0}
function zip(name,text,method=8){
 const nm=Buffer.from(name),raw=Buffer.from(text),body=method?zlib.deflateRawSync(raw):raw;
 const l=Buffer.alloc(30+nm.length),c=Buffer.alloc(46+nm.length),e=Buffer.alloc(22),offset=l.length+body.length;
 l.writeUInt32LE(0x04034b50);l.writeUInt16LE(20,4);l.writeUInt16LE(method,8);l.writeUInt32LE(crc(raw),14);l.writeUInt32LE(body.length,18);l.writeUInt32LE(raw.length,22);l.writeUInt16LE(nm.length,26);nm.copy(l,30);
 c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(method,10);c.writeUInt32LE(crc(raw),16);c.writeUInt32LE(body.length,20);c.writeUInt32LE(raw.length,24);c.writeUInt16LE(nm.length,28);nm.copy(c,46);
 e.writeUInt32LE(0x06054b50);e.writeUInt16LE(1,8);e.writeUInt16LE(1,10);e.writeUInt32LE(c.length,12);e.writeUInt32LE(offset,16);return Buffer.concat([l,body,c,e]);
}
(async()=>{
 for(const method of [0,8]){const raw=zip('xl/workbook.xml','<xml>ПЗУ</xml>',method);A.equal(await X.zipIndex(raw).read('xl/workbook.xml'),'<xml>ПЗУ</xml>')}
 A.throws(()=>X.zipIndex(zip('../secret.xml','oops')));const broken=zip('xl/workbook.xml','<xml>ПЗУ</xml>',0);broken[45]^=1;await A.rejects(()=>X.zipIndex(broken).read('xl/workbook.xml'));
 console.log('PASS ZIP сохранённый/deflate, traversal и повреждение отклонены');
})().catch(e=>{console.error(e);process.exit(1)});
