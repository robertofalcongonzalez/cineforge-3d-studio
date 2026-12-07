import {PROVIDERS} from './ai-providers.js';
export function setupAuthUI(ai,message,generate,onChange){
 const $=s=>document.querySelector(s);
 function update(){const s=ai.status;$('#ai-settings').classList.toggle('connected',s.configured);$('#ai-settings').textContent=s.configured?'API Key · '+s.providerName:'API Key';$('#active-ai-mode').textContent=s.configured?'BYOK · '+s.providerName+' · '+s.model:'Modo Demo · sin clave ni peticiones IA';$('#ai-feedback').textContent=s.configured?(ai.cloud?'Clave guardada cifrada en el servidor; nunca vuelve a tu navegador.':'Configuración guardada en este navegador. Solo generar o probar realiza una petición.'):'La demo funciona sin clave. Configura tu proveedor para generar con IA.';if(ai.cloud)cloud();onChange();}
 function cloud(){const inside=ai.signedIn;$('#cloud-account').hidden=false;$('#byok-hint').textContent='Inicia sesión con Google y guarda la clave de tu proveedor. Se guarda cifrada (AWS KMS) en el servidor del estudio y solo se usa para tus generaciones; consumen tu cuota API. Puedes borrarla, o borrar tu cuenta, cuando quieras.';$('#cloud-account-text').textContent=inside?'Sesión iniciada: '+ai.email:'Para guardar tu clave necesitas iniciar sesión.';$('#google-login').hidden=inside;$('#cloud-logout').hidden=!inside;$('#delete-account').hidden=!inside;for(const id of ['#ai-provider','#ai-key','#ai-model','#ai-max-tokens'])$(id).disabled=!inside;}
 function fields(){const s=ai.status;$('#ai-provider').value=s.provider;$('#ai-model').value=s.model;$('#ai-max-tokens').value=s.maxOutputTokens;$('#ai-key').value='';$('#ai-key').placeholder=s.configured?'Vacío conserva la clave de este proveedor':'Tu clave personal';}
 $('#ai-settings').onclick=()=>{fields();update();$('#ai-dialog').showModal();};
 $('#close-ai').onclick=()=>$('#ai-dialog').close();$('#ai-dialog').addEventListener('close',()=>{$('#ai-key').value='';});
 $('#ai-provider').onchange=()=>{const same=$('#ai-provider').value===ai.status.provider;$('#ai-key').value='';$('#ai-model').value=same?ai.status.model:'';$('#ai-key').placeholder=same&&ai.status.configured?'Vacío conserva la clave de este proveedor':'Clave de '+PROVIDERS[$('#ai-provider').value].name;};
 $('#ai-config-form').onsubmit=async e=>{e.preventDefault();try{await ai.configure({provider:$('#ai-provider').value,apiKey:$('#ai-key').value,model:$('#ai-model').value.trim(),maxOutputTokens:Number($('#ai-max-tokens').value)});$('#ai-key').value='';$('#generation-mode').value='ai';update();message('BYOK configurado. Guardar no consume API.');}catch(e){message(e.message,'error');}};
 $('#disconnect-ai').onclick=async()=>{try{await ai.disconnect();fields();$('#generation-mode').value='local';update();message('Clave eliminada. Modo Demo activo.');}catch(e){message(e.message,'error');}};
 $('#test-ai').onclick=async()=>{if(!ai.status.configured){message('Guarda primero tu configuración API.','warning');return;}$('#ai-dialog').close();await generate({kind:'test',prompt:'Prueba de conexión'},()=>message('Conexión comprobada con '+ai.status.providerName+'.'));};
 if(ai.cloud){
  $('#google-login').onclick=()=>ai.login();
  $('#cloud-logout').onclick=async()=>{try{await ai.logout();fields();$('#generation-mode').value='local';update();message('Sesión cerrada.');}catch(e){message(e.message,'error');}};
  $('#delete-account').onclick=async()=>{if(!confirm('¿Borrar tu cuenta y tu clave guardada? No se puede deshacer.'))return;try{await ai.deleteAccount();fields();$('#generation-mode').value='local';update();message('Cuenta y clave borradas.');}catch(e){message(e.message,'error');}};
  const q=new URLSearchParams(location.search).get('login');
  if(q){history.replaceState(null,'',location.pathname);message(q==='ok'?'Sesión iniciada con Google.':'No se pudo iniciar sesión. Inténtalo de nuevo.',q==='ok'?undefined:'error');}
 }
 update();return update;
}
