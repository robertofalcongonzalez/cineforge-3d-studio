import {emptyScript} from './contract.js';
export const id=prefix=>`${prefix}_${globalThis.crypto.randomUUID().slice(0,8)}`;
export function newScene(index=1){const s={id:`scene_${index}`,title:`Escena ${index}`,environment:'studio',duration:8,instances:[],prompt:'',compiledScript:null};s.compiledScript=emptyScript(s);return s;}
export function starterProject(){
 const p={version:1,id:id('project'),name:'Lucas & Pedro · Primer rodaje',characters:[
  {id:'lucas',kind:'character',name:'Lucas',prompt:'Camiseta turquesa, pelo castaño, curioso. Estilo ilustrado de nuestros Shorts.',style:'illustrated',template:'Lucas'},
  {id:'pedro',kind:'character',name:'Pedro',prompt:'Camiseta morada, pelo oscuro, gafas negras. Estilo ilustrado de nuestros Shorts.',style:'illustrated',template:'Pedro'}
 ],objects:[{id:'phone',kind:'object',name:'Móvil',prompt:'Móvil brillante con pantalla de gato astronauta.'},{id:'shovel',kind:'object',name:'Pala',prompt:'Pala con mango de madera y hoja de metal.'}],scenes:[]};
 const s=newScene();s.title='El mensaje';s.duration=7;s.instances=[{id:'pedro_1',type:'character',assetId:'pedro',x:-.85,y:0,z:0,rotY:0},{id:'lucas_1',type:'character',assetId:'lucas',x:.95,y:0,z:0,rotY:0},{id:'phone_1',type:'object',assetId:'phone',x:-.5,y:1,z:.3,rotY:0}];
 s.prompt='Pedro sostiene el Móvil. Pedro desliza dos veces. Pedro mira a Lucas. Pedro levanta una ceja. Lucas explica: "O mundo digital também é físico." La cámara se aproxima durante 5 segundos.';
 s.compiledScript={...emptyScript(s,'Pedro'),sceneTitle:s.title,cameraDirector:{shotType:'medium',movement:'dolly_in',startTime:0,duration:5,easing:'easeInOutCubic',focusTarget:'scene'},actingTimeline:[{start:0,duration:1,actor:'Pedro',action:'hold_object',prop:'Móvil',dialogue:null},{start:1,duration:1.8,actor:'Pedro',action:'swipe_device',prop:'Móvil',count:2},{start:2.7,duration:1.2,actor:'Pedro',action:'look_at',target:'Lucas'},{start:3.4,duration:1.4,actor:'Pedro',action:'raise_eyebrow',intensity:1},{start:4.3,duration:2.5,actor:'Lucas',action:'explain',dialogue:'O mundo digital também é físico.'}]};p.scenes.push(s);return p;
}
export function parseAppearance(asset){
 if(asset.blueprint?.appearance)return {...asset.blueprint.appearance,generated:true,hat:asset.blueprint.appearance.hat==='none'?null:asset.blueprint.appearance.hat,template:asset.template||'Lucas',parts:asset.blueprint.parts};
 const s=asset.prompt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const palette={turquesa:'#3da99e',verde:'#59835d',rojo:'#b75149',roja:'#b75149',azul:'#4f79a6',morado:'#9468b1',morada:'#9468b1',violeta:'#9468b1',negro:'#333641',negra:'#333641',blanco:'#ddd9c6',blanca:'#ddd9c6',amarillo:'#d5ad55',amarilla:'#d5ad55',naranja:'#ce8549',rosa:'#cd899e',gris:'#889399'};
 const clothing=s.match(/(?:camiseta|camisa|ropa|tunica|vestido|chaqueta)\s+([^,.]+)/)?.[1]||s;
 let color=asset.template==='Pedro'?'#9468b1':'#3da99e';for(const [word,value] of Object.entries(palette))if(new RegExp(`\\b${word}\\b`).test(clothing)){color=value;break;}
 const hex=s.match(/#[0-9a-f]{6}\b/);if(hex)color=hex[0];
 const hair=/(?:pelo|cabello)\s+(?:oscuro|negro)/.test(s)?'#332d39':/(?:pelo|cabello)\s+(?:rubio|blanco)/.test(s)?'#d3bb83':/(?:pelo|cabello)\s+rojo|pelirroj/.test(s)?'#a85a3d':'#845532';
 return {color,glasses:/gafas|oculos|anteojos/.test(s)||asset.template==='Pedro',cape:/capa/.test(s),armor:/armadura/.test(s),hat:/corona/.test(s)?'crown':/casco/.test(s)?'helmet':/sombrero|gorra/.test(s)?'hat':null,hair,template:asset.template||'Lucas'};
}
export function propKind(prompt){const p=prompt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');return /movil|celular|telefono|phone/.test(p)?'phone':/pala|shovel/.test(p)?'shovel':/cofre|chest/.test(p)?'chest':/mesa|table/.test(p)?'table':/espada|sword/.test(p)?'sword':'box';}
