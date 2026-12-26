const assert=require('node:assert/strict');
const D=require('./dist/land-doc-engine');
const p={page:3,ocr:true,confidence:79,text:[
'№ Этажность Коэффициент застройки (Кз) Коэффициент плотности застройки (Кпз)',
'1 9 38% 3.42','2 10 30% 3.00','Примечание: проверить документ',
'Описание границ земельного участка. Перечень координат характерных точек',
'X Y','1 100000.12 200000.34','2 100010.12 200000.34','3 100010.12 200010.34','Конец таблицы',
'ЗОУИТ: санитарно-защитная зона','Красные линии: по чертежу'
].join('\n')};
const title={page:1,ocr:true,confidence:90,text:'Кадастровый номер земельного участка: 69:40:0000000:53\nПлощадь земельного участка: 14000 м²'};
const r=D.extract([title,p],'Synthetic.pdf','gpzu');
const tab=r.found.find(x=>x.key==='floorTable');
assert(tab);assert.equal(tab.page,3);assert.equal(tab.ocr,true);assert.equal(tab.reviewOnly,true);assert.equal(tab.confidence,79);assert.equal(tab.tableRows[1].kz,30);
assert.equal(r.coordinates.length,1);assert.equal(r.coordinates[0].unit,'не определены');assert.equal(r.coordinates[0].rows[1].x,'100010.12');
assert.equal(D.defaultSelection(r.found,{cad:'69:40:0000000:53'}).length,0);
assert(r.found.some(x=>x.key==='zonesText'&&x.ocr&&x.page===3));
assert(!D.extract([title,{...p,text:p.text.replace('(Кз)','(Кпз)').replace('застройки (Кпз) Коэффициент плотности застройки (Кпз)','застройки (Кпз) Коэффициент плотности застройки (Кз)')}],'Synthetic.pdf','gpzu').found.some(x=>x.key==='floorTable'));
assert(!D.extract([title,{...p,text:p.text.replace('38%','0.38').replace('30%','0.30')}],'Synthetic.pdf','gpzu').found.some(x=>x.key==='floorTable'));
assert(!D.extract([title,{...p,text:p.text.replace('2 10 30%','3 10 30%')}],'Synthetic.pdf','gpzu').found.some(x=>x.key==='floorTable'));
assert.equal(D.scanEvidence({...p,text:p.text.replace('2 100010.12','2 10001O.12')}).coordinates.length,0);
assert.equal(D.scanEvidence({...p,ocr:false}).coordinates.length,0);
const accepted=D.apply({},r.found,r.found.map((x,i)=>x.key==='cad'||x.key==='floorTable'?i:-1));
assert.equal(accepted.land.provenance.floorTable.sources[0].ocr,true);
assert.equal(accepted.land.provenance.floorTable.sources[0].page,3);
assert.equal(accepted.land.provenance.floorTable.sources[0].confidence,79);
assert(!accepted.land.coordinates);
assert.equal(D.apply({cad:'69:40:0000000:54'},r.found,[r.found.indexOf(tab)]).applied.length,0);
console.log('PASS OCR table units, explicit review/provenance, restrictions, coordinate strings, wrong parcel');
