import {validateBlueprint,validateSetDesign} from './visual-program.js';
import {validateLighting} from './lighting-settings.js';
import {validateComic} from './comic-contract.js';
export const ENGINE='CineForge-ThreeJS-v1';
export const ENVIRONMENTS=['studio','meadow','night','desert'];
export const ACTIONS=['hold_object','swipe_device','look_at','raise_eyebrow','point_at','explain','shrug','walk','dig','react'];
export const MOVEMENTS=['dolly_in','dolly_out','pan_follow','static_breath'];
export const SHOTS=['wide','medium','medium_close_up','close_up'];
export const actionFields={hold_object:['prop'],swipe_device:['prop','count'],look_at:['target'],raise_eyebrow:['intensity'],point_at:['target'],explain:['intensity'],shrug:['intensity'],walk:['to'],dig:['prop','count','intensity'],react:['intensity']};
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const text=x=>typeof x==='string'&&x.trim().length>0&&x.length<=20000;
const keys=(o,allowed,label,errors)=>{if(plain(o))for(const k of Object.keys(o))if(!allowed.includes(k))errors.push(`${label}: campo no permitido «${k}».`);};
export function castFor(project,scene){return scene.instances.map(i=>({...i,asset:(i.type==='character'?project.characters:project.objects).find(a=>a.id===i.assetId)}));}
export function validateScript(ir,project,scene){
 const errors=[];if(!plain(ir))return ['El guion debe ser un objeto JSON.'];
 keys(ir,['engine','sceneId','sceneTitle','environment','totalDuration','cameraDirector','actingTimeline'],'Guion',errors);
 if(ir.engine!==ENGINE)errors.push(`engine debe ser ${ENGINE}.`);
 if(ir.sceneId!==scene.id)errors.push(`sceneId debe ser ${scene.id}.`);
 if(!text(ir.sceneTitle))errors.push('Falta sceneTitle.');
 if(!ENVIRONMENTS.includes(ir.environment))errors.push('Escenario desconocido.');
 if(!finite(ir.totalDuration)||ir.totalDuration<1||ir.totalDuration>300)errors.push('Duración: entre 1 y 300 segundos.');
 const cast=castFor(project,scene),actors=cast.filter(i=>i.type==='character').map(i=>i.asset?.name),props=cast.filter(i=>i.type==='object').map(i=>i.asset?.name),targets=[...actors,...props,'camera','scene'];
 const c=ir.cameraDirector;
 if(!plain(c))errors.push('Falta cameraDirector.');else{
  keys(c,['shotType','movement','startTime','duration','easing','focusTarget'],'Cámara',errors);
  if(!SHOTS.includes(c.shotType))errors.push('Tipo de plano desconocido.');
  if(!MOVEMENTS.includes(c.movement))errors.push('Movimiento de cámara desconocido.');
  if(c.easing!=='easeInOutCubic')errors.push('Cámara: easing debe ser easeInOutCubic.');
  if(!finite(c.startTime)||c.startTime<0||!finite(c.duration)||c.duration<=0||c.startTime+c.duration>ir.totalDuration+.00001)errors.push('El movimiento de cámara excede la escena.');
  if(!targets.includes(c.focusTarget)||c.focusTarget==='camera')errors.push('Objetivo de cámara desconocido.');
 }
 if(!Array.isArray(ir.actingTimeline)||ir.actingTimeline.length>200)errors.push('actingTimeline debe ser una lista de hasta 200 acciones.');
 else ir.actingTimeline.forEach((a,i)=>{
  const label=`Acción ${i+1}`;if(!plain(a)){errors.push(`${label}: objeto requerido.`);return;}
  keys(a,['start','duration','actor','action','dialogue',...(Object.hasOwn(actionFields,a.action)?actionFields[a.action]:[])],label,errors);
  if(!ACTIONS.includes(a.action))errors.push(`${label}: acción desconocida.`);
  if(!actors.includes(a.actor))errors.push(`${label}: actor «${a.actor}» no está en la escena.`);
  if(!finite(a.start)||a.start<0||!finite(a.duration)||a.duration<=0||a.start+a.duration>ir.totalDuration+.00001)errors.push(`${label}: intervalo fuera de la escena.`);
  if(['hold_object','swipe_device','dig'].includes(a.action)&&!props.includes(a.prop))errors.push(`${label}: añade el objeto «${a.prop||'requerido'}» a la escena.`);
  if(['look_at','point_at'].includes(a.action)&&!targets.includes(a.target))errors.push(`${label}: objetivo desconocido.`);
  if(a.count!==undefined&&(!Number.isInteger(a.count)||a.count<1||a.count>12))errors.push(`${label}: count entre 1 y 12.`);
  if(a.intensity!==undefined&&(!finite(a.intensity)||a.intensity<0||a.intensity>1))errors.push(`${label}: intensity entre 0 y 1.`);
  if(a.to!==undefined&&(!Array.isArray(a.to)||a.to.length!==3||!a.to.every(v=>finite(v)&&Math.abs(v)<=20)))errors.push(`${label}: to debe ser [x,y,z], entre -20 y 20.`);
  if(a.dialogue!==undefined&&a.dialogue!==null&&!text(a.dialogue))errors.push(`${label}: dialogue debe ser texto o null.`);
 });
 if(Array.isArray(ir.actingTimeline)){
  const attachments=ir.actingTimeline.filter(a=>plain(a)&&['hold_object','dig'].includes(a.action)).sort((a,b)=>a.start-b.start);
  const owners=new Map();for(const a of attachments){if(owners.has(a.prop)&&owners.get(a.prop)!==a.actor)errors.push(`«${a.prop}» no puede sujetarse por dos actores en la misma escena.`);owners.set(a.prop,a.actor);}
  for(const a of ir.actingTimeline.filter(a=>a?.action==='swipe_device'))if(!attachments.some(h=>h.actor===a.actor&&h.prop===a.prop&&h.start<=a.start))errors.push(`Antes de deslizar, ${a.actor} debe sostener «${a.prop}».`);
  const walks=ir.actingTimeline.filter(a=>a?.action==='walk');for(let i=0;i<walks.length;i++)for(let j=i+1;j<walks.length;j++)if(walks[i].actor===walks[j].actor&&Math.max(walks[i].start,walks[j].start)<Math.min(walks[i].start+walks[i].duration,walks[j].start+walks[j].duration))errors.push('Dos caminatas del mismo actor no pueden superponerse.');
 }
 return [...new Set(errors)];
}
export function emptyScript(scene,focus='scene'){return {engine:ENGINE,sceneId:scene.id,sceneTitle:scene.title,environment:scene.environment,totalDuration:scene.duration,cameraDirector:{shotType:'medium',movement:'static_breath',startTime:0,duration:scene.duration,easing:'easeInOutCubic',focusTarget:focus},actingTimeline:[]};}
export function validateProject(p){
 const e=[];if(!plain(p)||p.version!==1||!text(p.id)||!text(p.name))return ['Proyecto CineForge v1 inválido.'];
 for(const key of ['characters','objects','scenes'])if(!Array.isArray(p[key])||p[key].length>64)e.push(`${key}: lista de hasta 64 elementos requerida.`);
 if(e.length)return e;if(!p.scenes.length)e.push('El proyecto requiere una escena.');
 const ids=new Set(),names=new Set();for(const [kind,list] of [['character',p.characters],['object',p.objects]])for(const a of list){
  if(!plain(a)||!text(a.id)||!text(a.name)||!text(a.prompt)||a.kind!==kind){e.push('Recurso inválido.');continue;}
  if(ids.has(a.id)||names.has(a.name.toLowerCase()))e.push('IDs y nombres de recursos deben ser únicos.');ids.add(a.id);names.add(a.name.toLowerCase());
  if(kind==='character'&&!['illustrated','volume'].includes(a.style))e.push('Estilo de personaje inválido.');
  if(a.blueprint)e.push(...validateBlueprint(a.blueprint,kind));
 }
 const sceneIds=new Set();for(const s of p.scenes){
  if(!plain(s)||!text(s.id)||!text(s.title)||!ENVIRONMENTS.includes(s.environment)||!finite(s.duration)||s.duration<1||s.duration>300||typeof s.prompt!=='string'||s.prompt.length>20000||!Array.isArray(s.instances)||s.instances.length>64){e.push('Escena inválida.');continue;}
  if(sceneIds.has(s.id))e.push('ID de escena duplicado.');sceneIds.add(s.id);
  if(s.setDesign)e.push(...validateSetDesign(s.setDesign));
  e.push(...validateLighting(s.lighting));
  e.push(...validateComic(s.comic));
  const instanceIds=new Set(),assetIds=new Set();for(const i of s.instances){
   if(!plain(i)||!text(i.id)||!['character','object'].includes(i.type)||!(i.type==='character'?p.characters:p.objects).some(a=>a.id===i.assetId)||!['x','y','z','rotY'].every(k=>finite(i[k])&&Math.abs(i[k])<=(k==='rotY'?360:20)))e.push('Instancia inválida.');
   else{if(instanceIds.has(i.id)||assetIds.has(i.assetId))e.push('Instancias duplicadas en escena.');instanceIds.add(i.id);assetIds.add(i.assetId);}
  }
  if(s.compiledScript){e.push(...validateScript(s.compiledScript,p,s));if(s.compiledScript.environment!==s.environment||s.compiledScript.totalDuration!==s.duration)e.push('Escena e IR tienen metadatos distintos.');}
 }
 return [...new Set(e)];
}
