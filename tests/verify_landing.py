"""Local landing acceptance: no external requests, responsive, static content."""
import json
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'working'; OUT.mkdir(exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT/'sites/adsense-root')))
Thread(target=server.serve_forever,daemon=True).start()
URL = 'http://127.0.0.1:'+str(server.server_port)
with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge', headless=True,args=['--no-proxy-server'])
    remote, errors = [], []
    context = browser.new_context(viewport={'width':1440,'height':1000})
    page = context.new_page()
    page.on('request', lambda r: remote.append(r.url) if r.url.startswith('http') and not r.url.startswith(URL) else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    assert page.goto(URL).status == 200
    assert page.locator('html').get_attribute('lang') == 'pt-BR'
    assert page.locator('h1').count() == 1
    assert page.locator('details').count() == 8
    assert page.locator('.advertisement').is_hidden()
    assert page.locator('script[src*="googlesyndication"]').count() == 0
    assert page.locator('img').evaluate_all('(imgs)=>imgs.every(i=>i.complete&&i.naturalWidth>0&&Number(i.width)>0)')
    page.keyboard.press('Tab')
    assert page.locator('.skip').evaluate('(e)=>e===document.activeElement')
    for width,height in [(1440,1000),(390,844)]:
        page.set_viewport_size({'width':width,'height':height})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
        page.screenshot(path=str(OUT/f'landing-{width}.png'),full_page=True)
    for link in page.locator('a[href^="#"]').evaluate_all('(links)=>links.map(a=>a.hash)'):
        assert page.locator(link).count() == 1, link
    for name in ['privacy.html','terms.html','contact.html','404.html','robots.txt','sitemap.xml','favicon.svg']:
        assert context.request.get(URL+'/'+name).status == 200, name
    for name in ['privacy.html','terms.html','contact.html']:
        page.goto(URL+'/'+name)
        assert page.locator('h1').count() == 1
        assert page.locator('script[src$="adsense.js"]').count() == 0
    assert not remote, remote
    assert not errors, errors
    context.close()
    context = browser.new_context(java_script_enabled=False,viewport={'width':390,'height':844})
    page=context.new_page(); page.goto(URL)
    assert page.locator('h1').is_visible()
    page.locator('summary').first.click()
    assert page.locator('details').first.get_attribute('open') is not None
    assert page.locator('a.button').first.is_visible()
    context.close(); browser.close()
report={'passed':True,'responsiveWidths':[1440,390],'externalRequests':remote,'javascriptErrors':errors,'readableWithoutJavaScript':True,'adsDisabled':True,'legalPages':3,'keyboardSkipLink':True}
(OUT/'landing-verification.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
print(json.dumps(report))
server.shutdown()
