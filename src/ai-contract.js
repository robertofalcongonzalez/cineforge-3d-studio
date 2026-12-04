import {validateBlueprint,validateSetDesign,SHAPES,ANCHORS,PROP_BASES,PART_LIMITS} from './visual-program.js';
import {validateProject,validateScript,ENGINE,ACTIONS,MOVEMENTS,SHOTS,ENVIRONMENTS} from './contract.js';
const str={type:'string'},num={type:'number'},bool={type:'boolean'},nullable=s=>({anyOf:[s,{type:'null'}]}),array=(items,maxItems)=>({type:'array',items,maxItems});
const obj=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const strEnum=values=>({type:'string',enum:values});
const vector={type:'array',items:{type:'number'},minItems:3,maxItems:3};
const partVector=field=>({...vector,items:{type:'number',minimum:PART_LIMITS[field][0],maximum:PART_LIMITS[field][1]}});
const colors={type:'string',pattern:'^#[0-9a-fA-F]{6}$'};
const part=obj({shape:strEnum(SHAPES),anchor:strEnum(ANCHORS),position:partVector('position'),size:partVector('size'),rotation:partVector('rotation'),color:colors,finish:strEnum(['painted','metal','unlit']),opacity:{type:'number',minimum:PART_LIMITS.opacity[0],maximum:PART_LIMITS.opacity[1]}});
const appearance=obj({color:colors,hair:colors,skin:colors,ink:colors,capeColor:colors,hatColor:colors,glasses:bool,armor:bool,cape:bool,hat:strEnum(['none','hat','helmet','crown']),hairStyle:strEnum(['short','long','bald']),beard:bool,outfit:strEnum(['shirt','robe','jacket'])});
export const blueprintSchema=obj({version:{type:'integer',enum:[1]},kind:strEnum(['character','object']),appearance:nullable(appearance),baseProp:nullable(strEnum(PROP_BASES)),parts:array(part,64)});
export const assetResponseSchema=obj({blueprint:blueprintSchema,notes:str});
export const connectionResponseSchema=obj({ok:bool,notes:str});
const action=obj({start:num,duration:num,actor:str,action:strEnum(ACTIONS),dialogue:nullable(str),prop:nullable(str),target:nullable(str),count:nullable({type:'integer'}),intensity:nullable(num),to:nullable(vector)});
const script=obj({engine:strEnum([ENGINE]),sceneId:str,sceneTitle:str,environment:strEnum(ENVIRONMENTS),totalDuration:num,cameraDirector:obj({shotType:strEnum(SHOTS),movement:strEnum(MOVEMENTS),startTime:num,duration:num,easing:strEnum(['easeInOutCubic']),focusTarget:str}),actingTimeline:array(action,200)});
const setDesign=obj({replaceDefault:bool,backgroundColor:colors,floorColor:colors,fogColor:colors,keyColor:colors,rimColor:colors,keyIntensity:{type:'number',minimum:0,maximum:3},ambientIntensity:{type:'number',minimum:0,maximum:3},parts:array({...part,properties:{...part.properties,anchor:strEnum(['root'])}},100)});
export const sceneResponseSchema=obj({newAssets:array(obj({name:str,kind:strEnum(['character','object']),style:strEnum(['illustrated','volume']),prompt:str,blueprint:blueprintSchema}),12),instances:array(obj({assetName:str,x:num,y:num,z:num,rotY:num}),64),setDesign,script,notes:str});
export function normalizeIR(ir){const copy=structuredClone(ir);copy.actingTimeline=copy.actingTimeline.map(e=>Object.fromEntries(Object.entries(e).filter(([k,v])=>v!==null||k==='dialogue')));return copy;}
export function applyScenePlan(project,sceneId,plan,newId){
 const copy=structuredClone(project),s=copy.scenes.find(s=>s.id===sceneId);if(!s)throw new Error('La escena ya no existe.');
 if(!plan||!Array.isArray(plan.newAssets)||plan.newAssets.length>12||!Array.isArray(plan.instances)||plan.instances.length>64||typeof plan.notes!=='string')throw new Error('Plan de escena inválido.');
 const errors=validateSetDesign(plan.setDesign);if(errors.length)throw new Error(errors.join('\n'));
 for(const a of plan.newAssets){if(!a||typeof a.name!=='string'||!a.name.trim()||a.name.length>60||typeof a.prompt!=='string'||!a.prompt.trim()||a.prompt.length>2000||!['character','object'].includes(a.kind)||!['illustrated','volume'].includes(a.style))throw new Error('Recurso generado inválido.');const issues=validateBlueprint(a.blueprint,a.kind);if(issues.length)throw new Error(issues.join('\n'));if([...copy.characters,...copy.objects].some(b=>b.name.toLowerCase()===a.name.toLowerCase()))throw new Error(`La IA duplicó el nombre ${a.name}.`);(a.kind==='character'?copy.characters:copy.objects).push({id:newId(a.kind),kind:a.kind,name:a.name,prompt:a.prompt,blueprint:a.blueprint,...(a.kind==='character'?{style:a.style}:{})});}
 s.instances=plan.instances.map(i=>{const a=[...copy.characters,...copy.objects].find(a=>a.name===i.assetName);if(!a)throw new Error(`Recurso desconocido: ${i.assetName}.`);return {id:newId('instance'),type:a.kind,assetId:a.id,x:i.x,y:i.y,z:i.z,rotY:i.rotY};});
 s.compiledScript=normalizeIR(plan.script);const problems=validateScript(s.compiledScript,copy,s);if(problems.length)throw new Error(problems.join('\n'));s.title=s.compiledScript.sceneTitle;s.environment=s.compiledScript.environment;s.duration=s.compiledScript.totalDuration;s.setDesign=plan.setDesign;
 const projectErrors=validateProject(copy);if(projectErrors.length)throw new Error(projectErrors.join('\n'));return copy;
}
export function aiContext(project,scene){return {scene:{id:scene.id,title:scene.title,duration:scene.duration,environment:scene.environment},assets:[...project.characters,...project.objects].map(a=>({id:a.id,name:a.name,kind:a.kind,style:a.style||null,prompt:a.prompt})),instances:scene.instances.map(i=>({assetName:[...project.characters,...project.objects].find(a=>a.id===i.assetId)?.name,x:i.x,y:i.y,z:i.z,rotY:i.rotY}))};}
