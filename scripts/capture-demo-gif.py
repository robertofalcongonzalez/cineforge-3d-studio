"""Capture the public Demo editor with Playwright; encode a real-screen GIF.

Optional authoring tools: Python, Playwright with Edge, and Pillow.
Run from the repository root: python scripts/capture-demo-gif.py
Only writes docs/demo.gif and intermediate files under ignored working/demo-gif.
"""
import json
import math
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'working' / 'demo-gif'
OUT.mkdir(parents=True, exist_ok=True)
URL = 'https://robertofalcongonzalez.github.io/cineforge-3d-studio/'
frames = []
errors = []
external = []

with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge', headless=True, args=['--no-proxy-server', '--enable-webgl', '--enable-unsafe-swiftshader'])
    context = browser.new_context(viewport={'width': 1280, 'height': 960}, device_scale_factor=1)
    page = context.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: external.append(r.url) if r.url.startswith('http') and not r.url.startswith(URL) else None)
    page.goto(URL)
    page.wait_for_load_state('networkidle')
    page.wait_for_function('window.cineforge?.ready')
    assert page.locator('#generation-mode').input_value() == 'local'
    assert not page.evaluate('cineforge.aiStatus.configured')

    def grab(stage, duration=100):
        file = OUT / f'frame-{len(frames):04d}.png'
        page.screenshot(path=str(file))
        frames.append({'path': file.name, 'stage': stage, 'durationMs': duration})

    page.locator('#timeline').fill('0')
    grab('director', 600)
    for i in range(1, 71):
        page.locator('#timeline').fill(str(i / 10))
        grab('director', 500 if i == 70 else 100)
    print('Director: escena real muestreada de 0 a 7 s.', flush=True)

    page.locator('#free-camera').click()
    assert page.evaluate('cineforge.engine.mode') == 'free'
    grab('free-camera', 450)
    box = page.locator('#viewport').bounding_box()
    x, y = box['x'] + box['width'] * .52, box['y'] + box['height'] * .52
    page.mouse.move(x, y)
    page.mouse.down()
    for i in range(1, 25):
        page.mouse.move(x + 45 * i / 24, y)
        grab('free-camera')
    page.mouse.up()
    grab('free-camera', 400)
    print('Libre: orbita frontal acotada con el control real.', flush=True)

    page.locator('#director-camera').click()
    grab('return-director', 300)
    page.locator('[data-action="4"]').click()
    grab('timeline-editor', 700)
    page.locator('#action-duration').fill('2')
    grab('timeline-editor', 700)
    page.locator('#action-form [type=submit]').click()
    assert 'Bloque actualizado' in page.locator('#message').inner_text()
    assert page.evaluate('cineforge.scene.compiledScript.actingTimeline[4].duration') == 2
    page.locator('#timeline').fill('5')
    grab('edited-result', 1100)
    assert not errors, errors
    assert not external, external
    browser.close()

# One shared palette avoids color changes between frames. Holds are represented
# by durations rather than redundant screenshots. No generated or composited UI.
size = (1120, 840)
samples = sorted(set([round(i * (len(frames) - 1) / 11) for i in range(12)] + [len(frames)-4, len(frames)-3, len(frames)-2]))
sheet = Image.new('RGB', (280 * 4, 210 * math.ceil(len(samples) / 4)))
for n, index in enumerate(samples):
    with Image.open(OUT / frames[index]['path']) as image:
        sheet.paste(image.convert('RGB').resize((280, 210), Image.Resampling.LANCZOS), ((n % 4) * 280, (n // 4) * 210))
palette = sheet.quantize(colors=192, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
encoded = []
for frame in frames:
    with Image.open(OUT / frame['path']) as image:
        encoded.append(image.convert('RGB').resize(size, Image.Resampling.LANCZOS).quantize(palette=palette, dither=Image.Dither.NONE))
target = ROOT / 'docs' / 'demo.gif'
target.parent.mkdir(exist_ok=True)
encoded[0].save(target, save_all=True, append_images=encoded[1:], duration=[f['durationMs'] for f in frames], loop=0, optimize=True, disposal=1)
with Image.open(target) as gif:
    duration = 0
    for i in range(gif.n_frames):
        gif.seek(i)
        duration += gif.info.get('duration', 0)
    report = {'path': 'docs/demo.gif', 'width': gif.width, 'height': gif.height, 'frames': gif.n_frames, 'durationMs': duration, 'loop': gif.info.get('loop'), 'bytes': target.stat().st_size, 'source': URL, 'javascriptErrors': errors, 'externalRequests': external, 'realAIRequests': 0}
assert report['bytes'] < 8 * 1024 * 1024, report
(OUT / 'frames.json').write_text(json.dumps(frames, indent=2) + '\n', encoding='utf-8')
(OUT / 'report.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
print(json.dumps(report), flush=True)
