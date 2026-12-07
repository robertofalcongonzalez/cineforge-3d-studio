import {emptyScript,castFor,validateScript} from './contract.js';
export const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const words={un:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10};
const number=s=>Number(s)||words[normalize(s)]||null;
export class PromptCompiler{
 compile(prompt,project,scene){
  const ir=emptyScript(scene),cast=castFor(project,scene),actors=cast.filter(i=>i.type==='character').map(i=>i.asset.name),props=cast.filter(i=>i.type==='object').map(i=>i.asset.name),warnings=[],compileErrors=[],cursors=new Map();
  if(!actors.length)return {ir:null,errors:['Añade un personaje a la escena antes de dirigir.'],warnings};
  const quoted=[];const safe=prompt.replace(/["“]([^"”]+)["”]/g,(_,v)=>{quoted.push(v);return ` DIALOGUE_${quoted.length-1} `;});
  const clauses=safe.split(/(?<!\d)\.(?!\d)|\.(?!\d)|[;\n]+|\s+y\s+(?=(?:luego|despues|mira|levanta|senala|señala|desliza|camina|excava|explica)\b)/i).map(s=>s.trim()).filter(Boolean);
  let lastActor=actors[0],recognized=0;
  for(const original of clauses){
   const s=normalize(original),cam=/^(?:la\s+)?camara\b/.test(s),explicitStart=s.match(/(?:en|desde|a los|a las)\s+(\d+(?:[.,]\d+)?)\s*(?:s\b|seg)/),durationMatch=s.match(/durante\s+(\d+(?:[.,]\d+)?|un[ao]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s*(?:s\b|seg)/),duration=durationMatch?number(durationMatch[1].replace(',','.')):null;
   if(cam){
    let movement=/aleja|retrocede/.test(s)?'dolly_out':/sigue|seguir|seguimiento/.test(s)?'pan_follow':/aproxima|acerca|avance/.test(s)?'dolly_in':/quieta|estatica|respira|fija/.test(s)?'static_breath':null;
    if(!movement){warnings.push(`Cámara sin movimiento reconocido: ${original}`);continue;}
    const focus=actors.find(a=>s.includes(normalize(a)))||'scene',startTime=explicitStart?Number(explicitStart[1]):0;
    ir.cameraDirector={shotType:/primer plano/.test(s)?'close_up':/general|abierto/.test(s)?'wide':/medio corto/.test(s)?'medium_close_up':'medium',movement,startTime,duration:duration??scene.duration-startTime,easing:'easeInOutCubic',focusTarget:focus};recognized++;continue;
   }
   const mentions=actors.map(a=>({name:a,pos:s.indexOf(normalize(a))})).filter(a=>a.pos>=0).sort((a,b)=>a.pos-b.pos);const actor=mentions[0]?.name||lastActor;lastActor=actor;
   const subject=s.match(/^([a-z][a-z ]*?)\s+(?:sostiene|sujeta|agarra|desliza|mira|levanta|senala|apunta|explica|encoge|camina|excava|cava)\b/)?.[1];
   if(subject&&!mentions.length&&!['luego','despues','el','ella'].includes(subject)){compileErrors.push(`Actor no encontrado en la escena: ${subject}.`);continue;}
   const target=mentions.find(a=>a.name!==actor)?.name||props.find(p=>s.includes(normalize(p)))||(/camara|espectador/.test(s)?'camera':null);
   const prop=props.find(p=>s.includes(normalize(p)));
   const actions=[];
   if(/sostiene|sostener|sujeta|agarra|toma|segura/.test(s))actions.push('hold_object');
   if(/desliza|deslizar|swipe/.test(s))actions.push('swipe_device');
   if(/mira|mirar|olha/.test(s))actions.push('look_at');
   if(/ceja|sobrancelha/.test(s))actions.push('raise_eyebrow');
   if(/senala|apunta|apont/.test(s))actions.push('point_at');
   if(/explica|gesticula|dice|habla/.test(s))actions.push('explain');
   if(/encoge|hombros|shrug/.test(s))actions.push('shrug');
   if(/camina|andar|caminha/.test(s))actions.push('walk');
   if(/excava|cava|cavar|dig/.test(s))actions.push('dig');
   if(/sorprend|asombr|asusta|susto|surpre|assust|espant/.test(s))actions.push('react');
   if(!actions.length){warnings.push(`No interpretado: ${original}`);continue;}
   let at=explicitStart?Number(explicitStart[1]):cursors.get(actor)||0;
   for(const action of actions){
    const d=duration??(action==='hold_object'?.8:action==='walk'||action==='dig'?2:1.4),event={start:at,duration:d,actor,action};
    if(['hold_object','swipe_device','dig'].includes(action)){event.prop=prop||props.find(p=>action==='dig'?/pala/i.test(p):/movil|móvil|celular/i.test(p));if(!event.prop)warnings.push(`${action}: menciona un objeto añadido a la escena.`);}
    if(['look_at','point_at'].includes(action))event.target=target||'camera';
    if(['swipe_device','dig'].includes(action)){const n=s.match(/(\d+|dos|tres|cuatro|cinco|una)\s+veces/);event.count=n?number(n[1]):2;}
    if(action==='walk'){const dest=s.match(/hacia\s*\(?\s*(-?\d+(?:,\d+)?)\s*[,;]\s*(-?\d+(?:,\d+)?)\s*[,;]\s*(-?\d+(?:,\d+)?)\s*\)?/);event.to=dest?dest.slice(1).map(Number):[cast.find(i=>i.asset.name===actor).x+1.2,cast.find(i=>i.asset.name===actor).y,cast.find(i=>i.asset.name===actor).z];}
    if(action==='raise_eyebrow')event.intensity=1;
    const q=original.match(/DIALOGUE_(\d+)/);if(q&&action==='explain')event.dialogue=quoted[Number(q[1])];
    ir.actingTimeline.push(event);at+=d;recognized++;
   }
   cursors.set(actor,at);
  }
  if(!recognized)return {ir:null,errors:['No se reconocieron acciones. Usa los ejemplos o importa JSON de Codex.'],warnings};
  const end=Math.max(ir.cameraDirector.startTime+ir.cameraDirector.duration,...ir.actingTimeline.map(a=>a.start+a.duration));
  if(end>scene.duration)warnings.push(`La dirección necesita ${end.toFixed(1)} s; aumenta la duración o indica tiempos más cortos. No se recortan acciones.`);
  const errors=[...compileErrors,...validateScript(ir,project,scene)];return {ir:errors.length?null:ir,errors,warnings};
 }
}
