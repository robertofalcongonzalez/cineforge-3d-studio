import {PROVIDERS} from './ai-providers.js';
export function setupAuthUI(ai,message,generate,onChange){
 const $=s=>document.querySelector(s);
 function update(){const s=ai.status;$('#ai-settings').classList.toggle('connected',s.configured);$('#ai-settings').textContent=s.configured?'API Key · '+s.providerName:'API Key';$('#active-ai-mode').textContent=s.configured?'BYOK · '+s.providerName+' · '+s.model:'Modo Demo · sin clave ni peticiones IA';$('#ai-feedback').textContent=s.configured?'Configuración guardada en este navegador. Solo generar o probar realiza una petición.':'La demo funciona sin clave. Configura tu proveedor para generar con IA.';onChange();}
 function fields(){const s=ai.status;$('#ai-provider').value=s.provider;$('#ai-model').value=s.model;$('#ai-max-tokens').value=s.maxOutputTokens;$('#ai-key').value='';$('#ai-key').placeholder=s.configured?'Vacío conserva la clave de este proveedor':'Tu clave personal';}
 $('#ai-settings').onclick=()=>{fields();update();$('#ai-dialog').showModal();};
 $('#close-ai').onclick=()=>$('#ai-dialog').close();$('#ai-dialog').addEventListener('close',()=>{$('#ai-key').value='';});
 $('#ai-provider').onchange=()=>{const same=$('#ai-provider').value===ai.status.provider;$('#ai-key').value='';$('#ai-model').value=same?ai.status.model:'';$('#ai-key').placeholder=same&&ai.status.configured?'Vacío conserva la clave de este proveedor':'Clave de '+PROVIDERS[$('#ai-provider').value].name;};
 $('#ai-config-form').onsubmit=async e=>{e.preventDefault();try{await ai.configure({provider:$('#ai-provider').value,apiKey:$('#ai-key').value,model:$('#ai-model').value.trim(),maxOutputTokens:Number($('#ai-max-tokens').value)});$('#ai-key').value='';$('#generation-mode').value='ai';update();message('BYOK configurado. Guardar no consume API.');}catch(e){message(e.message,'error');}};
 $('#disconnect-ai').onclick=async()=>{try{await ai.disconnect();fields();$('#generation-mode').value='local';update();message('Clave eliminada. Modo Demo activo.');}catch(e){message(e.message,'error');}};
 $('#test-ai').onclick=async()=>{if(!ai.status.configured){message('Guarda primero tu configuración API.','warning');return;}$('#ai-dialog').close();await generate({kind:'test',prompt:'Prueba de conexión'},()=>message('Conexión comprobada con '+ai.status.providerName+'.'));};
 update();return update;
}
