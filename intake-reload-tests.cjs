'use strict';
const A=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const base=process.argv[2]||path.resolve(__dirname,'dist'),actual=process.argv[3]||path.join(base,'index.html');
const initial=fs.readFileSync(path.join(base,'index.html'),'utf8'),fixed=fs.readFileSync(actual,'utf8');
const scripts=html=>[...html.matchAll(/<script[^>]+src="([^"?]+)(?:\?[^" ]*)?"[^>]*>/g)].map(m=>m[1]);
const keys=['regional.js','norm72.js','model.js','locks71.js','planning-engine.js','map-engine.js','land-doc-engine.js'];
const state={opt:{name:'Учебный ЖК',region:'tver',stage:'pd',scope:'shared',contour:'lot'},shared:{land:10000},houses:[{name:'Дом 1',method:'direct',area:5000,apartments:100}],gip:{land:{cad:'69:40:0000000:53',land:10000,provenance:{land:{value:10000,parcel:'69:40:0000000:53',sources:[{file:'ГПЗУ контроль.txt',kind:'gpzu',parcel:'69:40:0000000:53'}]}}}},planning:{site:{cad:'69:40:0000000:53',land:10000}}};
function run(html){const ctx=vm.createContext({console,window:null});ctx.window=ctx;for(const f of scripts(html)){if(f==='app.js')break;if(keys.includes(f))vm.runInContext(fs.readFileSync(path.join(base,f),'utf8'),ctx,{filename:f});}return ctx.PlanningEngine.parcelContext(state)}
const landTag=initial.match(/<script[^>]+src="land-doc-engine\.js(?:\?[^"]*)?"[^>]*><\/script>/)[0];const late=initial.replace(landTag,'').replace(/(<script[^>]+src="app\.js(?:\?[^"]*)?"[^>]*><\/script>)/,'$1'+landTag);A.throws(()=>run(late),/reading 'stale'/);console.log('PASS regression reproduces original reload error');
const order=scripts(fixed);A.equal(order.filter(x=>x==='land-doc-engine.js').length,1);A.ok(order.indexOf('land-doc-engine.js')<order.indexOf('snapshot.js'));A.ok(order.indexOf('snapshot.js')<order.indexOf('app.js'));const context=run(fixed);A.equal(context.g.land,10000);A.equal(context.site.land,10000);A.equal(context.expired.length,0);A.equal(context.message,'');
console.log('PASS restore preserved cadastral land/provenance before first app render; scripts loaded in actual index order');
