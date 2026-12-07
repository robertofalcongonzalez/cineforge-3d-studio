import {editAction} from './timeline.js';
import {setupAuthUI} from './auth-ui.js';
import {AIClient} from './ai-client.js';
import {CloudAIClient,detectCloud} from './cloud-ai-client.js';
import {setupAds} from './studio-ads.js';
import {aiContext,applyScenePlan} from './ai-contract.js';
import {deleteAsset,validateBlueprint} from './visual-program.js';
import {VisualEngine} from './engine.js';
import {PromptCompiler} from './compiler.js';
import {starterProject,newScene,id,parseAppearance,propKind} from './model.js';
import {EXAMPLES,exampleCopy} from './examples.js';
import {validateProject,validateScript,emptyScript,castFor} from './contract.js';
import {download,saveJSON,zipFiles,compositeFrame,recordScene} from './exports.js';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// The hosted build (AWS) keeps keys on the server; local dev keeps browser-only BYOK.
const CLOUD=typeof __CINEFORGE_CLOUD__!=='undefined'&&__CINEFORGE_CLOUD__;
if(CLOUD){try{localStorage.removeItem('cineforge.byok.v1');}catch{}}
const ai=CLOUD?new CloudAIClient(await detectCloud()):new AIClient();
if(CLOUD)setupAds();let aiOperation=null,undoDeletion=null,editingAssetId=null;
const STORAGE='cineforge.projects.v1';let projects=[],loadWarning='';
try{const raw=localStorage.getItem(STORAGE);if(raw){const parsed=JSON.parse(raw);if(!Array.isArray(parsed)||!parsed.length||parsed.some(p=>validateProject(p).length))throw new Error('Datos guardados inválidos');projects=parsed;}}catch(e){loadWarning='No se pudieron abrir los datos locales. Puedes importar una copia JSON; no se han sobrescrito.';}
if(!projects.length)projects=[starterProject()];let activeId=projects[0].id,sceneId=projects[0].scenes[0].id,selectedInstance=null,recording=false,cancelRecording=false,currentTab='characters';
const project=()=>projects.find(p=>p.id===activeId),scene=()=>project().scenes.find(s=>s.id===sceneId),compiler=new PromptCompiler();
function message(text,type=''){$('#ai-error-help').hidden=true; $('#message').textContent=text;$('#message').className=type;if($('#ai-feedback'))$('#ai-feedback').textContent=text;}
function persist(){if(undoDeletion){undoDeletion=null;$('#undo-delete').hidden=true;}try{localStorage.setItem(STORAGE,JSON.stringify(projects));$('#save-state').textContent='● Guardado local';return true;}catch{$('#save-state').textContent='● Sin guardar';message('El almacenamiento local está lleno o bloqueado. Exporta el proyecto para conservarlo.','error');return false;}}
const timeText=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${(t%60).toFixed(1).padStart(4,'0')}`;
const engine=new VisualEngine($('#viewport'),r=>{
 $('#time').textContent=timeText(r.time);$('#timeline').value=r.time;$('#play').textContent=engine.playing?'Ⅱ':'▶';$('#play').setAttribute('aria-label',engine.playing?'Pausar':'Reproducir');$('#caption').textContent=r.spoken.map(s=>s.text).join('\n');
});
function fitStage(){const r=$('#monitor').getBoundingClientRect(),ratio=$('#aspect').value==='portrait'?9/16:16/9,w=Math.min(r.width,r.height*ratio),h=w/ratio;$('#stage').style.width=w+'px';$('#stage').style.height=h+'px';engine.resize(w,h);}
const resize=new ResizeObserver(fitStage);resize.observe($('#monitor'));
function fillIR(){ $('#ir-editor').value=JSON.stringify(scene().compiledScript,null,2);$('#ir-status').textContent='● IR VÁLIDO';}
function renderProjects(){ $('#project-select').innerHTML=projects.map(p=>`<option value="${escape(p.id)}">${escape(p.name)}</option>`).join('');$('#project-select').value=activeId;}
function renderAssets(){
 const p=project();$('#asset-count').textContent=String(p.characters.length+p.objects.length).padStart(2,'0');
 for(const [type,list,selector] of [['character',p.characters,'#character-list'],['object',p.objects,'#object-list']]){
  $(selector).innerHTML=list.map(a=>{const appearance=type==='character'?parseAppearance(a):null;return `<article class="asset-card"><div class="avatar" style="${appearance?`border-bottom:5px solid ${appearance.color}`:''}">${type==='character'?escape(a.name.slice(0,1)):({phone:'▯',shovel:'⚒',sword:'†',table:'⊓',chest:'▣',box:'◇'}[propKind(a.prompt+' '+a.name)])}</div><div><h3>${escape(a.name)}</h3><p>${escape(a.prompt)}</p></div><div class="asset-actions"><button class="quiet-button" data-preview="${escape(a.id)}">Vista previa</button><button class="outline-button" data-add="${escape(a.id)}">+ Escena</button><button class="quiet-button" data-edit-asset="${escape(a.id)}">Editar con IA</button><button class="quiet-button" data-program="${escape(a.id)}" ${a.blueprint?'':'hidden'}>JSON IA</button><button class="danger-button" data-delete-asset="${escape(a.id)}" aria-label="Borrar ${escape(a.name)}">Borrar</button></div></article>`;}).join('');
 }
 all('[data-preview]').forEach(b=>b.onclick=()=>{const asset=[...p.characters,...p.objects].find(a=>a.id===b.dataset.preview);engine.preview(asset);$('#preview-banner').hidden=false;$('#preview-name').textContent=asset.name+' · vista 3D';$('#caption').textContent='';$('#frame-mode').textContent='ASSET PREVIEW';});
 all('[data-add]').forEach(b=>b.onclick=()=>addInstance(b.dataset.add));
 all('[data-delete-asset]').forEach(b=>b.onclick=()=>removeAsset(b.dataset.deleteAsset));
 all('[data-edit-asset]').forEach(b=>b.onclick=()=>editAsset(b.dataset.editAsset));
 all('[data-program]').forEach(b=>b.onclick=()=>{const asset=[...p.characters,...p.objects].find(a=>a.id===b.dataset.program);$('#visual-program-code').textContent=JSON.stringify(asset.blueprint,null,2);$('#program-dialog').showModal();});
 $('#add-instance-select').innerHTML=[...p.characters,...p.objects].map(a=>`<option value="${escape(a.id)}">${escape(a.name)} · ${a.kind==='character'?'personaje':'objeto'}</option>`).join('');
}
function renderScenes(){
 const s=scene();$('#scene-list').innerHTML=project().scenes.map((sc,i)=>`<button class="scene-item ${sc.id===sceneId?'active':''}" data-scene="${escape(sc.id)}"><span>${String(i+1).padStart(2,'0')} · ${escape(sc.title)}</span><small>${sc.duration}s</small></button>`).join('');all('[data-scene]').forEach(b=>b.onclick=()=>{sceneId=b.dataset.scene;selectedInstance=null;loadScene();});
 $('#scene-title').value=s.title;$('#environment').value=s.environment;$('#duration').value=s.duration;$('#active-scene-label').textContent=s.title;$('#duration-label').textContent='/ '+timeText(s.duration);$('#timeline').max=s.duration;$('#direction').value=s.prompt;
 renderInstances();
 const palette=new Map(project().characters.map((a,i)=>[a.name,i%2])),lanes=[];
 $('#action-track').innerHTML=s.compiledScript.actingTimeline.map((a,index)=>{let lane=lanes.findIndex(end=>end<=a.start);if(lane<0)lane=lanes.length;lanes[lane]=a.start+a.duration;return `<button type="button" data-action="${index}" class="action-chip ${palette.get(a.actor)?'alt':''}" style="left:${100*a.start/s.duration}%;width:${100*a.duration/s.duration}%;top:${6+lane*28}px" aria-label="${escape('Editar bloque '+(index+1)+' · '+a.actor+' · '+a.action)}" title="${escape(a.actor+' · '+a.action+' · '+a.start+'s · editar')}">${escape(a.actor+' · '+a.action.replaceAll('_',' '))}</button>`;}).join('');
 $('#action-track').style.height=(12+Math.max(1,lanes.length)*28)+'px';
 all('[data-action]').forEach(b=>b.onclick=()=>openAction(Number(b.dataset.action)));
}
function renderInstances(){
 const cast=castFor(project(),scene());$('#instance-list').innerHTML=cast.length?cast.map(i=>`<button class="instance-item ${i.id===selectedInstance?'active':''}" data-instance="${escape(i.id)}">${escape(i.asset.name)}<span>${i.type==='character'?'ACTOR':'PROP'}</span></button>`).join(''):'<p class="hint">Añade recursos desde la biblioteca.</p>';
 all('[data-instance]').forEach(b=>b.onclick=()=>{selectedInstance=b.dataset.instance;renderInstances();});const i=scene().instances.find(i=>i.id===selectedInstance);$('#instance-editor').hidden=!i;if(!i)return;
 $('#transform-fields').innerHTML=['x','y','z','rotY'].map(k=>`<label>${k==='rotY'?'RotY · °':k.toUpperCase()}<input type="number" data-axis="${k}" value="${i[k]}" min="${k==='rotY'?-360:-20}" max="${k==='rotY'?360:20}" step="${k==='rotY'?5:.1}"></label>`).join('');
 all('[data-axis]').forEach(input=>input.onchange=()=>{const value=Number(input.value),key=input.dataset.axis,max=key==='rotY'?360:20;if(!Number.isFinite(value)||Math.abs(value)>max){message('Coordenada fuera de rango.','error');input.value=i[key];return;}i[key]=value;persist();reloadEngine();});
}
function closePreview(){engine.endPreview();$('#preview-banner').hidden=true;$('#frame-mode').textContent=engine.mode==='director'?'DIRECTOR CAMERA':'FREE CAMERA';}
function reloadEngine(){closePreview();engine.load(project(),scene());}
function loadScene(){reloadEngine();renderProjects();renderAssets();renderScenes();fillIR();}
function addInstance(assetId){
 const p=project(),s=scene(),asset=[...p.characters,...p.objects].find(a=>a.id===assetId);if(!asset)return;if(s.instances.some(i=>i.assetId===assetId)){message(`${asset.name} ya está en esta escena.`,'warning');return;}if(s.instances.length>=64){message('Máximo de 64 instancias por escena.','error');return;}
 const count=s.instances.filter(i=>i.type===asset.kind).length;s.instances.push({id:id('instance'),type:asset.kind,assetId,x:asset.kind==='character'?(count%2?1:-1)*(.8+Math.floor(count/2)*1.2):0,y:0,z:0,rotY:0});persist();reloadEngine();renderScenes();message(`${asset.name} añadido a «${s.title}».`);
}
function tab(name){currentTab=name;all('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===name);b.setAttribute('aria-selected',String(b.dataset.tab===name));});for(const key of ['characters','objects','scenes'])$(`#${key}-panel`).hidden=key!==name;}
all('[data-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.tab));
for(const type of ['character','object'])$(`#${type}-form`).onsubmit=async e=>{
 e.preventDefault();const form=e.currentTarget,data=new FormData(form),name=String(data.get('name')).trim(),prompt=String(data.get('prompt')).trim(),style=type==='character'?data.get('style'):'volume';if(!name||!prompt)return;if([...project().characters,...project().objects].some(a=>a.name.toLowerCase()===name.toLowerCase())){message('Ese nombre ya existe en la biblioteca. Usa un nombre único.','error');return;}
 const list=type==='character'?project().characters:project().objects;if(list.length>=64){message('Máximo de 64 recursos por categoría.','error');return;}
 const finish=(blueprint,notes='')=>{const asset={id:id(type),kind:type,name,prompt,...(type==='character'?{style}:{}),...(blueprint?{blueprint}:{})};list.push(asset);persist();renderAssets();form.reset();if(blueprint)previewCreated(asset);message(`${name} creado.${notes?' '+notes:' Puedes verlo y añadirlo a una escena.'}`);};
 if($('#generation-mode').value==='ai')await generateAI({kind:type,name,prompt,style},result=>finish(result.blueprint,result.notes));else finish();
};
$('#add-instance').onclick=()=>addInstance($('#add-instance-select').value);
$('#remove-instance').onclick=()=>{
 const s=scene(),i=s.instances.find(i=>i.id===selectedInstance);if(!i)return;const asset=castFor(project(),s).find(c=>c.id===i.id).asset;s.instances=s.instances.filter(c=>c.id!==i.id);s.compiledScript.actingTimeline=s.compiledScript.actingTimeline.filter(e=>e.actor!==asset.name&&e.prop!==asset.name&&e.target!==asset.name);if(s.compiledScript.cameraDirector.focusTarget===asset.name)s.compiledScript.cameraDirector.focusTarget='scene';selectedInstance=null;persist();loadScene();message('Instancia retirada; se quitaron sus acciones y referencias del guion.');
};
$('#add-scene').onclick=()=>{if(project().scenes.length>=64){message('Máximo de 64 escenas.','error');return;}let n=1;while(project().scenes.some(s=>s.id===`scene_${n}`))n++;const s=newScene(n);project().scenes.push(s);sceneId=s.id;selectedInstance=null;persist();loadScene();};
$('#duplicate-scene').onclick=()=>{if(project().scenes.length>=64)return;const clone=structuredClone(scene());clone.id=id('scene');clone.title+=' · copia';clone.compiledScript.sceneId=clone.id;clone.compiledScript.sceneTitle=clone.title;clone.instances.forEach(i=>i.id=id('instance'));project().scenes.push(clone);sceneId=clone.id;persist();loadScene();message('Escena duplicada con su reparto y dirección.');};
$('#scene-title').onchange=()=>{const title=$('#scene-title').value.trim();if(!title)return;scene().title=title;scene().compiledScript.sceneTitle=title;persist();renderScenes();fillIR();};
$('#environment').onchange=()=>{delete scene().setDesign;scene().environment=$('#environment').value;scene().compiledScript.environment=scene().environment;persist();reloadEngine();fillIR();};
$('#duration').onchange=()=>{const s=scene(),n=Number($('#duration').value);const end=Math.max(...s.compiledScript.actingTimeline.map(a=>a.start+a.duration),0);if(!Number.isFinite(n)||n<1||n>300||n<end){message(`La duración debe ser de 1–300 s y cubrir las acciones (${end.toFixed(1)} s).`,'error');$('#duration').value=s.duration;return;}s.duration=n;s.compiledScript.totalDuration=n;const c=s.compiledScript.cameraDirector;c.startTime=Math.min(c.startTime,n-.1);c.duration=Math.min(c.duration,n-c.startTime);persist();reloadEngine();renderScenes();fillIR();};
$('#direction').oninput=()=>{scene().prompt=$('#direction').value;persist();};
$('#compile').onclick=async()=>{const s=scene();s.prompt=$('#direction').value;persist();if($('#generation-mode').value==='ai'){
 await generateAI({kind:'scene',prompt:s.prompt,context:aiContext(project(),s)},result=>{const updated=applyScenePlan(project(),sceneId,result,id);projects[projects.findIndex(p=>p.id===activeId)]=updated;persist();loadScene();engine.playing=true;message('Escena creada por '+ai.status.providerName+'. '+result.notes);});return;
 }const result=compiler.compile(s.prompt,project(),s);if(result.errors.length){message([...result.errors,...result.warnings].join('\n'),'error');return;}s.compiledScript=result.ir;persist();reloadEngine();renderScenes();fillIR();engine.playing=true;message(result.warnings.length?result.warnings.join('\n'):'Guion local interpretado y aplicado. Reproduciendo la escena.',result.warnings.length?'warning':'');};
$('#apply-ir').onclick=()=>{try{const ir=JSON.parse($('#ir-editor').value),errors=validateScript(ir,project(),scene());if(errors.length)throw new Error(errors.join('\n'));scene().compiledScript=ir;scene().title=ir.sceneTitle;scene().duration=ir.totalDuration;scene().environment=ir.environment;persist();reloadEngine();renderScenes();fillIR();message('IR validado y aplicado al motor.');}catch(e){$('#ir-status').textContent='● REVISAR JSON';message(e.message,'error');}};
$('#ir-editor').oninput=()=>{$('#ir-status').textContent='● SIN APLICAR';};
$('#copy-ir').onclick=async()=>{try{await navigator.clipboard.writeText($('#ir-editor').value);message('JSON copiado.');}catch{ $('#ir-editor').focus();$('#ir-editor').select();message('Seleccionado: pulsa Ctrl+C para copiar.','warning');}};
const examples={phone:'Pedro sostiene el Móvil. Pedro desliza dos veces. Pedro mira a Lucas. Pedro levanta una ceja. Lucas explica: "O mundo digital também é físico." La cámara se aproxima durante 5 segundos.',dig:'Lucas sostiene la Pala. Lucas excava dos veces durante 4 segundos. La cámara se aproxima a Lucas durante 5 segundos.',walk:'Lucas camina durante 2 segundos. Lucas explica: "Vamos descobrir o que existe por trás da tela." La cámara sigue a Lucas durante 5 segundos.'};
all('[data-example]').forEach(b=>b.onclick=()=>{const key=b.dataset.example;$('#direction').value=examples[key];scene().prompt=examples[key];persist();message(key==='dig'?'Añade a Lucas y la Pala a esta escena antes de interpretar.':'Ejemplo cargado. Ajusta el reparto y pulsa Interpretar.','warning');});
$('#play').onclick=()=>{closePreview();if(engine.time>=engine.duration)engine.seek(0);engine.playing=!engine.playing;};$('#stop').onclick=()=>{closePreview();engine.seek(0);};$('#timeline').oninput=()=>{closePreview();engine.seek(Number($('#timeline').value));};
for(const mode of ['director','free'])$(`#${mode}-camera`).onclick=()=>{closePreview();engine.setMode(mode);$('#director-camera').classList.toggle('selected',mode==='director');$('#free-camera').classList.toggle('selected',mode==='free');$('#frame-mode').textContent=mode==='director'?'DIRECTOR CAMERA':'FREE CAMERA';};
$('#close-preview').onclick=closePreview;$('#aspect').onchange=()=>{$('#stage').classList.toggle('portrait',$('#aspect').value==='portrait');fitStage();};
$('#snapshot').onclick=()=>{const canvas=compositeFrame(engine);canvas.toBlob(b=>download(b,`cineforge-${scene().id}-${engine.time.toFixed(2)}.png`));message('Fotograma PNG exportado.');};
$('#record').onclick=async()=>{
 if(recording){cancelRecording=true;$('#record').textContent='Cancelando…';return;}
 closePreview();recording=true;cancelRecording=false;const disabled=all('button,input,select,textarea').filter(e=>e.id!=='record');disabled.forEach(e=>e.disabled=true);$('#stage').style.pointerEvents='none';$('#record').textContent='Cancelar captura';
 try{const blob=await recordScene(engine,t=>message(`Exportando WebM sin audio: ${t.toFixed(1)} / ${engine.duration.toFixed(1)} s. Mantén esta pestaña activa.`),()=>cancelRecording);if(blob){download(blob,`cineforge-${scene().id}.webm`);message('Vídeo WebM exportado con subtítulos, sin audio.');}else message('Captura cancelada.');}catch(e){message(e.message,'error');}
 finally{recording=false;disabled.forEach(e=>e.disabled=false);$('#record').textContent='Exportar vídeo';$('#stage').style.pointerEvents='';}
};
function nameDialog(title,initial,submit){const dialog=$('#name-dialog');$('#dialog-title').textContent=title;$('#dialog-name').value=initial;dialog.onclose=()=>{if(dialog.returnValue==='ok'){const value=$('#dialog-name').value.trim();if(value)submit(value);}};dialog.showModal();$('#dialog-name').focus();}
$('#new-project').onclick=()=>nameDialog('Nuevo proyecto','Mi cortometraje',name=>{const p={version:1,id:id('project'),name,characters:[],objects:[],scenes:[newScene()]};projects.push(p);activeId=p.id;sceneId=p.scenes[0].id;selectedInstance=null;persist();loadScene();message('Proyecto creado. Empieza por añadir personajes.');});
$('#rename-project').onclick=()=>nameDialog('Renombrar proyecto',project().name,name=>{project().name=name;persist();renderProjects();});
{const menu=document.querySelector('#example-projects');if(menu){menu.innerHTML=EXAMPLES.map(e=>`<button class="quiet-button" data-example="${escape(e.key)}">${escape(e.label)}</button>`).join('');
 menu.onclick=ev=>{const key=ev.target.closest('[data-example]')?.dataset.example;if(!key)return;const data=exampleCopy(key);const errors=validateProject(data);if(errors.length){message('No se abrió el ejemplo: '+errors[0],'error');return;}
  data.id=id('project');projects.push(data);activeId=data.id;sceneId=data.scenes[0].id;selectedInstance=null;persist();loadScene();message('Ejemplo abierto como copia independiente.');};}}
$('#project-select').onchange=()=>{activeId=$('#project-select').value;sceneId=project().scenes[0].id;selectedInstance=null;loadScene();};
$('#export-project').onclick=()=>saveJSON(project(),'cineforge-project.json');
function readJSON(mode){const input=$('#file-input');input.value='';input.onchange=async()=>{try{const file=input.files[0];if(!file)return;if(file.size>10000000)throw new Error('El JSON supera el límite de 10 MB.');const data=JSON.parse(await file.text());if(mode==='project'){const errors=validateProject(data);if(errors.length)throw new Error(errors.join('\n'));data.id=id('project');projects.push(data);activeId=data.id;sceneId=data.scenes[0].id;selectedInstance=null;persist();loadScene();message('Proyecto importado como copia independiente.');}else{$('#ir-editor').value=JSON.stringify(data,null,2);$('#apply-ir').click();}}catch(e){message('No se importó: '+e.message,'error');}};input.click();}
$('#import-project').onclick=()=>readJSON('project');$('#import-ir').onclick=()=>readJSON('ir');
$('#export-skill').onclick=async()=>{try{const base='.codex/skills/cineforge-director/',files={};for(const path of ['SKILL.md','references/script-ir.schema.json','references/example.json','references/visual-program.schema.json','references/scene-plan.schema.json']){const r=await fetch(base+path);if(!r.ok)throw new Error('No se pudo leer '+path);files[base+path]=await r.text();}files['cineforge-project.json']=JSON.stringify(project(),null,2);files['current-scene.json']=JSON.stringify(scene().compiledScript,null,2);files['LEEME.txt']='Abre la carpeta del estudio en Codex. Usa la skill .codex/skills/cineforge-director/SKILL.md con cineforge-project.json como reparto/contexto. Genera únicamente ScriptIR para la escena elegida. En el estudio, usa Importar JSON y Validar y aplicar. No contiene API keys ni un servicio de IA.\n';download(zipFiles(files),'cineforge-director.zip');message('Paquete ZIP de la skill exportado con el contrato y el proyecto activo.');}catch(e){message(e.message,'error');}};
$('#generation-mode').value=ai.status.configured?'ai':'local';
setupAuthUI(ai,message,generateAI,updateGenerationMode);
loadScene();updateGenerationMode();if(loadWarning||ai.warning)message(loadWarning||ai.warning,'warning');
window.cineforge={engine,get project(){return project();},get scene(){return scene();},get projects(){return projects;},compiler,validateScript,validateProject,get aiStatus(){return {...ai.status};},seek:t=>engine.seek(t),ready:true};

function previewCreated(asset){engine.preview(asset);$('#preview-banner').hidden=false;$('#preview-name').textContent=asset.name+' · diseñado por IA';$('#frame-mode').textContent='AI ASSET PREVIEW';$('#caption').textContent='';}
function updateGenerationMode(){if(!ai.status.configured)$('#generation-mode').value='local';$('#active-ai-mode').textContent=$('#generation-mode').value==='local'?'Modo Demo · sin peticiones IA':'BYOK · '+ai.status.providerName+' · '+ai.status.model;const useAI=$('#generation-mode').value==='ai';$('#character-form button').textContent=useAI?'+ Crear personaje con IA':'+ Crear personaje local';$('#object-form button').textContent=useAI?'+ Crear objeto con IA':'+ Crear objeto local';$('#compile').textContent=useAI?'▶ Crear escena con IA':'▶ Interpretar y ejecutar';$('#object-mode-hint').textContent=useAI?'La IA genera geometría, colores y materiales a partir del texto.':'Modo local: móvil, pala, cofre, mesa, espada o caja.';$('#direction-mode-hint').textContent=useAI?'La IA diseña el escenario, coloca el reparto y programa acciones y cámara.':'Intérprete local de acciones conocidas. No llama a una IA.';}
$('#generation-mode').onchange=()=>{if($('#generation-mode').value==='ai'&&!ai.status.configured){$('#generation-mode').value='local';$('#ai-settings').click();}updateGenerationMode();};
async function generateAI(body,apply){
 if(aiOperation)return;if(!ai.status.configured){message('Configura tu API Key para generar con IA.','warning');$('#ai-dialog').showModal();return;}
 const controller=new AbortController(),projectId=activeId,currentSceneId=sceneId,before=JSON.stringify(project());aiOperation=controller;engine.playing=false;const controls=all('button,input,select,textarea').filter(e=>e.id!=='cancel-ai'),states=controls.map(e=>[e,e.disabled]);controls.forEach(e=>e.disabled=true);$('#cancel-ai').hidden=false;
 message(`${ai.status.providerName} está ${body.kind==='scene'?'diseñando el escenario y dirigiendo la escena':'creando el programa visual'}…`);
 try{const output=await ai.generate(body,controller.signal);if(activeId!==projectId||sceneId!==currentSceneId||JSON.stringify(project())!==before)throw new Error('El proyecto cambió durante la generación. La respuesta no se aplicó.');
  if(body.kind==='character'||body.kind==='object'){const errors=validateBlueprint(output.result?.blueprint,body.kind);if(errors.length)throw new Error(errors.join('\n'));}
  if(typeof output.result?.notes!=='string')throw new Error('La IA devolvió un resultado incompleto.');apply(output.result);
  const usage=output.usage||{},input=Number(usage.input_tokens)||0,out=Number(usage.output_tokens)||0;$('#ai-usage').textContent=`Última generación: ${input.toLocaleString()} entrada + ${out.toLocaleString()} salida = ${(input+out).toLocaleString()} tokens`;
 }catch(error){message(error.name==='AbortError'?'Generación cancelada. Se conservó el proyecto anterior.':error.name==='TimeoutError'?'El proveedor agotó el tiempo de espera. Se conservó el proyecto anterior.':error.message,'error');showAIHelp(error);}
 finally{aiOperation=null;states.forEach(([element,disabled])=>element.disabled=disabled);$('#cancel-ai').hidden=true;}
}
$('#cancel-ai').onclick=()=>aiOperation?.abort();
function removeAsset(assetId){const before=structuredClone(project()),asset=[...before.characters,...before.objects].find(a=>a.id===assetId);if(!asset)return;const updated=deleteAsset(before,assetId),index=projects.findIndex(p=>p.id===activeId);projects[index]=updated;selectedInstance=null;persist();undoDeletion={before,sceneId};$('#undo-delete').hidden=false;loadScene();message(`${asset.name} borrado de la biblioteca y de todas sus escenas. Puedes deshacerlo hasta el siguiente cambio.`);}
$('#undo-delete').onclick=()=>{if(!undoDeletion)return;const {before,sceneId:previousSceneId}=undoDeletion,index=projects.findIndex(p=>p.id===before.id);if(index<0)return;projects[index]=before;activeId=before.id;sceneId=before.scenes.some(s=>s.id===previousSceneId)?previousSceneId:before.scenes[0].id;selectedInstance=null;persist();loadScene();message('Eliminación deshecha. Se restauraron el recurso y sus referencias.');};
function editAsset(assetId){const asset=[...project().characters,...project().objects].find(a=>a.id===assetId);if(!asset)return;editingAssetId=assetId;$('#edit-asset-name').textContent=asset.name;$('#edit-asset-prompt').value=asset.prompt;$('#edit-asset-style').value=asset.style||'illustrated';$('#edit-style-label').hidden=asset.kind!=='character';$('#asset-edit-dialog').showModal();}
$('#close-asset-edit').onclick=()=>$('#asset-edit-dialog').close();
$('#asset-edit-form').onsubmit=async e=>{e.preventDefault();const asset=[...project().characters,...project().objects].find(a=>a.id===editingAssetId);if(!asset)return;const prompt=$('#edit-asset-prompt').value.trim(),style=asset.kind==='character'?$('#edit-asset-style').value:'volume';$('#asset-edit-dialog').close();await generateAI({kind:asset.kind,name:asset.name,prompt,style,context:{existingAsset:{name:asset.name,kind:asset.kind,prompt:asset.prompt,blueprint:asset.blueprint||null}}},result=>{asset.prompt=prompt;asset.blueprint=result.blueprint;if(asset.kind==='character')asset.style=style;persist();loadScene();previewCreated(asset);message(`${asset.name} regenerado con IA. `+result.notes);});};
$('#close-program').onclick=()=>$('#program-dialog').close();

if(new URLSearchParams(location.search).has('connect'))$('#ai-dialog').showModal();

function showAIHelp(error){if(typeof error.helpUrl==='string'&&(error.helpUrl.startsWith('https://platform.openai.com/settings/'))){const link=$('#ai-error-help');link.href=error.helpUrl;link.hidden=false;}}

let editingAction=null;
function openAction(index){const a=scene().compiledScript.actingTimeline[index];if(!a)return;engine.playing=false;editingAction={index,sceneId,projectId:activeId};$('#action-description').textContent=a.actor+' · '+a.action;$('#action-start').value=a.start;$('#action-duration').value=a.duration;$('#action-dialogue').value=a.dialogue||'';$('#action-error').textContent='';$('#action-dialog').showModal();}
$('#close-action').onclick=()=>$('#action-dialog').close();
$('#action-form').onsubmit=e=>{e.preventDefault();try{if(!editingAction||editingAction.sceneId!==sceneId||editingAction.projectId!==activeId)throw new Error('La escena cambió. Abre el bloque de nuevo.');const updated=editAction(project(),scene(),editingAction.index,{start:Number($('#action-start').value),duration:Number($('#action-duration').value),dialogue:$('#action-dialogue').value.trim()||null});scene().compiledScript=updated;persist();reloadEngine();renderScenes();fillIR();$('#action-dialog').close();message('Bloque actualizado y guion validado.');}catch(error){$('#action-error').textContent=error.message;}};
all('.file-menu button').forEach(button=>button.addEventListener('click',()=>{$('.file-menu').open=false;}));
