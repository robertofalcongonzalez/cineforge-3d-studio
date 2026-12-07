import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {CloudAIClient,detectCloud} from '../src/cloud-ai-client.js';
import {setupAds} from '../src/studio-ads.js';
import {validateGenerationBody} from '../src/ai-config.js';

function fakeFetch(routes,log=[]){
 return async(url,init={})=>{log.push({url,init});const r=routes[(init.method||'GET')+' '+url];const status=r?.status||200;
  return {ok:status<400,status,headers:{get:()=> 'application/json'},json:async()=>r?.body??{}};};
}
test('el modo nube nunca guarda la clave en el navegador y firma el cuerpo para CloudFront',async()=>{
 const log=[],me={signedIn:true,email:'a@b.c',key:{configured:false}};
 const client=new CloudAIClient(me,{fetcher:fakeFetch({'PUT /api/key':{body:{configured:true,provider:'gemini',model:'m-1',maxOutputTokens:4096}}},log)});
 const before=JSON.stringify(globalThis.localStorage??null);
 const status=await client.configure({provider:'gemini',apiKey:'private-fixture',model:'m-1',maxOutputTokens:4096});
 assert.equal(status.configured,true);assert.equal(status.providerName,'Gemini');
 assert.equal(JSON.stringify(client.status).includes('private-fixture'),false);
 assert.equal(JSON.stringify(globalThis.localStorage??null),before);
 const {init}=log[0];assert.equal(init.headers['x-cineforge'],'1');assert.equal(init.credentials,'same-origin');
 assert.equal(init.headers['x-amz-content-sha256'],createHash('sha256').update(init.body).digest('hex'));
});
test('sin sesión no se puede guardar clave ni generar',async()=>{
 const client=new CloudAIClient({signedIn:false},{fetcher:fakeFetch({})});
 await assert.rejects(()=>client.configure({}),/Google/);await assert.rejects(()=>client.generate({kind:'test',prompt:'x'}),/Google/);
});
test('los errores del servidor llegan con su mensaje',async()=>{
 const client=new CloudAIClient({signedIn:true,key:{configured:true,provider:'openai',model:'x'}},{fetcher:fakeFetch({'POST /api/generate':{status:429,body:{error:'Límite alcanzado',retryAfterSeconds:30}}})});
 await assert.rejects(()=>client.generate({kind:'test',prompt:'x'}),e=>e.message==='Límite alcanzado'&&e.retryAfterSeconds===30);
});
test('detectCloud devuelve null si no hay backend',async()=>{
 assert.equal(await detectCloud(async()=>{throw new Error('offline');}),null);
 assert.equal(await detectCloud(async()=>({ok:true,headers:{get:()=> 'text/html'},json:async()=>({})})),null);
});
test('los anuncios solo cargan en pantallas anchas y con bloques configurados',()=>{
 const doc={querySelectorAll:()=>[],documentElement:{classList:{add(){},remove(){}}},head:{append(){throw new Error('no debe cargar');}}};
 assert.equal(setupAds({matchMedia:()=>({matches:false})},doc),false);
 assert.equal(setupAds({matchMedia:()=>({matches:true})},doc),false);
});
test('el backend valida tipo, tamaño y campos de generación',()=>{
 assert.throws(()=>validateGenerationBody({kind:'hack',prompt:'x'}));
 assert.throws(()=>validateGenerationBody({kind:'scene',prompt:'x'.repeat(20001)}));
 assert.deepEqual(validateGenerationBody({kind:'object',prompt:'p',name:'n',extra:1}),{kind:'object',prompt:'p',name:'n'});
});
