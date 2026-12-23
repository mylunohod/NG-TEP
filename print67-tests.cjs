'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'dist'), L=require('./dist/print-layout');
A.deepEqual(L.normalizeWidths(Array(10).fill('12%')),Array(10).fill(10));
A.deepEqual(L.normalizeWidths(['25%','','25%']),[25,50,25]);
A.deepEqual(L.normalizeWidths(['50%','50%']),[50,50]);
A.deepEqual(L.normalizeWidths([]),[]);
for(const cols of [[100,12,24],[0,null,'30%'],Array(13).fill(null),['30px','30%',40]]) {const x=L.normalizeWidths(cols); A.ok(x.every(i=>i>0));A.ok(Math.abs(x.reduce((a,b)=>a+b,0)-100)<1e-5)}
A.equal((L.css('@page{size:A4 landscape;margin:2mm} .a{color:red}').match(/@page/g)||[]).length,1);A.ok(L.css('').includes('size:auto;margin:12mm 0'));
const r=f=>fs.readFileSync(path.join(dir,f),'utf8'), index=r('index.html');
A.ok(index.indexOf('print-safe.css')>index.indexOf('report65.css'));
A.ok(index.indexOf('print-layout.js')<index.indexOf('print.js'));
for(const f of fs.readdirSync(dir).filter(x=>/\.(css|js)$/.test(x))){for(const m of r(f).matchAll(/@page\s*\{([^{}]*)\}/g)){A.ok(/size:\s*auto/.test(m[1])&&/margin:\s*12mm 0/.test(m[1]),f+': '+m[1]);}}
A.ok(r('print.js').includes("if(out.dataset.printOwner==='studio')return"));A.ok(r('studio.js').includes("out.dataset.printOwner='studio'"));
console.log('PASS print67: нормализация ширин, единый адаптивный контракт A4/A3, порядок стилей, владельцы печати.');

A.ok(!/max-width:\s*180mm/.test(r('print-safe.css'))); A.ok(/padding:3mm 12mm!important/.test(r('print-safe.css'))); A.ok(/@media print and \(min-width: 240mm\)/.test(r('print-safe.css')));
