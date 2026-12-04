import {PROVIDERS,generateWithProvider} from './ai-providers.js';
import {assetResponseSchema,sceneResponseSchema,connectionResponseSchema} from './ai-contract.js';
import {assertResponseValue} from './response-schema.js';
import {isLegacyOrigin,STUDIO_URL} from './deployment.js';
export const AI_STORAGE='cineforge.byok.v1';
export class AIClient{
 #config=null;#storage;#fetch;#legacy;
 constructor({storage,fetcher,origin=globalThis.location?.origin}={}){
  this.#fetch=fetcher;this.warning='';
  this.#legacy=isLegacyOrigin(origin);
  if(this.#legacy){
   try{(storage===undefined?globalThis.localStorage:storage)?.removeItem(AI_STORAGE);}catch{}
   this.warning='El estudio con API Key se ha trasladado a '+STUDIO_URL;
   return;
  }
  try{this.#storage=storage===undefined?globalThis.localStorage:storage;const raw=this.#storage?.getItem(AI_STORAGE);if(raw)this.#config=this.validate(JSON.parse(raw));}
  catch{this.warning='No se pudo recuperar la configuración API. Abre API Key para configurarla.';}
 }
 validate(c){
  if(!c||!Object.hasOwn(PROVIDERS,c.provider)||typeof c.apiKey!=='string'||!c.apiKey.trim()||c.apiKey.length>2000||/[\s\x00-\x1f]/.test(c.apiKey)||typeof c.model!=='string'||!/^[A-Za-z0-9._:-]{1,100}$/.test(c.model)||!Number.isInteger(c.maxOutputTokens)||c.maxOutputTokens<1024||c.maxOutputTokens>24000)throw new Error('Indica proveedor, clave, modelo y un límite de 1024–24000 tokens válidos.');
  return {provider:c.provider,apiKey:c.apiKey,model:c.model,maxOutputTokens:c.maxOutputTokens};
 }
 get status(){const c=this.#config;return {configured:!!c,provider:c?.provider||'openai',providerName:PROVIDERS[c?.provider||'openai'].name,model:c?.model||'',maxOutputTokens:c?.maxOutputTokens||12000};}
 async refresh(){return this.status;}
 async configure(config){
  if(this.#legacy)throw new Error('Configura tu clave únicamente en el estudio aislado: '+STUDIO_URL);
  const next=this.validate({...config,apiKey:config.apiKey?.trim()||(config.provider===this.#config?.provider?this.#config.apiKey:'')});
  if(!this.#storage)throw new Error('El navegador no permite guardar la configuración API.');
  try{this.#storage.setItem(AI_STORAGE,JSON.stringify(next));}catch{throw new Error('No se pudo guardar API Key en este navegador.');}
  this.#config=next;this.warning='';return this.status;
 }
 async disconnect(){
  try{this.#storage?.removeItem(AI_STORAGE);}catch{throw new Error('No se pudo borrar la clave guardada. Revisa el almacenamiento del navegador.');}
  this.#config=null;return this.status;
 }
 async generate(body,signal){
  if(!this.#config)throw new Error('Configura tu API Key antes de generar.');
  if(!['test','character','object','scene'].includes(body.kind)||typeof body.prompt!=='string'||!body.prompt.trim()||body.prompt.length>20000)throw new Error('Tipo o descripción de generación inválidos.');
  const schema=body.kind==='test'?connectionResponseSchema:body.kind==='scene'?sceneResponseSchema:assetResponseSchema;
  const timeout=AbortSignal.timeout(180000),combined=signal?AbortSignal.any([signal,timeout]):timeout;
  const output=await generateWithProvider({...body,...this.#config,schema,signal:combined,fetcher:this.#fetch});
  if(combined.aborted)throw combined.reason;
  assertResponseValue(schema,output.result);
  if(body.kind==='test'&&output.result.ok!==true)throw new Error('El proveedor no confirmó la conexión.');
  return output;
 }
}
