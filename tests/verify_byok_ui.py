"""Static browser integration checks; all provider responses are simulated."""
import json
import re
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'working' / 'phase1'
OUT.mkdir(parents=True, exist_ok=True)
URL = 'http://127.0.0.1:5193'
KEY = 'fixture-browser-credential'
node = """
import {starterProject} from './src/model.js';
import {aiContext} from './src/ai-contract.js';
import {resultFor,envelope} from './tests/byok-fixtures.mjs';
const p=starterProject(),context=aiContext(p,p.scenes[0]),out={};
for(const provider of ['openai','gemini','claude']){out[provider]={};for(const kind of ['test','character','object','scene'])out[provider][kind]=envelope(provider,resultFor(kind,context));}
console.log(JSON.stringify(out));
"""
fixtures = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', node], cwd=ROOT, encoding='utf-8'))
report = {'demo': [], 'providers': {}, 'errors': []}

with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge', headless=True, args=['--no-proxy-server', '--enable-webgl', '--enable-unsafe-swiftshader'])
    context = browser.new_context(viewport={'width': 1536, 'height': 1080}, accept_downloads=True, permissions=['clipboard-read', 'clipboard-write'])
    page = context.new_page()
    errors, requests, calls, pending = [], [], [], []
    state = {'mode': 'ok'}
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: requests.append(r.url))

    def ready():
        page.wait_for_load_state('networkidle')
        page.wait_for_function('window.cineforge?.ready')

    def status():
        return page.locator('#message').inner_text()

    def provider_route(route):
        req = route.request
        headers = {'Access-Control-Allow-Origin': URL, 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json'}
        if req.method == 'OPTIONS':
            route.fulfill(status=204, headers=headers)
            return
        body = req.post_data_json
        if 'api.openai.com' in req.url:
            provider = 'openai'
            assert req.headers['authorization'] == 'Bearer ' + KEY
            assert body['text']['format']['strict'] is True
            payload = json.loads(body['input'][1]['content'])
        elif 'googleapis.com' in req.url:
            provider = 'gemini'
            assert req.headers['x-goog-api-key'] == KEY
            assert body['generationConfig']['responseMimeType'] == 'application/json'
            payload = json.loads(body['contents'][0]['parts'][0]['text'])
        else:
            provider = 'claude'
            assert req.headers['x-api-key'] == KEY
            assert req.headers['anthropic-dangerous-direct-browser-access'] == 'true'
            assert body['output_config']['format']['type'] == 'json_schema'
            payload = json.loads(body['messages'][0]['content'].split('\nContrato original')[0])
        assert KEY not in req.post_data and KEY not in req.url
        calls.append({'provider': provider, 'kind': payload['task']})
        if state['mode'] == 'wait':
            pending.append(route)
            return
        if state['mode'] == 'error':
            route.fulfill(status=429, headers={**headers, 'Retry-After': '12'}, body=json.dumps({'error': {'code': 'rate_limit_exceeded', 'type': 'rate_limit_error', 'status': 'RESOURCE_EXHAUSTED', 'message': KEY}}))
            return
        result = fixtures[provider][payload['task']]
        if state['mode'] == 'invalid':
            result = {'status': 'incomplete'} if provider == 'openai' else {'candidates': []} if provider == 'gemini' else {'stop_reason': 'max_tokens'}
        route.fulfill(status=200, headers=headers, body=json.dumps(result))

    page.route(re.compile(r'https://(api\.openai\.com|generativelanguage\.googleapis\.com|api\.anthropic\.com)/.*'), provider_route)
    page.goto(URL)
    ready()
    assert page.locator('#generation-mode').input_value() == 'local'
    assert not any('/api/' in u or not u.startswith(URL) for u in requests)
    assert page.locator('[data-action]').count() == 5
    context.set_offline(True)
    page.locator('#play').click()
    page.wait_for_function('cineforge.engine.time > .4')
    page.locator('#play').click()
    page.locator('#free-camera').click()
    assert page.evaluate('cineforge.engine.mode') == 'free'
    page.locator('#director-camera').click()
    page.locator('[data-action="4"]').click()
    before = page.evaluate('JSON.stringify(cineforge.scene)')
    page.locator('#action-duration').fill('20')
    page.locator('#action-form [type=submit]').click()
    assert page.locator('#action-error').inner_text()
    assert page.evaluate('JSON.stringify(cineforge.scene)') == before
    page.locator('#action-start').fill('4.4')
    page.locator('#action-duration').fill('2')
    page.locator('#action-dialogue').fill('Edición local de prueba')
    page.locator('#action-form [type=submit]').click()
    assert 'Bloque actualizado' in status()
    assert page.evaluate('cineforge.scene.compiledScript.actingTimeline[4].start') == 4.4
    page.locator('#copy-ir').click()
    assert json.loads(page.evaluate('navigator.clipboard.readText()'))['actingTimeline'][4]['duration'] == 2
    assert not calls
    report['demo'] = ['no API requests on startup', 'offline playback and both cameras', 'validated timeline edit and rejected out-of-range timing', 'copy JSON offline']
    context.set_offline(False)
    page.reload()
    ready()
    assert page.evaluate('cineforge.scene.compiledScript.actingTimeline[4].start') == 4.4
    page.screenshot(path=str(OUT / 'desktop.png'), full_page=True)

    for provider in ['openai', 'gemini', 'claude']:
        page.evaluate('localStorage.removeItem("cineforge.projects.v1")')
        page.reload()
        ready()
        page.locator('#ai-settings').click()
        page.locator('#ai-provider').select_option(provider)
        page.locator('#ai-key').fill(KEY)
        page.locator('#ai-model').fill('fixture-model')
        count = len(calls)
        page.locator('#ai-config-form [type=submit]').click()
        assert 'configurado' in status(), status()
        assert len(calls) == count
        assert page.locator('#ai-key').input_value() == ''
        assert KEY not in page.evaluate('JSON.stringify(cineforge.aiStatus)')
        page.locator('#test-ai').click()
        page.wait_for_function("document.querySelector('#message').textContent.includes('Conexión comprobada')")
        page.locator('[data-tab=objects]').click()
        form = page.locator('#object-form')
        form.locator('[name=name]').fill('Objeto ' + provider)
        form.locator('[name=prompt]').fill('Un telescopio de prueba')
        form.locator('button').click()
        page.wait_for_function("document.querySelector('#message').textContent.includes('creado.')")
        page.locator('#close-preview').click()
        page.locator('[data-edit-asset]').last.click()
        page.locator('#edit-asset-prompt').fill('Rediseño simulado')
        page.locator('#asset-edit-form [type=submit], #asset-edit-form .gold-button').click()
        page.wait_for_function("document.querySelector('#message').textContent.includes('regenerado con IA')")
        page.locator('#close-preview').click()
        page.locator('#direction').fill('Escena simulada')
        page.locator('#compile').click()
        page.wait_for_function("document.querySelector('#cancel-ai').hidden")
        assert 'Escena creada por' in status(), status()
        page.locator('#stop').click()
        before = page.evaluate('JSON.stringify(cineforge.project)')
        for mode in ['error', 'invalid']:
            state['mode'] = mode
            page.locator('#compile').click()
            page.wait_for_function("document.querySelector('#cancel-ai').hidden")
            assert page.evaluate('JSON.stringify(cineforge.project)') == before
            assert KEY not in status()
        state['mode'] = 'wait'
        page.locator('#compile').click()
        page.wait_for_function("!document.querySelector('#cancel-ai').hidden")
        page.locator('#cancel-ai').click()
        page.wait_for_function("document.querySelector('#cancel-ai').hidden")
        assert 'cancelada' in status()
        assert page.evaluate('JSON.stringify(cineforge.project)') == before
        for route in pending:
            try:
                route.abort()
            except Exception:
                pass
        pending.clear()
        state['mode'] = 'ok'
        count = len(calls)
        page.reload()
        ready()
        assert len(calls) == count
        assert page.evaluate('cineforge.aiStatus.configured')
        assert page.evaluate('cineforge.aiStatus.provider') == provider
        assert page.evaluate('JSON.parse(localStorage.getItem("cineforge.byok.v1")).apiKey') == KEY
        page.locator('.file-menu summary').click()
        with page.expect_download() as download:
            page.locator('#export-project').click()
        path = OUT / ('project-' + provider + '.json')
        download.value.save_as(path)
        assert KEY not in path.read_text(encoding='utf-8')
        with page.expect_download() as download:
            page.locator('#export-skill').click()
        path = OUT / ('skill-' + provider + '.zip')
        download.value.save_as(path)
        assert KEY.encode() not in path.read_bytes()
        page.locator('#ai-settings').click()
        page.locator('#disconnect-ai').click()
        assert page.evaluate('localStorage.getItem("cineforge.byok.v1")') is None
        assert page.locator('#generation-mode').input_value() == 'local'
        page.locator('#close-ai').click()
        report['providers'][provider] = ['save and reload without network', 'explicit connection test', 'asset and scene generation', 'quota and truncated response preserve project', 'cancel preserves project', 'exports contain no credential', 'delete key returns to Demo']

    assert not errors, errors
    assert not any('/api/' in u for u in requests)
    mobile = browser.new_context(viewport={'width': 390, 'height': 844})
    m = mobile.new_page()
    m.on('pageerror', lambda e: errors.append(str(e)))
    m.goto(URL)
    m.wait_for_load_state('networkidle')
    m.wait_for_function('window.cineforge?.ready')
    assert m.evaluate('document.documentElement.scrollWidth <= innerWidth')
    m.screenshot(path=str(OUT / 'mobile.png'), full_page=True)
    m.locator('#ai-settings').click()
    assert m.locator('#ai-config-form [type=submit]').is_visible()
    m.screenshot(path=str(OUT / 'mobile-byok.png'), full_page=True)
    assert not errors, errors
    report['errors'] = errors
    report['provider_requests'] = len(calls)
    (OUT / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(report, ensure_ascii=True))
    browser.close()
