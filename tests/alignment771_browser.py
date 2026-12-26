"""Regression for the 0.77 screenshot: equal outer card edges, not just no page scroll.

All manager and GIP routes are rendered through Studio. Only deliberate inner
horizontal scrollers (tables, map viewports, clipped components) may contain
wider content. Their own exterior still has to fit. No private data/API.
"""
import functools
import http.server
import json
import os
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / "dist"
VIEWPORTS = [(1920,1080),(1366,900),(1024,800),(768,900),(390,844)]
TOL = 3  # fractional CSS pixels / 1px card border; not a percentage of width.


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


MEASURE = r"""({route,engineer})=>{
 const R=e=>e.getBoundingClientRect();
 const visible=e=>{
  if(!e||!e.isConnected||!e.getClientRects().length)return false;
  const r=R(e),s=getComputedStyle(e);
  return r.width>.5&&r.height>.5&&s.display!=='none'&&s.visibility!=='hidden'&&s.visibility!=='collapse';
 };
 const activePage=document.getElementById('page27'), main=document.querySelector('body>main');
 const root=visible(activePage)?activePage:visible(main)?main:null;
 const label=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?' .'+e.className.trim().split(/\s+/).slice(0,3).join('.'):'');
 const b=e=>{const r=R(e);return {label:label(e),left:r.left,right:r.right,width:r.width}};
 const out={root:root?b(root):null,viewport:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,
  matches:[],overflow:[],missing:[],noContent:false};
 if(!root){out.noContent=true;return out}
 const rb=R(root);
 // If the app is an older Desk panel, examine its visible content, not
 // hidden alternate routes. Excluding hidden rows is handled by visible().
 const options=[...root.querySelectorAll('*')].filter(e=>e instanceof HTMLElement&&visible(e));
 if(!options.length)out.noContent=true;
 function exempt(e){
  if(e.closest('svg,canvas,[role="dialog"],dialog,.h76dialog'))return true;
  if(e.matches('option,script,style,select optgroup'))return true;
  const ownStyle=getComputedStyle(e),ownRect=R(e);
  if(ownRect.width<=2&&ownRect.height<=2&&(ownStyle.clip!=='auto'||ownStyle.clipPath!=='none'))return true; // accessibility labels visually clipped
  // Only ignore descendants, not the actual container. A scroller which is
  // itself wider than its parent still fails.
  for(let n=e.parentElement;n&&n!==root;n=n.parentElement){
   const s=getComputedStyle(n),r=R(n);
   const innerOverflow=n.scrollWidth>n.clientWidth+1;
   if(/^(auto|scroll|hidden|clip)$/.test(s.overflowX)&&innerOverflow
      &&r.left>=rb.left-3&&r.right<=rb.right+3)return true;
  }
  // An intentional transient popover can escape its anchor horizontally;
  // document scrollWidth is checked separately, and no dialogs are opened in
  // this sweep.
  for(let n=e;n&&n!==root;n=n.parentElement){
   if(getComputedStyle(n).position==='fixed')return true;
  }
  return false
 }
 for(const e of options){
  if(exempt(e))continue;
  const r=R(e);
  if(r.left<Math.max(0,rb.left)-3||r.right>Math.min(out.viewport,rb.right)+3){
   out.overflow.push({...b(e),exemplar:(e.textContent||'').trim().slice(0,70)});
   if(out.overflow.length>=12)break
  }
 }
 const first=sel=>[...root.querySelectorAll(sel)].find(visible);
 function mandatory(selector){if(!first(selector))out.missing.push(selector)}
 function align(group,reference,selectors,required=true){
  const a=first(reference);
  const items=selectors.flatMap(s=>[...root.querySelectorAll(s)].filter(visible));
  out.matches.push({group,base:a?b(a):null,items:items.map(b),required});
 }
 if(!engineer&&route==='plot'){
  // Exact original defect: .v69 cards and bottom balance are separate DOM
  // branches in prior release but MUST align physically.
  mandatory('#help76Balance');
  align('manager plot and balance','.v69>.v69panel',['.v69>.v69panel','#help76Balance'])
 }else if(!engineer&&route==='home'){
  mandatory('#help76Balance');mandatory('.e77compact');
  align('manager home and appended cards','#d35.m61 .m70-flow>.m61-panel',['#d35.m61 .m70-flow>.m61-panel','#d35.m61>.m61-panel','#help76Balance','#page27>.box27','.e77compact'])
 }else if(!engineer&&route==='eng'){
  align('manager engineering summary','.v69>.v69panel',['.v69>.v69panel'])
 }else if(route==='reports'){
  mandatory('#server77Host>.server77');if(engineer)mandatory('#tep761Panel>.tep761');
  align('report / server / local audit cards','#page27>.box27.report68',['#page27>.box27.report68','#server77Host>.server77','#page27>.role69-reports-link','#tep761Panel>.tep761','#page27>.report68-extras'])
 }else if(engineer&&route==='ready53'){
  // Readiness and newly appended quality are separate outer groups, each
  // uses the same content column.
  mandatory('#quality77Host>.quality77');
  align('engineer readiness / quality','#ready53',['#quality77Host','#quality77Host>.quality77'])
 }else if(engineer&&route==='economic'){
  // New economics module is inside the legacy economic panel; align its
  // external card with old Economy75 panel rather than measuring table cells.
  mandatory('#econ77Host');
  align('engineer economy','#eco75',['#econ77Host'])
 }
 return out;
}"""


