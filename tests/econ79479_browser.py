"""Full profile workflow in actual browser; SYNTHETIC-only values."""
import functools,http.server,json,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'dist'
OUT=Path(os.environ.get('NG_VISUAL_OUT','/tmp/ng794'));OUT.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
profile={'kind':'ng-tep-corporate-profile','version':1,'profileName':'Учебный профиль — синтетика','classes':[{'id':'sample','label':'Учебный класс','coefficients':{'MOP-USEFUL':.56,'CONC-RATIO':.321,'REBAR-RATIO':.01234,'MASONRY-RATIO':.093,'WINDOW-RATIO':.113,'MOP-RATIO':.138,'FACADE-RATIO':.67}}],'budget':{'rate':12345,'basis':'realizable','rateIncludesClassCoefficients':True,'included':{'designExpertise':True,'marketing':False,'realEstate':False,'projectTeam':False,'landscape':True,'onsiteNetworks':True,'land':False,'offsiteNetworks':False,'rso':False,'financing':None,'sales':None,'tax':None,'reserve':None,'other':None},'sourceNote':'Учебная фикстура — не реальные цены'},'parameters':[]}
try:
    with sync_playwright() as pw:
        op={'headless':True,'args':['--no-sandbox']}
        if os.environ.get('CHROME_EXECUTABLE'):op['executable_path']=os.environ['CHROME_EXECUTABLE']
        b=pw.chromium.launch(**op);p=b.new_page(viewport={'width':1366,'height':930});errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.accept())
        p.route('**/*',lambda r:r.continue_() if r.request.url.startswith((f'http://127.0.0.1:{server.server_port}/','data:','blob:')) else r.abort())
        p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('window.Studio && window.Economy75 && window.Materials794 && window.Work79')
        assert p.evaluate('NGRelease.version')=='0.89'
        q=p.locator('#work79QuickForm');q.locator('[name=region]').select_option('tver');q.locator('[name=area]').fill('12000');q.locator('[type=submit]').click()
        p.locator('#work79').wait_for()
        p.locator('.w792economy [data-act="go-economic"]').click()
        p.locator('#eco75-profile').wait_for(state='visible')
        # Regression: long "What to clarify" notes once grew this table to
        # 13,120 px and pushed all scenario columns outside the viewport.
        # Test both initial and expanded states; local horizontal scrolling
        # is allowed on narrow screens but the full page must never overflow.
        def table_widths():
            return p.evaluate("""()=>[...document.querySelectorAll('#eco75 .e75table')].filter(t=>!t.closest('details:not([open])')&&t.getClientRects().length&&t.getBoundingClientRect().width>0).map(t=>({width:t.getBoundingClientRect().width,wrapper:t.parentElement.clientWidth,layout:getComputedStyle(t).tableLayout,cols:[...t.querySelectorAll('thead th')].map(e=>e.getBoundingClientRect().width),label:t.querySelector('thead th').textContent,units:t.querySelector('thead th:nth-child(2)').textContent}))""")
        def verify_tables(expected):
            ts=table_widths()
            assert len(ts)==expected,ts
            for t in ts:
                assert t['layout']=='fixed' and t['width'] <= max(760,t['wrapper'])+3,t
                assert t['cols'][0]>=200 and abs(t['cols'][0]/t['width']-.32)<.02,t
                if t['units']=='Ед.':
                    assert abs(t['cols'][1]-64)<2,t
                    assert max(t['cols'][2:])-min(t['cols'][2:])<2,t
                else:
                    assert max(t['cols'][1:])-min(t['cols'][1:])<2,t
            assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3')
            return ts
        for w in [320,390,600,768,920,1024,1366,1497,1576,1920]:
            p.set_viewport_size({'width':w,'height':930})
            before=verify_tables(1)
            p.locator('#eco75 .e75issues summary').first.click()
            assert p.locator('#eco75 .e75issues[open] li').count()>0
            assert verify_tables(1)==before,(w,before,table_widths())
            p.locator('#eco75 .e75issues[open] summary').click()
            p.locator('#e75inputs>summary').click()
            verify_tables(3)
            p.locator('#e75inputs>summary').click()
        p.set_viewport_size({'width':1366,'height':930})
        print('PASS economic table proportions/long missing-data notes/three aligned scenario columns at 10 viewport widths')

        p.locator('#eco75-profile').set_input_files({'name':'test-profile.json','mimeType':'application/json','buffer':json.dumps(profile,ensure_ascii=False).encode()})
        p.wait_for_function("document.querySelector('#eco75-profile-apply')?.disabled===false")
        p.locator('#eco75-profile-apply').click()
        p.wait_for_function('state.economy75?.cases?.every(c=>c.realizableRate===12345)')
        qc=p.evaluate('()=>{const m=Economy75.model(state);return [m.q.map(q=>q.housing),m.results.map(r=>[r.housingBuild,r.cost,r.profit]),!!Materials794.getProfile(state)]}')
        # Revision 5: a rate alone cannot authorize an estimated realizable area.
        assert qc[2] and all(v is None for v in qc[0]) and all(r[0] is None and r[1] is None and r[2] is None for r in qc[1]),qc
        for i in range(3):
            p.locator(f'[data-e75-sales-estimate="{i}"]').check()
        qc=p.evaluate('()=>{const m=Economy75.model(state);return [m.q.map(q=>q.housing),m.results.map(r=>[r.housingBuild,r.cost,r.profit]),!!Materials794.getProfile(state)]}')
        assert qc[2] and all(abs(r[0]-qc[0][i]*12345)<0.01 and r[1] is None and r[2] is None for i,r in enumerate(qc[1])),qc
        assert p.evaluate("state.economy75.cases.every(c=>c.coverage.marketing===false && c.coverage.realEstate===false && c.coverage.projectTeam===false)")
        assert 'Бюджет реализуемой площади' in p.evaluate('Econ77.printable(state)')
        assert 'Бюджет реализуемой площади' in p.evaluate('Object.keys(Economy75.sheets(state))')
        p.locator('#e794materials>summary').click()
        p.locator('[data-m794-key="classId"]').select_option('sample')
        p.locator('[data-m794-key="apartmentsArea"]').fill('600');p.locator('[data-m794-key="apartmentsArea"]').press('Tab')
        p.locator('[data-m794-key="grossArea"]').fill('1000');p.locator('[data-m794-key="grossArea"]').press('Tab')
        text=p.locator('#materials794').inner_text();assert '321 м³' in text and '12,34 т' in text,text
        # The same project retains budget when navigating; no extra profile import is needed for quantities in this session.
        p.locator('[data-act="boss"]').click()
        p.evaluate("Studio.setWorkView('main'); Studio.go('home')")
        p.locator('[data-work79-metric="economy:Строительство жилья"]').wait_for()
        # The profile deliberately leaves several coverage statuses unconfirmed.
        # The arithmetic housing estimate must remain visible, but must not be
        # represented as a complete investment budget or counted in the known subtotal.
        assert 'условная оценка' in p.locator('[data-work79-metric="economy:Строительство жилья"]').inner_text().lower()
        assert p.locator('[data-work79-metric="economy:Затраты"],[data-work79-metric="economy:Разница"]').count()==0
        assert p.evaluate("(()=>{const a=Economy75.investment(state);return a.housingEstimate>0&&!a.housingIncluded&&a.subtotal===null&&!a.complete})()")
        for i in [0,2,1]:
            if p.locator(f'[data-work79-scenario="case{i}"][data-work79-selected="false"] [data-act="q55case{i}"]').count():
                p.locator(f'[data-work79-scenario="case{i}"][data-work79-selected="false"] [data-act="q55case{i}"]').click()
            expected=qc[1][i][0];actual=p.locator('[data-work79-metric="economy:Строительство жилья"] dd').inner_text()
            assert int(''.join(c for c in actual if c.isdigit()))==round(expected),(expected,actual)
            assert p.locator('.e794casebudget').count()==3
        # Dashboard at six viewport widths and no horizontal document overflow.
        for w in [320,390,768,1024,1366,1920]:
            p.set_viewport_size({'width':w,'height':930});p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            assert p.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+3'),w
            if w in [390,1366]:p.locator('.w792economy').screenshot(path=str(OUT/f'econ794-{w}.png'),animations='disabled')
        # Reload persists rate / scope, but materials remain intentionally session-only.
        p.reload();p.wait_for_function('window.Studio && state.economy75?.cases?.[1]?.realizableRate===12345')
        assert p.evaluate('Materials794.getProfile(state)===null')
        assert not errors,errors
        b.close();print('PASS 0.83 profile import, included scope, materials, three budgets, PDF+Excel, reload, six widths')
finally:
    server.shutdown();server.server_close()
