const billing='https://platform.openai.com/settings/organization/billing';
const limits='https://platform.openai.com/settings/organization/limits';
const clean=value=>String(value||'').replace(/sk-[A-Za-z0-9_-]+/g,'[clave oculta]').slice(0,500);
export async function providerError(response){
 let payload={};try{payload=await response.json();}catch{}
 const status=response.status,source=payload?.error||payload?.detail||{},code=clean(source.code),type=clean(source.type),detail=clean(typeof source==='string'?source:source.message);
 const retry=response.headers.get('retry-after');let retryAfterSeconds=null;
 if(retry){const seconds=Number(retry);if(Number.isFinite(seconds)&&seconds>=0)retryAfterSeconds=Math.ceil(seconds);else{const date=Date.parse(retry);if(Number.isFinite(date))retryAfterSeconds=Math.max(0,Math.ceil((date-Date.now())/1000));}}
 let message=`OpenAI rechazó la petición (HTTP ${status}).`,helpUrl=null;
 if(status===401)message='La clave de OpenAI no es válida, ha caducado o no tiene permisos.';
 else if(status===404)message='Modelo no disponible para esta cuenta. Revisa su identificador.';
 else if(status===429){
  const specific={
   credit_balance_exhausted:['El saldo prepago de la organización está agotado. Revisa los créditos de la cuenta API.',billing],
   organization_spend_limit_exceeded:['La organización alcanzó su límite de gasto. Revisa ese límite en OpenAI.',limits],
   project_spend_limit_exceeded:['El proyecto de OpenAI alcanzó su límite de gasto. Revisa la configuración de ese proyecto.','https://platform.openai.com/settings/'],
   api_key_spend_limit_exceeded:['Esta clave API alcanzó su límite de gasto. Revisa el límite de la clave.','https://platform.openai.com/settings/organization/api-keys'],
   organization_usage_limit_exceeded:['La organización alcanzó su límite de uso asignado por OpenAI. Revisa sus límites.',limits]
  };
  if(Object.hasOwn(specific,code))[message,helpUrl]=specific[code];
  else if(code==='insufficient_quota'||type==='insufficient_quota'){message='La cuenta API no tiene cuota disponible. Revisa créditos y límites de la organización/proyecto; este error no identifica por sí solo cuál se agotó.';helpUrl=billing;}
  else if(['rate_limit_exceeded','slow_down','requests','tokens'].includes(code)||type==='rate_limit_error'){message='Se alcanzó un límite temporal de peticiones o tokens.'+(retryAfterSeconds!==null?` Espera al menos ${retryAfterSeconds} segundos antes de volver a intentar.`:' Espera y revisa los límites del modelo antes de volver a intentar.');helpUrl='https://platform.openai.com/settings/organization/limits';}
  else message='OpenAI devolvió HTTP 429. Sin un código reconocido no se puede distinguir cuota de un límite temporal.';
 }
 if(detail)message+='\nDetalle de OpenAI: '+detail;
 return Object.assign(new Error(message),{status:status===401||status===429?status:502,providerStatus:status,providerCode:code||null,providerType:type||null,requestId:clean(response.headers.get('x-request-id'))||null,retryAfterSeconds,helpUrl});
}
