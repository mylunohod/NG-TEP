'use strict';
const fs=require('node:fs'),vm=require('node:vm'),A=require('node:assert/strict'),crypto=require('node:crypto'),M=require('./dist/mapdraft83'),G=require('./dist/map-engine');
const vendor='./dist/vendor/terra83/',assets=[['terra-draw.umd.js','e8acd92af98a4aeeacfb6141cc4151f6242d43ff9a4b5a936401ba6458697620'],['terra-draw-maplibre-gl-adapter.umd.js','ca325fd1d8e55fdf357df668184ae677d729eec5c8514f24c2ea1efbe45dce34']];
const context={console,setTimeout,clearTimeout,crypto:crypto.webcrypto,URL,Math,Date,JSON};context.self=context;for(const [file,hash] of assets){const bytes=fs.readFileSync(vendor+file);A.equal(crypto.createHash('sha256').update(bytes).digest('hex'),hash);vm.runInNewContext(bytes.toString(),context);}
const TD=context.terraDraw,AD=context.terraDrawMaplibreGlAdapter;A.equal(typeof TD.TerraDraw,'function');A.equal(typeof AD.TerraDrawMapLibreGLAdapter,'function');
const tr=G.projection([35,56]),ref={georeferenced:true,frame:{bbox:[55.99,34.99,56.01,35.01]},toLocal:p=>{const [x,y]=tr.in(p);return {x,y}}},coords=[[35,56],[35.001,56],[35.001,56.001],[35,56.001],[35,56]];
const f={type:'Feature',id:'f',geometry:{type:'Polygon',coordinates:[coords]},properties:{mode:'polygon'}};
let n=0;function test(label,fn){fn();console.log('PASS',++n,label)}
test('real pinned UMD modules load without CDN/npm runtime',()=>{A.equal(typeof TD.TerraDrawPolygonMode,'function');A.equal(typeof TD.TerraDrawSelectMode,'function');A.equal(typeof AD.TerraDrawMapLibreGLAdapter,'function')});
test('draft-only GeoJSON preserves actual ring, explicit provenance and no source mutation',()=>{const before=JSON.stringify(f),r=M.validate([f],ref,'zone');A.equal(r.type,'FeatureCollection');A.equal(r.metadata.verified,false);A.equal(r.features[0].properties.confirmed,false);A.ok(r.features[0].properties.estimatedAreaM2>5000);A.deepEqual(r.features[0].geometry.coordinates,[coords]);A.equal(JSON.stringify(f),before);});
test('invalid / unsupported: unconfirmed frame, unfinished/self-crossing/out-of-range/wrong kind reject',()=>{
 A.throws(()=>M.validate([f],{...ref,georeferenced:false},'zone'));
 A.throws(()=>M.validate([f],ref,'confirmed-zouit'));
 A.throws(()=>M.validate([{...f,properties:{mode:'polygon',currentlyDrawing:true}}],ref,'zone'));
 A.throws(()=>M.validate([{...f,geometry:{type:'Polygon',coordinates:[coords.slice(0,-1)]}}],ref,'zone'));
 A.throws(()=>M.validate([{...f,geometry:{type:'Polygon',coordinates:[[coords[0],coords[2],coords[1],coords[3],coords[0]]]}}],ref,'zone'));
 A.throws(()=>M.validate([{...f,geometry:{type:'Polygon',coordinates:[coords.map(([x,y])=>[x+1,y])]}}],ref,'zone'));
 A.throws(()=>M.validate([{...f,properties:{mode:'select'}}],ref,'zone'));
 A.throws(()=>M.validate([f,f],ref,'zone'));
});
test('actual Terra Draw core instantiated; source polygon imported into independent editing store, then removed',()=>{
 // This is a deterministic non-DOM adapter for the public Terra Draw core interface,
 // not a claim that the actual MapLibre WebGL rendering was exercised.
 const adapter={register(){},unregister(){},clear(){},getCoordinatePrecision(){return 8;},setCursor(){},setDraggability(){},setDoubleClickToZoom(){},project(){return {x:0,y:0}},unproject(){return {lng:35,lat:56}},render(){}};
 const d=new TD.TerraDraw({adapter,modes:[new TD.TerraDrawPolygonMode(),new TD.TerraDrawSelectMode({flags:{polygon:{feature:{draggable:true,coordinates:{draggable:true}}}}})]});d.start();d.setMode('polygon');
 const valid={...f,id:'63554e97-a9b4-40a9-a3d0-03512c52e1ad'};const r=d.addFeatures([valid]);A.ok(r.every(x=>x.valid));const stored=d.getSnapshot();A.ok(stored.some(x=>x.id===valid.id));const draft=M.validate(stored,ref,'site-draft');A.equal(draft.features.length,1);d.setMode("select");d.removeFeatures(d.getSnapshot().filter(f=>f.geometry.type==="Polygon").map(f=>f.id));A.equal(d.getSnapshot().length,0);d.stop();A.equal(d.enabled,false);
});
console.log(n+' mapdraft83 groups passed');
