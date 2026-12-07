import test from 'node:test';
import assert from 'node:assert/strict';
import {validateComic,COMIC_EXAMPLE} from '../src/comic-contract.js';
import {validateProject,validateScript,ACTIONS} from '../src/contract.js';
import {ActingLibrary} from '../src/acting.js';
import {readFile} from 'node:fs/promises';

test('el acabado cómic es opcional y el ejemplo es válido',()=>{
 assert.deepEqual(validateComic(undefined),[]);
 assert.deepEqual(validateComic(structuredClone(COMIC_EXAMPLE)),[]);
});
test('el acabado cómic rechaza campos, colores y rangos inválidos',()=>{
 assert.ok(validateComic({script:'x'}).length);
 assert.ok(validateComic({backdrop:{top:'red'}}).length);
 assert.ok(validateComic({backdrop:{bills:500}}).length);
 assert.ok(validateComic({toon:{outline:.5}}).length);
 assert.ok(validateComic({texts:[{text:'',x:.5,y:.5,size:.1,fill:'#ffffff'}]}).length);
 assert.ok(validateComic({texts:[{text:'A',x:2,y:.5,size:.1,fill:'#ffffff'}]}).length);
 assert.ok(validateComic({texts:[{text:'A',x:.5,y:.5,size:.1,fill:'#ffffff',font:'Comic Sans'}]}).length);
 assert.ok(validateComic({texts:Array.from({length:13},()=>({text:'A',x:.5,y:.5,size:.1,fill:'#ffffff'}))}).length);
});
test('la portada cómic de ejemplo es un proyecto válido',async()=>{
 const project=JSON.parse(await readFile(new URL('../src/examples/comic-cover.json',import.meta.url),'utf8'));
 assert.deepEqual(validateProject(project),[]);
 project.scenes[0].comic.texts[0].fill='amarillo';
 assert.ok(validateProject(project).some(e=>e.includes('fill')));
});
test('react produce sorpresa y se valida como acción',()=>{
 assert.ok(ACTIONS.includes('react'));
 const scene={id:'s',title:'S',environment:'studio',duration:2,instances:[{id:'a1',type:'character',assetId:'a',x:0,y:0,z:0,rotY:0}],prompt:''};
 const project={version:1,id:'p',name:'P',characters:[{id:'a',kind:'character',name:'Ana',prompt:'Ana',style:'illustrated',template:'Lucas'}],objects:[],scenes:[scene]};
 const ir={engine:'CineForge-ThreeJS-v1',sceneId:'s',sceneTitle:'S',environment:'studio',totalDuration:2,cameraDirector:{shotType:'medium',movement:'static_breath',startTime:0,duration:2,easing:'easeInOutCubic',focusTarget:'scene'},actingTimeline:[{start:0,duration:2,actor:'Ana',action:'react',intensity:1}]};
 assert.deepEqual(validateScript(ir,project,scene),[]);
 const pose=new ActingLibrary().evaluate(ir,[{...scene.instances[0],asset:project.characters[0]}],1).get('Ana');
 assert.ok(pose.surprise>.9&&pose.brow>.8);
});

test('los proyectos de ejemplo son válidos y se abren como copias independientes',async()=>{
 const {EXAMPLES,exampleCopy}=await import('../src/examples.js');const {validateProject}=await import('../src/contract.js');
 assert.ok(EXAMPLES.length>=3);
 for(const e of EXAMPLES){const copy=exampleCopy(e.key);assert.deepEqual(validateProject(copy),[],e.key);copy.name='x';assert.notEqual(exampleCopy(e.key).name,'x');}
});
