// Cloud mode: the studio talks only to its own backend (/api). The provider key is stored
// encrypted on the server and never reaches the browser; the session is an HttpOnly cookie.
import {PROVIDERS} from './ai-providers.js';
const H={'content-type':'application/json','x-cineforge':'1'};
const hex=buf=>[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
async function call(fetcher,method,path,body,signal){
 // CloudFront signs requests to the Lambda origin (OAC); for bodies it needs the payload hash.
 const payload=body===undefined?undefined:JSON.stringify(body),headers={...H};
 if(method==='POST'||method==='PUT')headers['x-amz-content-sha256']=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload??'')));
 let r;try{r=await fetcher(path,{method,headers,body:payload,credentials:'same-origin',signal});}
 catch(e){if(signal?.aborted)throw signal.reason;throw new Error('No se pudo conectar con el servidor del estudio.');}
 const data=await r.json().catch(()=>({}));
 if(!r.ok)throw Object.assign(new Error(data.error||('Error del servidor (HTTP '+r.status+').')),{providerStatus:data.providerStatus??null,retryAfterSeconds:data.retryAfterSeconds??null,status:r.status});
 return data;
}
export async function detectCloud(fetcher=globalThis.fetch){
 try{const r=await fetcher('/api/me',{credentials:'same-origin',headers:{'x-cineforge':'1'}});if(!r.ok||!(r.headers.get('content-type')||'').includes('json'))return null;return await r.json();}catch{return null;}
}
export class CloudAIClient{
 #me;#fetch;
 constructor(me,{fetcher=globalThis.fetch}={}){this.cloud=true;this.#me=me||{signedIn:false};this.#fetch=fetcher;this.warning='';}
 get signedIn(){return !!this.#me.signedIn;}
 get email(){return this.#me.email||'';}
 get status(){const k=this.#me.key||{};const provider=k.provider||'openai';return {configured:!!k.configured,provider,providerName:PROVIDERS[provider].name,model:k.model||'',maxOutputTokens:k.maxOutputTokens||12000};}
 async refresh(){this.#me=await call(this.#fetch,'GET','/api/me');return this.status;}
 login(){globalThis.location.href='/api/auth/login';}
 async logout(){await call(this.#fetch,'POST','/api/auth/logout');this.#me={signedIn:false};return this.status;}
 async deleteAccount(){await call(this.#fetch,'DELETE','/api/account');this.#me={signedIn:false};return this.status;}
 async configure(config){if(!this.signedIn)throw new Error('Inicia sesión con Google para guardar tu clave.');this.#me.key=await call(this.#fetch,'PUT','/api/key',config);return this.status;}
 async disconnect(){this.#me.key=await call(this.#fetch,'DELETE','/api/key');return this.status;}
 async generate(body,signal){
  if(!this.signedIn)throw new Error('Inicia sesión con Google para generar.');
  if(!this.status.configured)throw new Error('Guarda primero tu clave API.');
  const timeout=AbortSignal.timeout(180000),combined=signal?AbortSignal.any([signal,timeout]):timeout;
  return call(this.#fetch,'POST','/api/generate',body,combined);
 }
}
