"""Visual inventory across actual Studio routes; uses only synthetic project data.

Hard errors: inaccessible route, browser exceptions, page overflow, or mutated
project data during a read-only measurement. Local layout outliers are recorded
with text/geometry in JSON and screenshots for human review, not assumed defects.
Purposefully compact table controls, different semantic button styles, wrapping,
explicit scroll containers, clipping/ellipsis, popovers and custom disclosures
must not automatically be classified as defects.
"""
import collections
import functools
import http.server
import json
import os
import re
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(os.environ.get("NG_AUDIT_DIST", Path(__file__).resolve().parents[1] / "dist"))
WIDTHS = [(1497,942),(1366,900),(1024,800),(768,900),(600,900),(390,844),(320,800)]
MANAGER_ROUTES = ["home", "plot", "eng", "reports", "ready53", "history50", "registry", "portfolio", "wizard"]
# Screenshot all routes at ordinary desktop/mobile widths. A screenshot is a
# viewport, not a claim that deep content has been visually reviewed by a person.
MOBILE_CAPTURE_ROUTES = {"home:new", "new-project", "map30", "eng", "reports", "wizard"}

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_): pass

MEASURE = r"""()=>{
 const T=3, R=e=>e.getBoundingClientRect(), S=e=>getComputedStyle(e);
 const visible=e=>{
  if(!(e instanceof HTMLElement)||!e.isConnected||!e.getClientRects().length)return false;
  for(let n=e.parentElement;n;n=n.parentElement){if(n.matches('details:not([open])')&&!n.querySelector(':scope>summary')?.contains(e))return false}
  const r=R(e),s=S(e);return r.width>.5&&r.height>.5&&s.visibility==='visible'&&s.display!=='none'&&!e.closest('[hidden]');
 };
 const root=visible(document.getElementById('page27'))?document.getElementById('page27'):[...document.querySelectorAll('body>main')].find(visible);
 const p={viewport:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,root:null,checked:{elements:0,text:0,forms:0,buttonGroups:0,summary:0,tables:0,cardChildren:0}, findings:[],omitted:0};
 if(!root)return p;
 const plain=e=>(e.innerText||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,100);
 const path=e=>{const a=[];for(let n=e;n&&n!==root&&a.length<5;n=n.parentElement){let s=n.tagName.toLowerCase();if(n.id){a.unshift(s+'#'+CSS.escape(n.id));break} const classes=[...n.classList].slice(0,2);if(classes.length)s+='.'+classes.map(c=>CSS.escape(c)).join('.'); if(n.parentElement)s+=`:nth-child(${[...n.parentElement.children].indexOf(n)+1})`;a.unshift(s)}return a.join(' > ')};
 const box=r=>Object.fromEntries(['left','top','right','bottom','width','height'].map(k=>[k,Math.round(r[k]*10)/10]));
 const info=e=>({path:path(e),text:plain(e),rect:box(R(e)),tag:e.tagName.toLowerCase()});
 p.root=box(R(root));
 const seen=new Set(),counts={};
 function add(type,e,detail){if(!visible(e))return;const x=info(e),key=type+'|'+x.path+'|'+x.text;if(seen.has(key))return;seen.add(key);counts[type]=(counts[type]||0)+1;if(counts[type]>10){p.omitted++;return}p.findings.push({type,...x,...detail});}
 const elements=[...root.querySelectorAll('*')].filter(visible);p.checked.elements=elements.length;
 const intentionallyClipped=e=>{const s=S(e);return s.textOverflow==='ellipsis'||s.webkitLineClamp!=='none'&&s.webkitLineClamp!=='normal'||(e.clientWidth<=2&&e.clientHeight<=2&&s.clipPath!=='none')};
 const properScroller=e=>{for(let n=e.parentElement;n&&n!==root;n=n.parentElement){const s=S(n);if(/^(auto|scroll|hidden|clip)$/.test(s.overflowX)&&n.scrollWidth>n.clientWidth+1&&R(n).width<=R(root).width+T)return true}return false};
 const transient=e=>e.closest('svg,canvas,dialog,[role=dialog],.h76dialog')||e.matches('option,optgroup,script,style')||function(){for(let n=e;n&&n!==root;n=n.parentElement){const s=S(n);if(s.position==='fixed'||intentionallyClipped(n))return true}return false}();
 function rects(e){const ret=[];for(const t of e.childNodes){if(t.nodeType!==3||!t.textContent.trim())continue;const q=document.createRange();q.selectNode(t);ret.push(...q.getClientRects())}return ret.filter(r=>r.width>.5&&r.height>.5)}
 // Actual rendered text, not scrollWidth of an anonymous text box. Skip
 // inline wrappers and intentional clipped text. Text in a horizontal data
 // scroller is still checked against each cell, not against the viewport.
 for(const e of elements){if(transient(e)||!e.matches('label,button,summary,th,td,h1,h2,h3,h4,p,li,div,section,small,strong,span,a'))continue;
  const s=S(e);if(s.display==='inline'||s.display==='contents'||s.position==='absolute'||s.position==='fixed')continue;
  const rs=rects(e);if(!rs.length)continue;p.checked.text++;
  const b=R(e),bad=rs.filter(r=>r.left<b.left-T||r.right>b.right+T||r.top<b.top-T||r.bottom>b.bottom+T);
  if(bad.length)add('text_outside_own_box',e,{textRects:bad.slice(0,3).map(box),overflow:S(e).overflow,whiteSpace:s.whiteSpace});
 }
 // Labels with one ordinary direct input in a deliberate vertical layout.
 // Do not assume horizontal checkbox, radio, file, composite and unit-input
 // rows should have identical widths. An explicit fixed/max width is valid.
 for(const e of elements.filter(x=>x.tagName==='LABEL')){
  if(transient(e))continue;const fields=[...e.children].filter(x=>x.matches('input:not([type=checkbox],[type=radio],[type=file],[type=range],[type=hidden],[type=color]),select,textarea')&&visible(x));
  if(fields.length!==1)continue;const f=fields[0],s=S(e),fs=S(f),r=R(e),fr=R(f);
  if(!(s.display.includes('grid')||s.display.includes('flex')&&s.flexDirection.startsWith('column')))continue;
  if(fs.position==='absolute'||fs.position==='fixed')continue;p.checked.forms++;
  const tx=rects(e);if(!tx.length)continue;const txl=Math.min(...tx.map(x=>x.left));
  const edge=r.left+parseFloat(s.borderLeftWidth||0)+parseFloat(s.paddingLeft||0);
  if(fr.left<r.left-T||fr.right>r.right+T||fr.top<r.top-T||fr.bottom>r.bottom+T)add('field_outside_label',e,{control:box(fr)});
  if(Math.abs(txl-fr.left)>T&&s.textAlign!=='right'&&s.textAlign!=='center'&&s.alignItems!=='center'&&fs.alignSelf!=='center')
   add('stacked_label_control_edges_differ',e,{textLeft:Math.round(txl*10)/10,control:box(fr),expectedEdge:Math.round(edge*10)/10});
  // Detect legacy align-end grid shrinkage on a truly fill-width control.
  const max=fs.maxWidth, min=fs.minWidth; const explicit=!!f.style.width&&f.style.width!=='100%'||max!=='none'&&max!=='100%'||fs.justifySelf==='center'||fs.justifySelf==='end';
  if(!explicit&&s.display.includes('grid')&&s.gridTemplateColumns.trim().split(/\s+/).length===1&&r.width-fr.width>10&&fr.width>0&&s.justifyContent!=='center')
   add('single_track_field_not_filled',e,{control:box(fr),justify:s.justifyContent,maxWidth:max,minWidth:min});
 }
 // Sibling controls: overlapping peers are candidates; differing heights
 // are only reported when same semantic style, a single-line text and the
 // same top edge demonstrate a truly comparable row.
 for(const e of elements){if(transient(e))continue;const controls=[...e.children].filter(x=>visible(x)&&x.matches('button,input:not([type=hidden]),select,.file27')&&S(x).position!=='absolute'&&S(x).position!=='fixed');
  if(controls.length<2||controls.length>50)continue;p.checked.buttonGroups++;
  for(let i=0;i<controls.length;i++)for(let j=i+1;j<controls.length;j++){
   const a=controls[i],b=controls[j],ar=R(a),br=R(b),overX=Math.min(ar.right,br.right)-Math.max(ar.left,br.left),overY=Math.min(ar.bottom,br.bottom)-Math.max(ar.top,br.top);
   if(overX>T&&overY>T)add('overlapping_sibling_controls',a,{other:info(b),overlap:[Math.round(overX),Math.round(overY)]});
   if(!a.matches('button')||!b.matches('button')||Math.abs(ar.top-br.top)>T||rects(a).length!==1||rects(b).length!==1)continue;
   const sa=S(a),sb=S(b),keys=['fontFamily','fontSize','fontWeight','lineHeight','paddingTop','paddingBottom','borderTopWidth','borderBottomWidth','borderRadius'];
   if(keys.every(k=>sa[k]===sb[k])&&a.className===b.className&&Math.abs(ar.height-br.height)>T&&a.disabled===b.disabled)add('same_style_single_line_button_height',a,{other:info(b)});
  }
 }
 // Global disclosure contract only where the new CSS has actually opted in.
 // Excluded specialized disclosures and native controls are not defects.
 for(const e of elements.filter(x=>x.matches('details>summary'))){if(transient(e))continue;const s=S(e),m=getComputedStyle(e,'::before');p.checked.summary++;
  if(s.getPropertyValue('--disclosure-size').trim()==='9px'&&(!/9px/.test(m.width)||!/9px/.test(m.height)||m.content==='none'))add('standard_disclosure_marker_mismatch',e,{marker:{width:m.width,height:m.height,content:m.content}});
  const rr=rects(e);if(rr.length&&m.content==='""'&&s.getPropertyValue('--disclosure-size').trim()==='9px'){
   const d=e.parentElement,peers=[...d.parentElement.children].filter(x=>x.matches('details')&&x.className===d.className&&!x.open&&visible(x)).map(x=>x.querySelector(':scope>summary')).filter(visible);
   if(!d.open&&peers.length>1&&peers[0]===e){const es=peers.map(q=>({x:R(q).left,rr:rects(q),e:q,s:S(q)})).filter(q=>q.rr.length&&q.s.getPropertyValue('--disclosure-size').trim()==='9px');
    for(const z of es.slice(1))if(Math.abs(z.x-R(e).left)>T&&Math.abs(R(z.e).top-R(e).top)>R(e).height/2)add('peer_disclosure_left_edges',z.e,{reference:info(e)});
   }
  }
 }
 // Table exterior should fit its own wrapper unless horizontal scrolling is
 // deliberate; cell text containment is checked above. A sticky column may
 // overlap a sibling while scrolling; no simplistic column-width judgment.
 for(const e of elements.filter(x=>x.tagName==='TABLE')){if(transient(e))continue;p.checked.tables++;const r=R(e),parent=e.parentElement,pr=R(parent),s=S(parent);if(r.left<pr.left-T||r.right>pr.right+T){if(!/^(auto|scroll|hidden|clip)$/.test(s.overflowX)&&!properScroller(e))add('table_outside_wrapper',e,{wrapper:info(parent),overflowX:s.overflowX})}}
 // Deliberate scroll is not a blanket exemption: detect runaway table
 // widths from long/formula text and conspicuously unbalanced unit columns.
 // This is a candidate audit across every route, not a rule that all tables
 // must have identical widths (complex grids may legitimately need scrolling).
 for(const e of elements.filter(x=>x.tagName==='TABLE')){if(transient(e))continue;const r=R(e),pr=R(e.parentElement),cells=[...e.querySelectorAll('thead tr:first-child>th')].filter(visible);
  if(cells.length<2||pr.width<1)continue;
  if(r.width>Math.max(1600,pr.width*2.2,200+300*cells.length))add('excessive_table_width',e,{tableWidth:Math.round(r.width),wrapperWidth:Math.round(pr.width),columns:cells.length,headers:cells.map(plain)});
  const label=cells.find(c=>/^(Показатель|Статья|Наименование)$/i.test(plain(c))),units=cells.find(c=>/^(Ед\.?|Ед\. изм\.?|Единица)$/i.test(plain(c)));
  if(label&&units&&r.width>600){const lw=R(label).width,uw=R(units).width;
   if(uw>120&&uw>lw*1.5||lw<125&&r.width>1500)add('unbalanced_label_unit_columns',e,{labelWidth:Math.round(lw),unitWidth:Math.round(uw),tableWidth:Math.round(r.width),headers:cells.map(plain)});
  }
 }
 // Within semantic cards, inspect controls and text/container boundaries;
 // ignore deliberate horizontal scroll descendants and fixed popovers.
 const cardSel='section,.box27,.v69panel,.m61-panel,.w79plot,.w79tep,.w79network,.w79questions,.w79quick,.cp46,.dxf48,.rso32,.e61-guide,.h50card';
 for(const e of elements.filter(x=>x.matches('label,button,summary,table,h1,h2,h3,p,.grid27,.w79metrics,.w79scenario'))){if(transient(e)||properScroller(e))continue;const card=e.parentElement?.closest(cardSel);if(!card||card===e||!root.contains(card)||!visible(card))continue;const r=R(e),cr=R(card);p.checked.cardChildren++;
  if(r.left<cr.left-T||r.right>cr.right+T)add('element_outside_card',e,{card:info(card)});
 }
 return p;
}"""

