'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const js=fs.readFileSync(require.resolve('./dist/concept796'),'utf8'),css=fs.readFileSync('./dist/concept796.css','utf8');
const toolbar=js.split('<div class="c796barWrap">')[1].split('<div data-ctx799-host hidden>')[0];
const buttons=[...toolbar.matchAll(/<button\b[^>]+data-c796-action="([^"]+)"[^>]*>/g)];
assert.deepEqual(buttons.map(b=>b[1]),['top','iso','facade','context3d','presentation','solar','plus','minus','fit','rotate','expand']);
for(const [tag,k] of buttons){assert.match(tag,/aria-label="[^"]+"/,k);assert.match(tag,/title="[^"]+"/,k);}
assert.match(toolbar,/data-c796-action="rotate"[^>]+hidden/);
assert.match(toolbar,/data-c796-action="expand"[^>]+aria-expanded="false"[^>]+><svg[^>]+aria-hidden="true"/);
assert.match(js,/b\.setAttribute\('aria-label',on\?'Вернуть обычный размер плана':'Развернуть план'\)/);
assert.match(js,/b\.setAttribute\('aria-expanded',String\(on\)\)/);
assert.match(js,/data-c796-variant="\$\{j\}" aria-label="Вариант \$\{j\}"|data-c796-variant="\$\{j\}" aria-label="Вариант \$\{j\+1\}"/);
assert.match(css,/\.c796barWrap\{container-type:inline-size/);
assert.doesNotMatch(css,/\.c796main\{container-type:/,'Never constrain a fixed descendant presentation window');
assert.match(css,/\.c796 \.c796bar \.c796variants:empty\{display:none\}/);
assert.match(css,/@container\(max-width:500px\)/);
assert.match(css,/@container\(max-width:340px\)/);
assert.match(css,/\.c796 \.c796bar button:focus-visible/);
console.log('PASS compact toolbar markup, accessible labels/titles, dynamic full screen, keyboard order, empty variant group, plan-width-responsive CSS; no containing block for presentation');
