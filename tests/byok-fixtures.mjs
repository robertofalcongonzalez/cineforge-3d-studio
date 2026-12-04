import {characterBlueprint,objectBlueprint,scenePlan} from './ai-fixtures.mjs';
export function resultFor(kind,context){
 if(kind==='test')return {ok:true,notes:'Conexión simulada'};
 if(kind!=='scene')return {blueprint:kind==='character'?characterBlueprint():objectBlueprint(),notes:'Recurso simulado'};
 const result=scenePlan(context);
 result.script.actingTimeline=result.script.actingTimeline.map(a=>({dialogue:null,prop:null,target:null,count:null,intensity:null,to:null,...a}));
 return result;
}
export function envelope(provider,result){
 const text=JSON.stringify(result);
 if(provider==='openai')return {status:'completed',output:[{content:[{type:'output_text',text}]}],usage:{input_tokens:3,output_tokens:5,total_tokens:8}};
 if(provider==='gemini')return {candidates:[{finishReason:'STOP',content:{parts:[{text}]}}],usageMetadata:{promptTokenCount:3,candidatesTokenCount:5,totalTokenCount:8}};
 return {stop_reason:'end_turn',content:[{type:'text',text}],usage:{input_tokens:3,output_tokens:5}};
}
