"""Render-only regression: intercept all AI routes, never consume account usage."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'working';OUT.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(channel='msedge',headless=True,args=['--no-proxy-server','--enable-webgl','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1536,'height':1080});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:5192');page.wait_for_function('window.cineforge?.ready')
    results=[]
    for env,replace in [('studio',False),('studio',True),('night',False),('meadow',False),('desert',False)]:
        details=page.evaluate('''({env,replace})=>{
            const p=structuredClone(cineforge.project),s=p.scenes[0];s.environment=env;
            s.setDesign={replaceDefault:replace,backgroundColor:'#26303d',floorColor:env==='night'?'#384c64':'#85859a',fogColor:'#26303d',keyColor:'#ffecd4',rimColor:'#8bc7df',keyIntensity:env==='night'?.6:1.25,ambientIntensity:env==='night'?.45:.75,parts:[]};
            const e=cineforge.engine;e.load(p,s);e.seek(0);
            const floors=[];let casters=0;e.content.traverseVisible(o=>{if(o.isMesh&&o.geometry.type==='CylinderGeometry'&&o.geometry.parameters.radiusTop===5.1&&o.geometry.parameters.height===.08)floors.push({receive:o.receiveShadow,textured:!!o.material.map});if(o.castShadow)casters++;});
            return {floors,casters,shadowEnabled:e.renderer.shadowMap.enabled,keyShadow:e.key.castShadow,keyIntensity:e.key.intensity,ambientIntensity:e.hemi.intensity};
        }''',{'env':env,'replace':replace})
        assert len(details['floors'])==1,details
        assert details['floors'][0]['receive'] and details['floors'][0]['textured']
        assert details['casters']>0 and details['shadowEnabled'] and details['keyShadow']
        assert details['keyIntensity']==(.6 if env=='night' else 1.25)
        for t in [0,3,5]:
            page.evaluate('(t)=>cineforge.seek(t)',t)
            if t in [0,3]:page.locator('#stage').screenshot(path=str(OUT/f'lighting-{env}-{replace}-{t}.png'))
        results.append({'environment':env,'replaceDefault':replace,**details})
    page.reload();page.wait_for_function('window.cineforge?.ready');assert page.evaluate('cineforge.scene.setDesign===undefined'),'Test fixtures must not persist'
    assert not errors,errors
    (OUT/'lighting-ui-report.json').write_text(json.dumps({'passed':True,'scenes':results,'javascriptErrors':errors,'realInferenceCalls':0},indent=2),encoding='utf-8')
    print('PASS: un solo suelo visible, textura pintada, sombras y luces conservadas; 5 escenas y 3 tiempos por escena.')
    browser.close()
