// Validation shared by the browser client and the AWS backend.
import {PROVIDERS} from './ai-providers.js';
import {assetResponseSchema,sceneResponseSchema,connectionResponseSchema} from './ai-contract.js';
export function validateAIConfig(c){
 if(!c||!Object.hasOwn(PROVIDERS,c.provider)||typeof c.apiKey!=='string'||!c.apiKey.trim()||c.apiKey.length>2000||/[\s\x00-\x1f]/.test(c.apiKey)||typeof c.model!=='string'||!/^[A-Za-z0-9._:-]{1,100}$/.test(c.model)||!Number.isInteger(c.maxOutputTokens)||c.maxOutputTokens<1024||c.maxOutputTokens>24000)throw new Error('Indica proveedor, clave, modelo y un límite de 1024–24000 tokens válidos.');
 return {provider:c.provider,apiKey:c.apiKey,model:c.model,maxOutputTokens:c.maxOutputTokens};
}
export function validateGenerationBody(b){
 if(!b||!['test','character','object','scene'].includes(b.kind)||typeof b.prompt!=='string'||!b.prompt.trim()||b.prompt.length>20000)throw Object.assign(new Error('Tipo o descripción de generación inválidos.'),{status:400});
 const out={kind:b.kind,prompt:b.prompt};
 for(const k of ['name','style'])if(typeof b[k]==='string'&&b[k].length<=200)out[k]=b[k];
 if(b.context!==undefined&&b.context!==null){const s=JSON.stringify(b.context);if(s.length>40000)throw Object.assign(new Error('Contexto demasiado grande.'),{status:413});out.context=b.context;}
 return out;
}
export const schemaForKind=kind=>kind==='test'?connectionResponseSchema:kind==='scene'?sceneResponseSchema:assetResponseSchema;