def check(page, route, engineer, width, errors):
    page.wait_for_function(
        "()=>document.fonts.status==='loaded'",
        timeout=20000,
    )
    page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
    m=page.evaluate(MEASURE,{"route":route,"engineer":engineer})
    prefix=f"{'ГИП' if engineer else 'Руководитель'} {route} @{width}"
    if m["noContent"] or m["root"] is None:
        errors.append(prefix+" no visible work area")
        return
    if m["scrollWidth"] > m["viewport"] + TOL:
        errors.append(prefix+f" document overflow: {m['scrollWidth']} vs {m['viewport']}")
    if m["root"]["left"] < -TOL or m["root"]["right"] > m["viewport"] + TOL:
        errors.append(prefix+f" root overflow: {m['root']}")
    if m["overflow"]:
        errors.append(prefix+" uncontained elements: "+json.dumps(m["overflow"],ensure_ascii=False))
    if m["missing"]:
        errors.append(prefix+" expected visible modules missing: "+str(m["missing"]))
    for group in m["matches"]:
        base=group["base"];items=group["items"]
        if group["required"] and (base is None or not items):
            errors.append(prefix+" missing alignment target: "+group["group"])
            continue
        if not base:
            continue
        for item in items:
            if abs(item["left"]-base["left"])>TOL or abs(item["right"]-base["right"])>TOL:
                errors.append(prefix+f" {group['group']} differs: {base} vs {item}")


def expand(page, route, engineer):
    # Open only the relevant optional panels, so their body and controls are
    # audited as well. No actions triggering paid external requests or model
    # changes.
    selectors={
      "plot":["#help76Balance details","#envelope77","#layout77Host details"],
      "home":["#help76Balance details"],
      "map30":["#point77Panel","#geo76Panel"],
      "ready53":["#quality77Host .quality77>details"],
      "economic":["#econ77Sensitivity","#econ77Schedule"],
      "reports":["#server77Host>.server77","#tep761","#report68Checks","#report68Backup"]
    }.get(route,[])
    for selector in selectors:
        page.evaluate("s=>{for(const d of document.querySelectorAll(s))if(d instanceof HTMLDetailsElement)d.open=true}",selector)


