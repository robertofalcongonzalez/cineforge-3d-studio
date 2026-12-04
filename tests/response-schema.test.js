import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assetResponseSchema,sceneResponseSchema,connectionResponseSchema} from '../src/ai-contract.js';
import {assertResponseSchema} from '../src/response-schema.js';
import {callOpenAI} from '../src/ai-providers.js';

test('Todos los contratos de Responses están tipados, incluidos enums y uniones anidadas',()=>{
 for(const schema of [assetResponseSchema,sceneResponseSchema,connectionResponseSchema])assert.doesNotThrow(()=>assertResponseSchema(schema));
 assert.deepEqual(assetResponseSchema.properties.blueprint.properties.version,{type:'integer',enum:[1]});
 assert.equal(assetResponseSchema.properties.blueprint.properties.baseProp.anyOf[0].type,'string');
 assert.equal(sceneResponseSchema.properties.setDesign.properties.parts.items.properties.anchor.type,'string');
 assert.equal(sceneResponseSchema.properties.script.properties.engine.type,'string');
});
test('Reproduce y detecta el error real de version sin type y el siguiente enum sin type',()=>{
 const broken=structuredClone(assetResponseSchema);broken.properties.blueprint.properties.version={const:1};assert.throws(()=>assertResponseSchema(broken),/properties.blueprint.properties.version.*type/);
 const enumBroken=structuredClone(sceneResponseSchema);delete enumBroken.properties.script.properties.cameraDirector.properties.movement.type;assert.throws(()=>assertResponseSchema(enumBroken),/cameraDirector.properties.movement.*type/);
});
test('Rechaza objetos abiertos, campos no requeridos, arrays sin items y enums de tipo incorrecto',()=>{
 for(const edit of [s=>s.additionalProperties=true,s=>s.required.pop(),s=>s.properties.blueprint.properties.parts.items=null,s=>s.properties.blueprint.properties.version.enum=['1']]){const schema=structuredClone(assetResponseSchema);edit(schema);assert.throws(()=>assertResponseSchema(schema));}
});
test('Los esquemas exportados coinciden exactamente con los contratos utilizados',async()=>{
 for(const [file,schema] of [['visual-program.schema.json',assetResponseSchema.properties.blueprint],['scene-plan.schema.json',sceneResponseSchema]]){
  const data=JSON.parse(await readFile(new URL('../.codex/skills/cineforge-director/references/'+file,import.meta.url),'utf8'));assert.deepEqual(data,schema);
 }
});
test('Responses envía contratos tipados para prueba, recurso y escena; falla antes de fetch si están dañados',async()=>{
 const previous=globalThis.fetch,calls=[];
 try{
  globalThis.fetch=async(url,options)=>{const body=JSON.parse(options.body);calls.push(body);assertResponseSchema(body.text.format.schema);return new Response(JSON.stringify({status:'completed',output:[{type:'message',content:[{type:'output_text',text:'{"notes":"simulated"}'}]}]}));};
  const args={apiKey:'sk-'+'fake-test-only',model:'gpt-6.2-sol',maxOutputTokens:12000,prompt:'Test',name:'Test',style:'illustrated'};
  for(const kind of ['test','character','object','scene'])await callOpenAI({...args,kind,schema:kind==='test'?connectionResponseSchema:kind==='scene'?sceneResponseSchema:assetResponseSchema});assert.equal(calls.length,4);assert.deepEqual(calls[1].text.format.schema.properties.blueprint.properties.version,{type:'integer',enum:[1]});
  const version=assetResponseSchema.properties.blueprint.properties.version;try{assetResponseSchema.properties.blueprint.properties.version={const:1};await assert.rejects(()=>callOpenAI({...args,kind:'character',schema:assetResponseSchema}),/version.*type/);assert.equal(calls.length,4,'Un contrato defectuoso no debe generar una petición de API');}finally{assetResponseSchema.properties.blueprint.properties.version=version;}
 }finally{globalThis.fetch=previous;}
});
