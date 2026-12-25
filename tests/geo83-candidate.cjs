'use strict';
// Bridge for an independent test-only Python geometric oracle.
const fs=require('node:fs'),clip=require('../dist/vendor/clip'),L=require('../dist/layout75'),G=require('../dist/geo76');
const cases=JSON.parse(fs.readFileSync(0,'utf8'));
const out=cases.map(({a,b,analyze})=>{
 const u=clip.union(a,b),i=clip.intersection(a,b),d=clip.difference(a,b);
 let result={a:L.area(a),b:L.area(b),union:L.area(u),intersection:L.area(i),difference:L.area(d),shapes:{u,i,d}};
 if(analyze){const opts={source:'LOCAL',target:'same',units:'m',axis:'xy',sourceDocument:'QA geometry synthetic'};
 const serialize=p=>p[0][0].map(pt=>pt.join(' ')).join('\n');
 const r=G.analyze(G.parseTable([serialize(a),serialize(b)].join('\n\n')),opts);
 result={...result,geo76:{sum:r.sumArea,union:r.unionArea,overlap:r.overlap}};
 }
 return result;
});process.stdout.write(JSON.stringify(out));
