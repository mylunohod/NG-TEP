"""Synthetic browser-only history. All HTTPS traffic terminates in Playwright."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1] / 'dist'
ORIGIN = 'https://history.invalid/'
CAD = '69:99:9999999:999999999998'
OTHER = '69:99:9999999:999999999997'


def main():
    profile = 'first'
    accept = True
    calls, errors = [], []

    def route(r):
        if not r.request.url.startswith(ORIGIN):
            return r.abort()
        path = urlsplit(r.request.url).path
        if path == '/api/session':
            return r.fulfill(json=dict(session='fixture', transport='web74', configured=True))
        if path.startswith('/api/'):
            if r.request.method == 'POST':
                calls.append((path, r.request.post_data_json))
            return r.fulfill(status=503, json={'error': 'Учебная ошибка'})
        if path == '/':
            meta = ('<meta name="ng-public-demo" content="true">' if profile == 'demo'
                    else f'<meta name="ng-history-profile" content="{profile}">')
            return r.fulfill(content_type='text/html', body=(ROOT / 'index.html').read_text().replace('<head>', '<head>'+meta))
        file = (ROOT / path[1:]).resolve()
        if file.is_relative_to(ROOT) and file.is_file():
            return r.fulfill(path=file)
        return r.abort()

    with sync_playwright() as pw:
        options = {'args': ['--no-sandbox']}
        if os.getenv('CHROME_EXECUTABLE'):
            options['executable_path'] = os.environ['CHROME_EXECUTABLE']
        browser = pw.chromium.launch(**options)
        p = browser.new_page(viewport=dict(width=1366, height=768))
        p.set_default_timeout(12000)
        p.route('**/*', route)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('dialog', lambda d: d.accept() if accept else d.dismiss())
        p.goto(ORIGIN)
        form = p.locator('#work79QuickForm')
        cad = form.locator('[name=cad]')
        history = p.locator('.cadHistory')
        summary = history.locator('summary')
        picks = history.locator('.cadHistoryList button:first-child')
        docs = form.locator('[data-work79-documents]')

        def draft():
            p.wait_for_function('window.Studio && document.querySelector("#ng27 button[data-act=new]")')
            if not form.is_visible():
                p.locator('#ng27 button[data-act=new]').first.click()
            form.wait_for()

        def open_history(expected, empty_status='пока нет'):
            summary.press('Enter')
            # <details> exposes the previous status before the toggle handler
            # rebuilds the rows. Wait for the requested result, including order.
            status = history.locator('[role=status]')
            expect(status).to_be_visible()
            if expected:
                expect(picks).to_have_text(expected)
            else:
                expect(status).to_contain_text(empty_status)
                expect(picks).to_have_count(0)
            assert picks.all_text_contents() == expected

        open_history([])
        summary.press('Escape')
        form.locator('[name=region]').select_option('tver')
        cad.fill('bad')
        docs.click()
        open_history([])
        summary.press('Escape')
        cad.fill('  '+CAD.replace(':', ' : ')+'  ')
        docs.click()
        p.locator('[data-module=gipland]').wait_for()
        assert p.evaluate('state.gip.land.cad') == CAD
        p.reload()
        draft()
        assert not cad.input_value()
        before = p.evaluate('JSON.stringify(state)')
        open_history([CAD])
        assert history.locator('time').get_attribute('datetime')
        for width in (1920, 1366, 320, 390):
            p.set_viewport_size(dict(width=width, height=768))
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert picks.first.evaluate('e=>e.scrollWidth<=e.clientWidth+1 && e.scrollHeight<=e.clientHeight+1')
            if os.getenv('NG_VISUAL_OUT'):
                out = Path(os.environ['NG_VISUAL_OUT'])
                out.mkdir(parents=True, exist_ok=True)
                form.screenshot(path=out/f'history-{width}.png')
        picks.first.press('Enter')
        assert cad.input_value() == CAD and cad.evaluate('e=>e===document.activeElement')
        assert p.evaluate('JSON.stringify(state)') == before and not calls
        p.set_viewport_size(dict(width=1366, height=768))
        p.locator('#ng27 button[data-act=pro]').first.click()
        p.evaluate("Studio.go('map30')")
        field = p.locator('#m30Query')
        field.fill(OTHER)
        accept = False
        p.locator('#m30Online').click()
        open_history([CAD])
        assert not calls
        accept = True
        p.locator('#m30Online').click()
        p.get_by_text('Учебная ошибка', exact=True).wait_for()
        assert len(calls) == 1 and calls[0][0] == '/api/parcel'
        assert calls[0][1] == dict(cad=OTHER, demo=False, consent=True)
        assert picks.all_text_contents() == [OTHER, CAD]
        picks.last.click()
        assert field.input_value() == CAD and len(calls) == 1
        p.locator('#m30Region').select_option('tver')
        field.press('Enter')
        open_history([CAD, OTHER])
        p.evaluate("Studio.go('cad29')")
        p.locator('#cr29').select_option('tver')
        ids = ['69:99:9999999:'+str(990000000000+i) for i in range(22)]
        p.locator('#cq29').fill('; '.join(ids))
        p.locator('[data-act=find29]').click()
        open_history(ids[::-1][:20])
        history.get_by_role('button', name='Удалить '+ids[-1]).click()
        assert picks.all_text_contents() == ids[::-1][1:20]
        for profile in ('other', 'demo', 'first'):
            p.reload()
            draft()
            open_history(ids[::-1][1:20] if profile == 'first' else [])
        clear = history.get_by_text('Очистить историю', exact=True)
        accept = False
        clear.click()
        assert picks.count() == 19
        accept = True
        clear.click()
        assert not picks.count()
        p.reload()
        draft()
        open_history([])
        summary.press('Escape')
        form.locator('[name=region]').select_option('tver')
        form.locator('[name=area]').fill('12000')
        cad.fill(OTHER)
        form.locator('[type=submit]').click()
        p.wait_for_function('Number(state.shared.land)===12000')
        draft()
        open_history([])
        assert len(calls) == 1
        p.evaluate("""()=>{const get=Storage.prototype.getItem;
          Storage.prototype.getItem=function(k){if(k.startsWith('ng.cadHistory.'))throw Error('blocked');return get.call(this,k)}}""")
        summary.press('Escape')
        open_history([], 'недоступна')
        form.locator('[name=region]').select_option('tver')
        cad.fill(CAD)
        docs.click()
        p.locator('[data-module=gipland]').wait_for()
        assert len(calls) == 1 and not errors, (calls,errors)
        browser.close()
        print('PASS cadastral query history, profiles, quota consent, storage failure, keyboard and mobile')


if __name__ == '__main__':
    main()
