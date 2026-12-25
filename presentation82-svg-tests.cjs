'use strict';
const A=require('node:assert/strict'),Q=require('./dist/quarter800-engine'),U=require('./dist/concept796'),R=require('./dist/presentation820-renderer'),F=require('./dist/facade798-engine'),fs=require('node:fs');
const state={opt:{region:'tver',scope:'shared',stage:'dpt'},houses:[],shared:{}},snapshot=JSON.stringify(state),p=Q.build(state,Q.demoInput,{demo:true});
let n=0;
for(let i=0;i<3;i++){const scene=Q.scene(p,i),snap=JSON.stringify(scene),raw=U.svgMarkup(scene,{mode:'iso'}),style=k=>U.svgMarkup(scene,{mode:'iso',presentationStyle:k});
 A.ok(!raw.includes('data-p820-presentation-svg'));A.equal(U.svgMarkup(scene,{mode:'top',presentationStyle:'architecture'}),U.svgMarkup(scene,{mode:'top'}));A.equal(U.svgMarkup(scene,{mode:'iso',presentationStyle:'architecture',exported:true}),U.svgMarkup(scene,{mode:'iso',exported:true}));
 const arch=style('architecture'),light=style('light'),model=style('model'),current=style('current'),trees=R.prepare(scene,null,'architecture').trees;
 A.match(arch,/data-p820-presentation-svg/);A.match(arch,/class="f798opening/);A.match(current,/class="f798opening/);A.ok(arch!==light&&arch!==model);A.ok(!model.includes('class="f798opening'));A.equal((arch.match(/class="p820-tree"/g)||[]).length,trees.length);A.equal(arch.match(/viewBox="([^"]+)"/)[1],raw.match(/viewBox="([^"]+)"/)[1]);
 A.ok(!/NaN|Infinity|undefined/.test(arch));A.ok(arch.includes('data-c796-object="building-0"'));A.ok(U.svgMarkup(scene,{mode:'iso',presentationStyle:'architecture',visibility:{building:false}}).includes('class="p820-tree"'));A.ok(!U.svgMarkup(scene,{mode:'iso',presentationStyle:'architecture',visibility:{green:false}}).includes('class="p820-tree"'));
 const user=F.apply(F.defaults(scene),scene,{building:'building-0'},{material:'panel',color:'#9c796a',pattern:'blank',entrance:false});const original=JSON.stringify(user),custom=U.svgMarkup(scene,{mode:'iso',presentationStyle:'current',facadeSettings:user});A.notEqual(custom,current);A.equal(JSON.stringify(user),original);
 A.equal(JSON.stringify(scene),snap);n++;
}
const ui=fs.readFileSync(require.resolve('./dist/presentation820-ui'),'utf8');A.match(ui,/presentationStyle:preset/);A.match(ui,/физические тени, вечерний свет и камера уровня глаз без WebGL недоступны/);
A.equal(JSON.stringify(state),snapshot);console.log('PASS '+n+' SVG variants, architecture/light/model/current, exact source geometry/viewbox, layer isolation, styles immutable, no fake WebGL claims');
