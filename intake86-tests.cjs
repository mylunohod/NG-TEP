const assert=require('node:assert/strict'),I=require('./dist/intake781');
const p=[{page:1,text:'Градостроительный план земельного участка\nГПЗУ № РФ-69-3-17-3-01-2026-0927\nГородской округ: Тверь\nКадастровый номер земельного участка: 69:40:0000000:53\nПлощадь земельного участка: 14000 м²\nДата выдачи 01.01.2026'}];
assert.equal(I.compare86(p,p,'test','tver').block,false);
for(const mod of [
 q=>q[0].text=q[0].text.replace('14000','14001'),
 q=>q[0].text=q[0].text.replace('Тверь','Калининский'),
 q=>q[0].text=q[0].text.replace('Городской округ: Тверь\n',''),
 q=>q[0].text=q[0].text.replace('0000000:53','0000000:99'),
 q=>q[0].suspect=true,
 q=>q.push({page:2,text:'Ещё страница'}),
]){const q=structuredClone(p);mod(q);assert.equal(I.compare86(p,q,'test','tver').block,true)}
assert.equal(I.compare86(p,p,'test','batino').block,true);
console.log('PASS intake86 8 cases: exact candidates and cadastral identity / municipality / pagination fail closed');
