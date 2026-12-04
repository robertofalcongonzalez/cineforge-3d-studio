import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {AIClient,AI_STORAGE} from '../src/ai-client.js';
import {assetResponseSchema} from '../src/ai-contract.js';
import {starterProject} from '../src/model.js';
import {aiContext,applyScenePlan} from '../src/ai-contract.js';
import {editAction} from '../src/timeline.js';
import {claudeSchema} from '../src/ai-providers.js';
import {createStudioServer} from '../server.mjs';
import {resultFor,envelope} from './byok-fixtures.mjs';
const key='fixture-credential-only',config=provider=>({provider,apiKey:key,model:'fixture-model',maxOutputTokens:12000});
function storage(){const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};}
test('Demo, guardar y recargar configuración no hacen red; estado y proyecto nunca incluyen clave',async()=>{
 const store=storage();let calls=0;const fetcher=()=>{calls++;throw Error('No network expected');},client=new AIClient({storage:store,fetcher});
 await assert.rejects(()=>client.generate({kind:'test',prompt:'test'}),/API Key/);
 await client.configure(config('openai'));await client.refresh();await client.configure({...config('openai'),apiKey:'',model:'another-model'});
 assert.equal(calls,0);assert.ok(store.getItem(AI_STORAGE).includes(key));assert.ok(!JSON.stringify(client).includes(key));assert.ok(!JSON.stringify(client.status).includes(key));assert.ok(!JSON.stringify(starterProject()).includes(key));
 const restored=new AIClient({storage:store,fetcher});assert.equal(restored.status.model,'another-model');await restored.disconnect();assert.equal(store.getItem(AI_STORAGE),null);assert.equal(new AIClient({storage:store}).status.configured,false);
});
test('No reutiliza una clave al cambiar proveedor; configuración inválida o almacenamiento bloqueado conserva demo',async()=>{
 const c=new AIClient({storage:storage()});await c.configure(config('openai'));await assert.rejects(()=>c.configure({...config('claude'),apiKey:''}));assert.equal(c.status.provider,'openai');
 const blocked=new AIClient({storage:{getItem:()=>'{broken',setItem:()=>{throw Error('blocked');}}});assert.equal(blocked.status.configured,false);await assert.rejects(()=>blocked.configure(config('gemini')));assert.equal(blocked.status.configured,false);
});
for(const provider of ['openai','gemini','claude'])for(const kind of ['test','character','scene'])test(`${provider}: ${kind} usa protocolo propio y contrato común`,async()=>{
 const p=starterProject(),context=aiContext(p,p.scenes[0]);let calls=0;
 const client=new AIClient({storage:storage(),fetcher:async(url,o)=>{
  calls++;const b=JSON.parse(o.body);assert.ok(!o.body.includes(key));assert.ok(!url.includes(key));assert.equal(o.credentials,'omit');assert.equal(o.redirect,'error');
  if(provider==='openai'){assert.equal(url,'https://api.openai.com/v1/responses');assert.equal(o.headers.Authorization,'Bearer '+key);assert.equal(b.text.format.strict,true);assert.equal(b.store,false);assert.equal(b.input[0].role,'developer');}
  if(provider==='gemini'){assert.ok(url.endsWith('/fixture-model:generateContent'));assert.equal(o.headers['x-goog-api-key'],key);assert.equal(b.generationConfig.responseMimeType,'application/json');assert.ok(b.generationConfig.responseJsonSchema);assert.ok(b.systemInstruction.parts[0].text);}
  if(provider==='claude'){assert.equal(url,'https://api.anthropic.com/v1/messages');assert.equal(o.headers['x-api-key'],key);assert.equal(o.headers['anthropic-dangerous-direct-browser-access'],'true');assert.equal(b.output_config.format.type,'json_schema');assert.ok(b.system);assert.ok(b.messages[0].content.includes('Contrato original'));}
  return Response.json(envelope(provider,resultFor(kind,context)));
 }});
 await client.configure(config(provider));const output=await client.generate({kind,prompt:'fixture',name:'Fixture',style:'illustrated',context});assert.equal(calls,1);assert.equal(output.usage.input_tokens,3);assert.equal(output.usage.output_tokens,5);
 if(kind==='scene'){let n=0;assert.doesNotThrow(()=>applyScenePlan(p,p.scenes[0].id,output.result,prefix=>prefix+'_'+ ++n));}
});
test('Claude conserva restricciones en descripción; todos los proveedores rechazan geometría fuera del contrato',async()=>{
 const converted=claudeSchema(assetResponseSchema);assert.ok(!JSON.stringify(converted).includes('"minimum":'));assert.ok(JSON.stringify(converted).includes('minimum='));assert.ok(JSON.stringify(assetResponseSchema).includes('"minimum":'));
 for(const provider of ['openai','gemini','claude']){const result=resultFor('object');result.blueprint.parts[0].size=[10000,1,1];const c=new AIClient({storage:storage(),fetcher:async()=>Response.json(envelope(provider,result))});await c.configure(config(provider));await assert.rejects(()=>c.generate({kind:'object',prompt:'invalid'}),/inválida/);}
});
test('No aplica respuestas truncadas, bloqueadas o que no son JSON',async()=>{
 for(const [provider,payload] of [['openai',{status:'incomplete'}],['gemini',{candidates:[{finishReason:'MAX_TOKENS'}]}],['claude',{stop_reason:'max_tokens'}],['openai',{status:'completed',output:[{content:[{type:'refusal'}]}]}],['gemini',envelope('gemini',{})]]){
  const c=new AIClient({storage:storage(),fetcher:async()=>Response.json(payload)});await c.configure(config(provider));await assert.rejects(()=>c.generate({kind:'test',prompt:'fixture'}));
 }
});
test('Errores de cuota, credenciales y red no reintentan ni filtran la clave',async()=>{
 for(const provider of ['openai','gemini','claude'])for(const status of [401,429]){let calls=0;const c=new AIClient({storage:storage(),fetcher:async()=>{calls++;return Response.json({error:{code:'rate_limit_exceeded',type:'rate_limit_error',status:'RESOURCE_EXHAUSTED',message:key}},{status,headers:{'retry-after':'12'}});}});await c.configure(config(provider));await assert.rejects(()=>c.generate({kind:'test',prompt:'fixture'}),e=>!e.message.includes(key)&&e.providerStatus===status);assert.equal(calls,1);}
 const c=new AIClient({storage:storage(),fetcher:async()=>{throw Error(key);}});await c.configure(config('claude'));await assert.rejects(()=>c.generate({kind:'test',prompt:'fixture'}),e=>!e.message.includes(key)&&e.message.includes('navegador'));
 const quota=new AIClient({storage:storage(),fetcher:async()=>Response.json({error:{code:'insufficient_quota',message:key}},{status:429})});await quota.configure(config('openai'));await assert.rejects(()=>quota.generate({kind:'test',prompt:'fixture'}),e=>e.message.includes('Código: insufficient_quota')&&!e.message.includes(key));
});
test('Cancelar propaga AbortSignal y descarta incluso una respuesta tardía',async()=>{
 const controller=new AbortController(),c=new AIClient({storage:storage(),fetcher:async(_url,o)=>{assert.ok(o.signal);controller.abort();return Response.json(envelope('openai',resultFor('test')));}});await c.configure(config('openai'));await assert.rejects(()=>c.generate({kind:'test',prompt:'fixture'},controller.signal),e=>e.name==='AbortError');
});
test('Timeline aplica edición sin mutar el original y rechaza tiempos/dependencias inválidos',()=>{
 const p=starterProject(),s=p.scenes[0],before=JSON.stringify(s);const ir=editAction(p,s,4,{start:4.4,duration:2,dialogue:'Nuevo diálogo'});assert.equal(ir.actingTimeline[4].start,4.4);assert.equal(JSON.stringify(s),before);
 assert.throws(()=>editAction(p,s,4,{start:6,duration:2,dialogue:null}));assert.throws(()=>editAction(p,s,0,{start:2,duration:1,dialogue:null}),/sostener/);assert.throws(()=>editAction(p,s,0,{start:0,duration:0,dialogue:null}));
});
test('Servidor local solo sirve estáticos, sin OAuth, API ni archivos de claves',async t=>{
 const server=createStudioServer();server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>{server.closeAllConnections();server.close();});const base='http://127.0.0.1:'+server.address().port;
 for(const route of ['/api/status','/auth/callback','/.env','/.runtime/chatgpt-session.enc','/server.mjs','/package.json'])assert.equal((await fetch(base+route)).status,404);
 assert.equal((await fetch(base+'/api/generate',{method:'POST',body:'{}'})).status,405);assert.equal((await fetch(base+'/')).status,200);
});
