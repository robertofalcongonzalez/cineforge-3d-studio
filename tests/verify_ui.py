"""Real browser acceptance tests. Run against the local server on port 5192."""
from pathlib import Path
import json, math, zipfile, struct, sys
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'working';OUT.mkdir(exist_ok=True)
URL=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:5192'

with sync_playwright() as p:
    browser=p.chromium.launch(channel='msedge',headless=True,args=['--no-proxy-server','--enable-webgl','--enable-unsafe-swiftshader'])
    context=browser.new_context(viewport={'width':1536,'height':1080},device_scale_factor=1,accept_downloads=True)
    page=context.new_page();errors=[];console_errors=[];remote=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:console_errors.append(m.text) if m.type=='error' else None)
    page.on('request',lambda r:remote.append(r.url) if r.url.startswith('http') and not r.url.startswith(URL) else None)
    def ready():
        page.wait_for_load_state('networkidle');page.wait_for_function('window.cineforge?.ready')
    def status():return page.locator('#message').inner_text()
    def seek(t):return page.evaluate('(t)=>cineforge.seek(t)',t)
    def apply(ir):
        page.locator('#ir-editor').fill(json.dumps(ir,ensure_ascii=False));page.locator('#apply-ir').click()
        assert 'validado' in status(),status()
    def export(button,name):
        if button=='#export-project':page.locator('.file-menu summary').click()
        with page.expect_download(timeout=30000) as info:page.locator(button).click()
        target=OUT/name;info.value.save_as(target);return target
    def create_asset(kind,name,prompt,style='illustrated'):
        page.locator(f'[data-tab="{"characters" if kind=="character" else "objects"}"]').click()
        form=page.locator(f'#{kind}-form');form.locator('[name=name]').fill(name);form.locator('[name=prompt]').fill(prompt)
        if kind=='character':form.locator('[name=style]').select_option(style)
        form.locator('button[type=submit],button').last.click()
        assert 'creado' in status(),status()
        return page.evaluate('(name)=>[...cineforge.project.characters,...cineforge.project.objects].find(a=>a.name===name).id',name)
    def add_asset(asset_id):
        page.locator('[data-tab=scenes]').click();page.locator('#add-instance-select').select_option(asset_id);page.locator('#add-instance').click()

    page.goto(URL);ready();page.locator('#generation-mode').select_option('local');assert page.evaluate('cineforge.engine.renderer.capabilities.isWebGL2')
    default_id=page.evaluate('cineforge.project.id');default_scene=page.evaluate('cineforge.scene.id')
    assert page.locator('.asset-card').count()==4
    seek(1.8);a=page.locator('#viewport').screenshot()
    for t in [6,0,4,1.8]:seek(t)
    assert page.locator('#viewport').screenshot()==a,'Seek-history changes pixels'
    r=seek(1.8);hand=r['contacts']['Pedro']['handR'];prop=r['contacts']['Pedro']['prop']
    assert max(abs(hand[i]-prop[i]) for i in [0,1])<1e-6
    page.screenshot(path=str(OUT/'studio-desktop.png'),full_page=True)
    page.get_by_role('button',name='Reproducir',exact=True).click();page.wait_for_timeout(500);assert page.evaluate('cineforge.engine.playing && cineforge.engine.time>2')
    page.get_by_role('button',name='Pausar',exact=True).click();assert not page.evaluate('cineforge.engine.playing')
    page.locator('#timeline').fill('5.2');assert page.evaluate('cineforge.engine.time')==5.2
    assert 'físico' in page.locator('#caption').inner_text()
    before=page.evaluate('cineforge.engine.camera.position.toArray()');page.locator('#free-camera').click();box=page.locator('#viewport').bounding_box()
    page.mouse.move(box['x']+box['width']*.5,box['y']+box['height']*.5);page.mouse.down();page.mouse.move(box['x']+box['width']*.6,box['y']+box['height']*.5,steps=12);page.mouse.up();page.wait_for_timeout(200)
    assert page.evaluate('cineforge.engine.mode')=='free';after=page.evaluate('cineforge.engine.camera.position.toArray()');assert math.dist(before,after)>.05
    page.locator('#director-camera').click();seek(1.8)

    # Asset generator + orbitable 3D preview + adding resources.
    elena=create_asset('character','Elena','Camiseta azul, gafas, armadura, capa y corona dorada.','volume')
    page.locator(f'[data-preview="{elena}"]').click();assert page.locator('#preview-banner').is_visible();assert page.evaluate('cineforge.engine.previewing.name')=='Elena'
    page.screenshot(path=str(OUT/'volume-preview.png'),full_page=True);page.locator('#close-preview').click();assert not page.evaluate('!!cineforge.engine.previewing')
    chest=create_asset('object','Cofre','Cofre de madera con bandas de metal.');page.locator(f'[data-preview="{chest}"]').click();page.locator('#close-preview').click();add_asset(chest)
    for name,prompt in [('Espada','Espada de metal con empuñadura de madera.'),('Mesa','Mesa de madera.'),('Caja','Caja de madera.')]:
        asset_id=create_asset('object',name,prompt);page.locator(f'[data-preview="{asset_id}"]').click();assert page.evaluate('cineforge.engine.previewing.name')==name;page.locator('#close-preview').click()
    page.locator('[data-tab=scenes]').click()
    # Duplicating does not alias the original scene or its transforms.
    page.locator('#duplicate-scene').click();duplicate=page.evaluate('cineforge.scene.id');assert duplicate!=default_scene
    first_instance=page.evaluate('cineforge.scene.instances[0].id');page.locator(f'[data-instance="{first_instance}"]').click();page.locator('[data-axis=x]').fill('-1.4');page.locator('[data-axis=x]').dispatch_event('change')
    assert page.evaluate('cineforge.scene.instances[0].x')==-1.4
    assert page.evaluate('(id)=>cineforge.project.scenes.find(s=>s.id===id).instances[0].x',default_scene)==-.85
    for environment in ['meadow','night','desert','studio']:
        page.locator('#environment').select_option(environment);assert page.evaluate('cineforge.scene.environment')==environment
        page.locator('#viewport').screenshot(path=str(OUT/f'environment-{environment}.png'))

    # A new scene can be directed independently; dig contacts match the rendered prop.
    page.locator('#add-scene').click();dig_scene=page.evaluate('cineforge.scene.id');add_asset('lucas');add_asset('shovel')
    page.locator('[data-example=dig]').click();page.locator('#compile').click();assert page.evaluate('cineforge.scene.compiledScript.actingTimeline.some(a=>a.action==="dig")'),status();page.locator('#stop').click()
    r=seek(1.8);assert abs(r['poses']['Lucas']['body'])>.05
    assert max(abs(r['contacts']['Lucas']['handR'][i]-r['contacts']['Lucas']['prop'][i]) for i in [0,1])<1e-6
    page.locator('#viewport').screenshot(path=str(OUT/'dig-action.png'))
    old_ir=page.evaluate('JSON.stringify(cineforge.scene.compiledScript)');bad=json.loads(old_ir);bad['actingTimeline'][0]['actor']='Fantasma'
    page.locator('#ir-editor').fill(json.dumps(bad));page.locator('#apply-ir').click();assert 'Fantasma' in status();assert page.evaluate('JSON.stringify(cineforge.scene.compiledScript)')==old_ir
    page.locator('#duration').fill('1');page.locator('#duration').dispatch_event('change');assert page.evaluate('cineforge.scene.duration')==8

    # Every action renders and moving props remain registered at a rotated instance.
    add_asset('pedro');add_asset('phone');add_asset(elena)
    ir=page.evaluate('structuredClone(cineforge.scene.compiledScript)');ir['totalDuration']=15;ir['cameraDirector'].update(duration=15,movement='pan_follow',focusTarget='Lucas');ir['actingTimeline']=[
        {'actor':'Pedro','action':'hold_object','prop':'Móvil','start':0,'duration':1},
        {'actor':'Pedro','action':'swipe_device','prop':'Móvil','start':1,'duration':2,'count':2},
        {'actor':'Pedro','action':'look_at','target':'Lucas','start':3,'duration':1},
        {'actor':'Pedro','action':'raise_eyebrow','start':4,'duration':1,'intensity':1},
        {'actor':'Lucas','action':'point_at','target':'Pedro','start':0,'duration':2},
        {'actor':'Lucas','action':'explain','start':2,'duration':2,'dialogue':'O digital também é físico.'},
        {'actor':'Lucas','action':'shrug','start':4,'duration':2},
        {'actor':'Lucas','action':'walk','to':[1.5,0,.1],'start':6,'duration':2},
        {'actor':'Lucas','action':'dig','prop':'Pala','start':8,'duration':4,'count':2},
        {'actor':'Elena','action':'explain','start':0,'duration':4,'intensity':.8}]
    apply(ir)
    for t in [.7,1.7,2.7,3.5,4.5,5,7,9.2,10.2,12.1,14.9]:
        r=seek(t);assert all(math.isfinite(x) for x in r['camera'])
        for v in r['contacts'].values():
            if 'prop' in v:assert max(abs(v['handR'][i]-v['prop'][i]) for i in [0,1])<1e-6
    seek(3);page.screenshot(path=str(OUT/'ensemble.png'),full_page=True)
    page.locator('#aspect').select_option('portrait');page.wait_for_timeout(150);seek(3)
    snapshot=export('#snapshot','portrait.png');assert struct.unpack('>II',snapshot.read_bytes()[16:24])==(720,1280)
    page.screenshot(path=str(OUT/'portrait-studio.png'),full_page=True)
    page.locator('#aspect').select_option('wide')
    page.locator('[data-tab=scenes]').click();phone_instance=page.evaluate('cineforge.scene.instances.find(i=>i.assetId==="phone").id');page.locator(f'[data-instance="{phone_instance}"]').click();page.locator('#remove-instance').click()
    assert not page.evaluate('cineforge.scene.compiledScript.actingTimeline.some(e=>e.prop==="Móvil")')
    assert not page.evaluate('cineforge.validateProject(cineforge.project).length')
    add_asset('phone');seek(2);assert page.evaluate('cineforge.engine.props.get("Móvil").root.position.toArray()')==[0,0,0]

    # Project/skill exports and reimport use real files.
    exported=export('#export-project','project.json');data=json.loads(exported.read_text(encoding='utf-8'));assert not page.evaluate('(p)=>cineforge.validateProject(p)',data)
    package=export('#export-skill','cineforge-director.zip')
    with zipfile.ZipFile(package) as z:
        assert z.testzip() is None
        assert '.codex/skills/cineforge-director/SKILL.md' in z.namelist();assert 'current-scene.json' in z.namelist()
        assert json.loads(z.read('current-scene.json'))['sceneId']==dig_scene
    page.locator('.file-menu summary').click();page.locator('#import-project').click();page.locator('#file-input').set_input_files(exported);page.wait_for_timeout(400);assert 'importado' in status();assert page.evaluate('cineforge.project.id')!=default_id
    imported_id=page.evaluate('cineforge.project.id');count=page.evaluate('cineforge.projects.length');page.reload();ready();assert page.evaluate('cineforge.projects.length')==count
    page.locator('#project-select').select_option(imported_id)
    # Import IR through the file picker rather than internal state mutation.
    ir=page.evaluate('structuredClone(cineforge.scene.compiledScript)');ir['totalDuration']=2;ir['cameraDirector'].update(duration=2,startTime=0,movement='static_breath',focusTarget='scene');ir['actingTimeline']=[]
    ir_path=OUT/'record-script.json';ir_path.write_text(json.dumps(ir),encoding='utf-8')
    page.locator('#import-ir').click();page.locator('#file-input').set_input_files(ir_path);page.wait_for_timeout(300);assert 'validado' in status(),status()
    video=export('#record','scene.webm');assert video.stat().st_size>20000;assert video.read_bytes()[:4]==b'\x1aE\xdf\xa3'
    assert page.locator('#play').is_enabled()
    page.locator('#record').click();page.wait_for_timeout(400);page.locator('#record').click();page.wait_for_function('!document.querySelector("#play").disabled');assert 'cancelada' in status()
    # Create/rename/switch project without affecting previous projects.
    page.get_by_role('button',name='Crear proyecto',exact=True).click();page.locator('#dialog-name').fill('Prueba de persistencia');page.locator('#name-dialog .gold-button').click();page.wait_for_function("cineforge.project.name==='Prueba de persistencia'")
    page.get_by_role('button',name='Renombrar proyecto',exact=True).click();page.locator('#dialog-name').fill('Estudio de prueba');page.locator('#name-dialog .gold-button').click();page.wait_for_function("cineforge.project.name==='Estudio de prueba'")
    page.locator('#project-select').select_option(default_id);page.locator('[data-tab=scenes]').click();page.locator(f'[data-scene="{default_scene}"]').click();seek(1.8)
    for width,height in [(1280,800),(390,844)]:
        page.set_viewport_size({'width':width,'height':height});page.wait_for_timeout(200);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),f'Horizontal overflow {width}'
        bounds=page.locator('#stage').bounding_box();assert abs(bounds['width']/bounds['height']-16/9)<.01,'Monitor does not preserve selected aspect'
        page.screenshot(path=str(OUT/f'layout-{width}.png'),full_page=True)
    assert not errors,errors;assert not console_errors,console_errors;assert not remote,remote
    report={'passed':True,'browser':'Microsoft Edge / Playwright','javascriptErrors':errors,'consoleErrors':console_errors,'remoteRequests':remote,'deterministicPNG':True,'handPropContact':True,'actionsRendered':9,'environmentsRendered':4,'volumeAndIllustratedActors':True,'orbitControls':True,'projectCRUDAndPersistence':True,'sceneDuplicateAndTransforms':True,'rejectInvalidIRWithoutMutation':True,'projectImportExport':True,'skillZIPIntegrity':True,'portraitPNG':[720,1280],'videoWebMBytes':video.stat().st_size,'recordCancelRestoresControls':True,'responsiveWidths':[1536,1280,390]}
    (OUT/'regression-report.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8');print(json.dumps(report));context.close();browser.close()
