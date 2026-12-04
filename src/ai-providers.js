import {INSTRUCTIONS} from './ai-instructions.js';
import {assertResponseSchema} from './response-schema.js';
import {providerError} from './provider-errors.js';
export const PROVIDERS=Object.freeze({openai:{name:'OpenAI'},gemini:{name:'Gemini'},claude:{name:'Claude'}});
const system=kind=>kind==='test'?'Prueba de conexión: devuelve ok=true y notes="Conexión correcta".':INSTRUCTIONS;
const input=c=>JSON.stringify({task:c.kind,name:c.name||null,style:c.style||null,description:c.prompt,context:c.context||null});
const tokens=c=>c.kind==='test'?1024:c.maxOutputTokens;
function parse(text){try{return JSON.parse(text);}catch{throw new Error('El proveedor no devolvió un JSON completo. No se aplicó ningún cambio.');}}
async function send(c,url,headers,body){
 let response;
 try{response=await (c.fetcher||globalThis.fetch)(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body),signal:c.signal,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});}
 catch(e){if(c.signal?.aborted)throw c.signal.reason;throw new Error('No se pudo conectar con '+PROVIDERS[c.provider].name+'. Comprueba la red y que tu cuenta permita peticiones desde el navegador.');}
 if(!response.ok){
  if(c.provider==='openai')throw await providerError(response);
  const data=await response.json().catch(()=>null),rawCode=data?.error?.status||data?.error?.type||'',code=/^[\w.-]{1,100}$/.test(rawCode)?rawCode:null;
  const retry=response.headers.get('retry-after'),retryAfterSeconds=retry!==null&&/^\d+$/.test(retry)?Number(retry):null;
  const reason=response.status===401||response.status===403?'Comprueba tu clave y los permisos de la cuenta.':response.status===429?'Se alcanzó un límite de cuota o peticiones. Revisa el uso en tu proveedor.':response.status===400?'Revisa el modelo y su compatibilidad con JSON estructurado.':'Inténtalo más tarde.';
  throw Object.assign(new Error(`${PROVIDERS[c.provider].name}: HTTP ${response.status}. ${reason}${code?' Código: '+code:''}${retryAfterSeconds!==null?' Reintenta en '+retryAfterSeconds+' segundos.':''}`),{providerStatus:response.status,providerCode:code,retryAfterSeconds});
 }
 try{return await response.json();}catch{throw new Error('El proveedor devolvió una respuesta ilegible.');}
}
export async function callOpenAI(c){
 const schema=assertResponseSchema(c.schema),data=await send({...c,provider:'openai'},'https://api.openai.com/v1/responses',{Authorization:'Bearer '+c.apiKey},{model:c.model,store:false,max_output_tokens:tokens(c),input:[{role:'developer',content:system(c.kind)},{role:'user',content:input(c)}],text:{format:{type:'json_schema',name:'cineforge_'+c.kind,strict:true,schema}}});
 if(data.status!=='completed')throw new Error('OpenAI devolvió una respuesta incompleta. No se aplicó ningún cambio.');
 const content=(data.output||[]).flatMap(o=>o.content||[]);if(content.some(p=>p.type==='refusal'))throw new Error('OpenAI rechazó esta petición. Reformula la descripción.');
 return {result:parse(content.filter(p=>p.type==='output_text').map(p=>p.text).join('')),usage:data.usage||{}};
}
export async function callGemini(c){
 const data=await send(c,`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(c.model)}:generateContent`,{'x-goog-api-key':c.apiKey},{systemInstruction:{parts:[{text:system(c.kind)}]},contents:[{role:'user',parts:[{text:input(c)}]}],generationConfig:{maxOutputTokens:tokens(c),responseMimeType:'application/json',responseJsonSchema:assertResponseSchema(c.schema)}});
 const candidate=data.candidates?.[0];if(data.promptFeedback?.blockReason||candidate?.finishReason!=='STOP')throw new Error('Gemini bloqueó la petición o devolvió una respuesta incompleta. No se aplicó ningún cambio.');
 const usage=data.usageMetadata||{};
 return {result:parse((candidate.content?.parts||[]).filter(p=>!p.thought&&typeof p.text==='string').map(p=>p.text).join('')),usage:{input_tokens:usage.promptTokenCount||0,output_tokens:(usage.candidatesTokenCount||0)+(usage.thoughtsTokenCount||0),total_tokens:usage.totalTokenCount||0}};
}
// Claude uses a smaller schema subset; validate original bounds locally.
export function claudeSchema(schema){
 if(Array.isArray(schema))return schema.map(claudeSchema);
 if(!schema||typeof schema!=='object')return schema;
 const copy={},constraints=[];
 for(const [k,v] of Object.entries(schema)){
  if(['minimum','maximum','minLength','maxLength','minItems','maxItems'].includes(k)){constraints.push(`${k}=${v}`);continue;}
  copy[k]=claudeSchema(v);
 }
 if(constraints.length)copy.description=[copy.description,...constraints].filter(Boolean).join('; ');
 return copy;
}
export async function callClaude(c){
 const schema=assertResponseSchema(c.schema),data=await send(c,'https://api.anthropic.com/v1/messages',{'x-api-key':c.apiKey,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},{model:c.model,max_tokens:tokens(c),system:system(c.kind),messages:[{role:'user',content:input(c)+'\nContrato original y restricciones: '+JSON.stringify(schema)}],output_config:{format:{type:'json_schema',schema:claudeSchema(schema)}}});
 if(data.stop_reason!=='end_turn'||data.content?.some(p=>p.type==='refusal'))throw new Error('Claude rechazó la petición o devolvió una respuesta incompleta. No se aplicó ningún cambio.');
 return {result:parse((data.content||[]).filter(p=>p.type==='text').map(p=>p.text).join('')),usage:data.usage||{}};
}
export async function generateWithProvider(c){
 const adapter={openai:callOpenAI,gemini:callGemini,claude:callClaude}[c.provider];if(!adapter)throw new Error('Proveedor no compatible.');
 try{return await adapter(c);}catch(error){
  if(c.signal?.aborted)throw c.signal.reason;
  const redact=value=>typeof value==='string'?value.split(c.apiKey).join('[clave oculta]'):value;
  const detail=String(error.message),code=error.providerCode;
  const safe=new Error(redact(detail+(code&&!detail.includes(code)?'\nCódigo: '+code:'')));
  for(const k of ['providerStatus','providerCode','retryAfterSeconds','helpUrl'])safe[k]=redact(error[k]??null);
  throw safe;
 }
}