def main():
    srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    errors=[]; js_errors=[]
    try:
        with sync_playwright() as pw:
            opt={"headless":True,"args":["--no-sandbox"]}
            if os.environ.get("CHROME_EXECUTABLE"):opt["executable_path"]=os.environ["CHROME_EXECUTABLE"]
            browser=pw.chromium.launch(**opt)
            page=browser.new_page(viewport={"width":1920,"height":1080})
            page.on("pageerror",lambda e:js_errors.append(str(e)))
            page.on("dialog",lambda d:d.accept())
            page.goto(f"http://127.0.0.1:{srv.server_port}/")
            page.wait_for_function("window.Studio && window.Role69 && window.Help76 && window.Econ77")
            page.evaluate("Studio.setWorkView('legacy')")
            assert page.evaluate("NGRelease.version")=="0.89"
            # Precisely reproduce the screenshot: new plot 12 000 m2, Ж5,
            # selected intensive option, manager's land screen.
            page.evaluate("Studio.go('wizard')")
            page.locator("#area27").fill("12000")
            page.locator("#name27").fill("Синтетический ЖК — проект с длинным названием для контроля выравнивания")
            page.locator('#form27 details summary').click()
            page.locator("#s27zone").fill("Ж5")
            page.locator('#form27 button[type=submit]').click()
            page.locator('button[data-act=q55case2]:visible').first.click()
            assert page.locator('button[data-act=q55case2][aria-pressed=true]:visible').count(), "Intensive option not selected"
            page.evaluate("Studio.go('plot')")
            panel=page.locator("#help76Balance")
            panel.wait_for(state="visible")
            assert "12000" in "".join(panel.inner_text().split()), panel.inner_text()
            assert page.locator(".v69>.v69panel").count()>=3
            # Explicitly require the previously escaping balance in the exact
            # test, so removal of the module cannot make the geometry test pass.
            check(page,"plot",False,1920,errors)
            # Add synthetic economy data with a long evidence label. This
            # makes the optional manager sensitivity card actually show,
            # otherwise checking only a collapsed empty module would be weak.
            page.evaluate("""()=>{
             const d=Economy75.blank();
             d.cases=d.cases.map(()=>({priceHousing:100000,saleCommercial:0,priceCommercial:0,saleParking:0,priceParking:0,buildRate:50000,extraDirect:12000000,soft:10000000,landCost:80000000,fees:1500000,tax:2000000,finance:3500000,reservePct:5,target:15,source:'Синтетический источник с длинным названием — '+ 'Уточнение'.repeat(10)}));
             state.economy75=d; const q=Economy75.quantities(state); d.cases.forEach((c,i)=>{if(q[i]?.consentKey)c.salesEstimateKey=q[i].consentKey;}); Econ77.session(state).shifts.sales='10';
            }""")
            page.evaluate("Studio.go('home')")
            assert page.locator(".e77compact").is_visible(),"No manager sensitivity card with synthetic rates"
            manager_routes=["home","plot","eng","reports","ready53","history50","registry","portfolio","wizard"]
            for width,height in VIEWPORTS:
                page.set_viewport_size({"width":width,"height":height})
                for route in manager_routes:
                    if route=='home':
                        # Reopen the same test-only session after navigation.
                        # No dependence on transient object identity across legacy modules.
                        page.evaluate("Econ77.session(state).shifts.sales='10'")
                    page.evaluate("k=>Studio.go(k)",route)
                    assert not page.evaluate("document.body.classList.contains('pro27')"),route
                    expand(page,route,False)
                    check(page,route,False,width,errors)
            page.locator('button[data-act=pro]').first.click()
            engineer_routes=page.evaluate("Object.values(Role69.engineeringRoutes).flat()")
            engineer_routes=list(dict.fromkeys(["home",*engineer_routes]))
            for width,height in VIEWPORTS:
                page.set_viewport_size({"width":width,"height":height})
                for route in engineer_routes:
                    page.evaluate("k=>Studio.go(k)",route)
                    assert page.evaluate("document.body.classList.contains('pro27')"),route
                    expand(page,route,True)
                    check(page,route,True,width,errors)
            browser.close()
        if js_errors:errors.extend("JS exception: "+e for e in dict.fromkeys(js_errors))
        if errors:
            raise AssertionError("\n"+"\n".join(errors))
        print(f"PASS alignment771: {len(manager_routes)+len(engineer_routes)} visible routes × {len(VIEWPORTS)} CSS viewports; 12 000 м²/intensive, equal card edges, long labels, panel bodies, legitimate nested scroll.")
    finally:
        srv.shutdown();srv.server_close()


if __name__=="__main__":
    main()