EXPAND={
 "plot":["#help76Balance details","#envelope77","#layout77Host details"],
 "home":["#help76Balance details","#d35 .m71-extra",".p65group",".p65scroll td details:first-of-type"],
 "map30":["#point77Panel","#geo76Panel","#m30Egrn","#geo60Panel","#m30Settings"],
 "ready53":["#quality77Host .quality77>details",".p65group",".p65scroll td details:first-of-type"],
 "economic":["#econ77Sensitivity","#econ77Schedule"],
 "reports":["#server77Host>.server77","#tep761","#report68Checks","#report68Backup",".p65group",".p65scroll td details:first-of-type"],
}

def safe(s): return re.sub(r"[^a-zA-Z0-9_-]+", "_", s)

def main():
    srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    reports=[]; hard=[]; js_errors=[]; screenshots=0; captured=set()
    out=Path(os.environ.get("NG_VISUAL_OUT", "/tmp/ng79-global-visual")); out.mkdir(parents=True,exist_ok=True)
    opts={"headless":True,"args":["--no-sandbox"]}
    if os.environ.get("CHROME_EXECUTABLE"):opts["executable_path"]=os.environ["CHROME_EXECUTABLE"]
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(**opts)
            page=browser.new_page(viewport={"width":1920,"height":1080})
            page.on("pageerror",lambda e:js_errors.append(str(e)));page.on("dialog",lambda d:d.accept())
            page.goto(f"http://127.0.0.1:{srv.server_port}/");page.wait_for_function("window.Studio && window.Role69 && window.Work79 && window.Econ77")
            assert page.evaluate("NGRelease.version")=="0.79.8"
            def audit(role, route, width, phase):
                nonlocal screenshots
                page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
                before=page.evaluate("JSON.stringify(state)"); data=page.evaluate(MEASURE);after=page.evaluate("JSON.stringify(state)")
                key=f"{role}-{route}-{width}-{phase}";data.update(role=role,route=route,width=width,phase=phase)
                if before!=after:hard.append(key+": read-only inspection changed model")
                if not data["root"] or not data["checked"]["elements"]:hard.append(key+": no visible page content")
                if data["scrollWidth"]>data["viewport"]+3:hard.append(key+f": page overflow {data['scrollWidth']}>{data['viewport']}")
                if route=="compare":
                    widths=page.evaluate("""()=>[...document.querySelectorAll('#potResult .scroll table')].filter(t=>t.getBoundingClientRect().width>0).map(t=>({width:t.getBoundingClientRect().width,wrapper:t.parentElement.clientWidth,cols:t.tHead?.rows[0]?.cells.length,layout:getComputedStyle(t).tableLayout,cards:t.classList.contains('cards18')}))""")
                    for t in widths:
                        target=max(940 if t['cols']>=6 else 320 if t['cols']==2 else 760,t['wrapper'])
                        if t['layout']!='fixed' or t['cards'] or t['width']>target+3 or t['width']<target-3:
                            hard.append(key+": scenario table dimensions "+json.dumps(t))

                if os.environ.get("NG_VISUAL_OUT"):
                    desktop=width==1366 and bool(data['findings'] or data['scrollWidth']>data['viewport']+3)
                    mobile=width==390 and route in MOBILE_CAPTURE_ROUTES and phase in ('closed','entry')
                    shotkey=(role,route,width)
                    if (desktop or mobile) and shotkey not in captured:
                        if desktop and data['findings']:
                            page.evaluate("p=>{const r=document.getElementById('page27'),m=document.querySelector('body>main'),a=(r&&r.getClientRects().length?r:m);try{(a?.querySelector(p)||a)?.scrollIntoView({block:'center',inline:'nearest'})}catch{window.scrollTo(0,0)}}",data['findings'][0]['path'])
                        else:page.evaluate("window.scrollTo(0,0)")
                        page.screenshot(path=str(out/f"global79-{safe(key)}.png"),animations="disabled")
                        captured.add(shotkey);screenshots+=1
                reports.append(data)
                if data["findings"]:
                    counts=collections.Counter(x["type"] for x in data["findings"])
                    print("AUDIT",key,json.dumps(counts,ensure_ascii=False),flush=True)
            # Genuine quick-start form entry in the new dashboard at all widths.
            page.locator("#work79QuickForm").wait_for()
            for w,h in WIDTHS:
                page.set_viewport_size({"width":w,"height":h});audit("manager","new-project",w,"entry")
            page.set_viewport_size({"width":1920,"height":1080})
            page.evaluate("Studio.setWorkView('legacy')");page.evaluate("Studio.go('wizard')")
            page.locator("#area27").fill("12345");page.locator("#name27").fill("Учебный ЖК: длинное название для проверки вёрстки")
            page.locator('#form27 details summary').click();page.locator('#s27zone').fill('Ж5');page.locator('#form27 button[type=submit]').click()
            page.locator('button[data-act=q55case2]:visible').first.click()
            # Synthetic data enables the economy and sensitivity cards. No
            # confidential cost data and no live service calls.
            page.evaluate("""()=>{const d=Economy75.blank();d.cases=d.cases.map(()=>({priceHousing:123,saleCommercial:0,priceCommercial:0,saleParking:0,priceParking:0,buildRate:45,extraDirect:678,soft:90,landCost:1234,fees:56,tax:78,finance:90,reservePct:5,target:15,source:'Учебный источник: '+ 'Уточнение '.repeat(8)}));state.economy75=d;Econ77.session(state).shifts.sales='10'}""")
            def sweep(role,routes):
                for w,h in WIDTHS:
                    page.set_viewport_size({"width":w,"height":h})
                    for route in routes:
                        if route=="home:new":
                            page.evaluate("Studio.setWorkView('main')")
                        elif route=="home":
                            page.evaluate("Studio.setWorkView('legacy')")
                        if route=="home":page.evaluate("Econ77.session(state).shifts.sales='10'")
                        page.evaluate("k=>Studio.go(k)",route.split(":")[0])
                        expected=role=="engineer"
                        if page.evaluate("document.body.classList.contains('pro27')")!=expected:hard.append(f"{role}-{route}-{w}: role changed")
                        audit(role,route,w,"closed")
                        selectors=EXPAND.get(route,[])
                        if route=="home:new":
                            selectors=["#work79 .w792balance", "#work792IntakeWrap"]+(["#work79Network .w79netDetails>details:first-of-type"] if expected else [])
                        if selectors:
                            for sel in selectors:page.evaluate("s=>{for(const d of document.querySelectorAll(s))if(d instanceof HTMLDetailsElement)d.open=true}",sel)
                            audit(role,route,w,"expanded")
            sweep("manager",["home:new",*MANAGER_ROUTES]);page.locator('button[data-act=pro]').first.click()
            engineer=list(dict.fromkeys(["home:new","home",*page.evaluate("Object.values(Role69.engineeringRoutes).flat()")]))
            sweep("engineer",engineer)
            browser.close()
        hard.extend("JS exception: "+x for x in dict.fromkeys(js_errors))
        aggregate=collections.Counter(); counts=collections.Counter();unique={}
        for rec in reports:
            aggregate.update(rec["checked"])
            for f in rec["findings"]:
                counts[f["type"]]+=1
                k=(rec['role'],rec['route'],f['type'],f['path'],f['text']);unique.setdefault(k,{"role":rec['role'],"route":rec['route'],"width":rec['width'],"phase":rec['phase'],**f})
        report={"route_count":len(set((r['role'],r['route']) for r in reports)),"viewports":[w for w,_ in WIDTHS],"scenes":len(reports),"measurements":dict(aggregate),"candidate_occurrences":dict(counts),"candidate_unique":len(unique),"hard_errors":hard,"screenshots":screenshots,"unique_candidates":list(unique.values()),"scenes_detail":reports}
        path=out/"global79-visual-report.json";path.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        print("GLOBAL79",json.dumps({k:v for k,v in report.items() if k not in ('unique_candidates','scenes_detail')},ensure_ascii=False),flush=True)
        # Candidates are not automatically defects; reviewer gets coordinates and
        # screenshots. Hard errors are actual failed access/overflow/mutation.
        if hard:raise AssertionError("\n"+"\n".join(hard[:40]))
        print(f"PASS global79 traversal: {report['route_count']} role/routes, {len(reports)} scenes; {len(unique)} layout candidates for analysis (not automatically defects).")
    finally:srv.shutdown();srv.server_close()

if __name__=="__main__":main()
