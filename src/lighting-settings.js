// Scene data only. Missing settings preserve the original renderer exactly.
export const NEON_LIGHTING=Object.freeze({style:'neon',color:'#35cfff',accentColor:'#ffb84d',bloomStrength:.65,bloomRadius:.55,exposure:.85,vignette:.65,pulse:0});
export function validateLighting(value){
 if(value===undefined)return [];
 if(!value||typeof value!=='object'||Array.isArray(value))return ['Iluminación: objeto requerido.'];
 const allowed=Object.keys(NEON_LIGHTING),errors=[];
 if(Object.keys(value).some(k=>!allowed.includes(k))||value.style!=='neon')errors.push('Iluminación: estilo o campos desconocidos.');
 for(const k of ['color','accentColor'])if(typeof value[k]!=='string'||!/^#[0-9a-f]{6}$/i.test(value[k]))errors.push(`Iluminación: ${k} debe ser #RRGGBB.`);
 for(const [k,min,max] of [['bloomStrength',0,2],['bloomRadius',0,1],['exposure',.2,2],['vignette',0,1],['pulse',0,.15]])if(!Number.isFinite(value[k])||value[k]<min||value[k]>max)errors.push(`Iluminación: ${k} debe estar entre ${min} y ${max}.`);
 return errors;
}
export function bloomAtTime(settings,time){return settings.bloomStrength*(1+settings.pulse*Math.sin(Math.max(0,time)*Math.PI));}
