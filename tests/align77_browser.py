"""Regression for common outer column, every routable manager/engineer page,
and expanded new modules, with dedicated horizontally scrollable tables."""
from pathlib import Path
import functools, http.server, os, threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / "dist"


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


MEASURE = """() => {
 const shown=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden';
 const box=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width};};
 const root=shown(document.querySelector('#page27'))?document.querySelector('#page27'):document.querySelector('main');
 const b=box(root),w=innerWidth,issues=[];
 if(!shown(root)||b.width<=0)issues.push('missing active page');
 if(b.left< -2||b.right>w+2)issues.push('page extends beyond viewport: '+JSON.stringify(b));
 const equal=(a,c)=>Math.abs(a.left-c.left)<=2&&Math.abs(a.right-c.right)<=2;
 const outer=[...root.querySelectorAll(':scope > .v69,:scope > .ready69,:scope > #d35.m61,:scope > #review34,:scope > .n54')].filter(shown);
 for(const e of outer)if(!equal(box(e),b))issues.push('narrow/wide outer wrapper '+e.className+': '+JSON.stringify(box(e)));
 for(const e of [...root.children].filter(shown)){
  const r=box(e);
  if(r.left<b.left-2||r.right>b.right+2)issues.push('direct child overflow '+(e.id||e.className)+': '+JSON.stringify(r));
 }
 const help=document.querySelector('#help76Balance');
 if(shown(help)){
  const parent=help.parentElement,rr=box(help),p=box(parent);
  if(!equal(rr,p))issues.push('balance differs from parent column '+JSON.stringify(rr)+' vs '+JSON.stringify(p));
  if(parent.matches('.v69')){
   const sibling=[...parent.querySelectorAll(':scope > .v69panel')].find(shown);
   if(!sibling||!equal(rr,box(sibling)))issues.push('balance not aligned to manager land cards');
  }
 }
 if(document.documentElement.scrollWidth>w+4||document.body.scrollWidth>w+4){
   const scrollable=e=>{for(let p=e.parentElement;p&&p!==root;p=p.parentElement){const cs=getComputedStyle(p);if(['auto','scroll'].includes(cs.overflowX)&&p.scrollWidth>p.clientWidth+1)return true;}return false};
   const offenders=[...document.querySelectorAll('body *')].filter(e=>shown(e)&&box(e).width>0&&(box(e).right>w+3||box(e).left< -3)&&!scrollable(e)).slice(0,12).map(e=>({tag:e.tagName,id:e.id,cls:(typeof e.className==='string'?e.className:''),...box(e)}));
   issues.push('document horizontal scroll: client='+document.documentElement.clientWidth+' scroll='+document.documentElement.scrollWidth+' body='+document.body.scrollWidth+' viewport='+w+' offenders='+JSON.stringify(offenders));
 }
 return {issues,root:b,viewport:w,help:shown(help)?box(help):null,role:document.body.classList.contains('pro27')?'engineer':'manager'};
}"""


def expand_layouts(page, route):
    # Open only known purely local presentation controls, not service requests.
    selectors = {
        "plot": ["#help76Balance .h76legend", "#program76", "#envelope77", "#layout77Host > .layout77 > details"],
        "home": ["#help76Balance .h76legend", "#help76Balance .h76preview"],
        "map30": ["#point77Panel", ".geo76"],
        "economic": ["#econ77Sensitivity", "#econ77Schedule"],
        "ready53": ["#quality77Host .quality77 > details"],
    }.get(route, [])
    page.evaluate("""(selectors) => {
        for(const s of selectors) for(const d of document.querySelectorAll(s)){
            if(d.tagName==='DETAILS'&&d.getClientRects().length) d.open=true;
        }
    }""", selectors)


def main():
    server = http.server.ThreadingHTTPServer(
        ("127.0.0.1", 0), functools.partial(Handler, directory=str(ROOT))
    )
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            opt = {"headless": True, "args": ["--no-sandbox"]}
            if os.environ.get("CHROME_EXECUTABLE"):
                opt["executable_path"] = os.environ["CHROME_EXECUTABLE"]
            browser = pw.chromium.launch(**opt)
            page = browser.new_page(viewport={"width": 1600, "height": 960})
            page.on("dialog", lambda d: d.accept())
            page.goto(f"http://127.0.0.1:{server.server_port}/")
            page.wait_for_function("window.Studio && window.Role69 && window.Help76")
            page.evaluate("Studio.setWorkView('legacy')")
            page.evaluate("Studio.go('wizard')")
            page.locator("#area27").fill("12000")
            page.locator("#name27").fill("Новый ЖК · контроль выравнивания с длинным названием")
            page.locator("#form27 button[type=submit]").click()
            page.evaluate("Studio.go('home')")
            # Exact manager scenario from the user screenshot.
            variant = page.locator('[data-act=q55case2]')
            if variant.count() and variant.first.is_visible() and variant.first.is_enabled():
                variant.first.click()
            manager = ["home","plot","eng","portfolio","reports","wizard","history50","ready53","registry"]
            engineer = list(dict.fromkeys(["home"] + page.evaluate("Object.values(Role69.engineeringRoutes).flat()")))
            fails = []
            count = 0

            def check(role, width, routes):
                nonlocal count
                page.set_viewport_size({"width":width,"height":920})
                actual = page.evaluate("document.body.classList.contains('pro27')")
                want = role == "engineer"
                if actual != want:
                    page.locator('button[data-act='+("pro" if want else "boss")+']').first.click()
                for route in routes:
                    page.evaluate("(route)=>Studio.go(route)", route)
                    expand_layouts(page,route)
                    page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
                    m = page.evaluate(MEASURE)
                    count += 1
                    local_issues = list(m["issues"])
                    if m["role"] != role: local_issues.append("unexpected role "+m["role"])
                    if role=="manager" and route=="plot" and m["help"] is None: local_issues.append("expected territory balance missing")
                    if local_issues:
                        fails.append(f"{role} {width}px {route}: "+"; ".join(local_issues))
                    else:
                        print(f"PASS align77 {role} {width}px {route} column {m['root']['width']:.1f}",flush=True)

            for wide in (1600,390):
                check("manager",wide,manager)
                check("engineer",wide,engineer)
            # Width at which the 1320px/1440px mismatch becomes visible, plus
            # intermediate and very narrow controls/cards.
            for wide in (1440,1024,320):
                check("manager",wide,["home","plot","eng","reports"])
                check("engineer",wide,["home","plot","map30","economic","ready53","reports"])
            if fails:
                raise AssertionError(f"{len(fails)} of {count} route/width checks failed:\n"+"\n".join(fails))
            print(f"PASS align77: {count} route/width checks; manager territory card aligned to parent and adjoining cards; document no horizontal scroll.",flush=True)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
