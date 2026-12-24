'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),R=require('./dist/role69');
const html=fs.readFileSync('./dist/index.html','utf8'),studio=fs.readFileSync('./dist/studio.js','utf8'),work=fs.readFileSync('./dist/work79.js','utf8');
A(R.known('concept796'));A(R.ownPage('concept796'));A(R.managerPage('concept796'));A.equal(R.roleFor(false,'concept796'),false);A.equal(R.roleFor(true,'concept796'),true);A.equal(R.bossPage('concept796'),'concept796');
A.match(studio,/concept796:'Концепция застройки'/);A.match(studio,/Concept796UI\.attach\(app,state,\{engineer:mode,go\}\)/);
A.match(work,/go-concept796/);
A(html.indexOf('layout77.js')<html.indexOf('concept796-engine.js')&&html.indexOf('concept796-engine.js')<html.indexOf('concept796.js')&&html.indexOf('concept796.js')<html.indexOf('studio.js'));
console.log('PASS 0.79.6 Concept workspace routing, both roles, entry and script load order');
