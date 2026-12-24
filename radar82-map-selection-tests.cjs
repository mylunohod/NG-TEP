'use strict';
const assert=require('node:assert/strict');
const E=require('./dist/radar82-engine'),M=require('./dist/map810'),G=require('./dist/map-engine');
const raw={source:'municipal',sourceId:'test',sourceUrl:'https://example.org/test',
 title:'Учебная публикация',sourceDate:'2025-01-02',status:'auction_open',
 deadline:'2025-02-05',obligations:'учебный проезд'};
const store=E.merge(E.empty(),[raw,raw]).store;
assert.equal(store.entries.length,1);
const count=(f,now='2025-01-10')=>E.filtered(store,f,now).length;
assert.equal(count({source:'municipal',since:'2025-01-02',query:'проезд',bucket:'future'}),1);
assert.equal(count({since:'2025-01-03'}),0);
assert.equal(count({bucket:'future'},'2025-03-01'),0);
assert.equal(count({bucket:'picked',picks:new Set([store.entries[0].key])}),1);
store.entries[0].record.publicationOnly=true;
assert.equal(count({bucket:'future'}),0);
const box=(a,b)=>[[a,a],[b,a],[b,b],[a,b]];
const polys=[[box(0,20),box(3,8)],[box(23,26)]];
assert.equal(M.locate([4,4],polys),'вне');
assert.equal(M.locate([24,24],polys),'внутри');
assert.match(M.locate([3,4],polys),/граница/);
const m=G.demo();
m.origin=[1,1];
const text=M.identify(m,G.projection(m.origin).out([1,1]));
assert.match(text,/EPSG:4326/);
assert.match(text,/пересечение с ЗУ/);
assert.match(text,/Предварительная/);
console.log('PASS selection, deadline, polygon holes, boundary and zone intersection');
