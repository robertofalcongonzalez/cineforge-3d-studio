import {validateScript} from './contract.js';
export function editAction(project,scene,index,changes){
 const script=structuredClone(scene.compiledScript);
 if(!Number.isInteger(index)||!script.actingTimeline[index])throw new Error('Bloque desconocido.');
 const {start,duration,dialogue}=changes;
 Object.assign(script.actingTimeline[index],{start,duration,dialogue});
 const errors=validateScript(script,project,scene);if(errors.length)throw new Error(errors.join('\n'));
 return script;
}
