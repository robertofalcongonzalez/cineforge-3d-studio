import test from 'node:test';
import assert from 'node:assert/strict';
import {PART_LIMITS,validateParts,validateBlueprint,validateSetDesign} from '../src/visual-program.js';
import {blueprintSchema,sceneResponseSchema} from '../src/ai-contract.js';
import {part,tableBlueprint,setDesign} from './ai-fixtures.mjs';

test('AI contracts share exact numeric vector limits with the renderer validator',()=>{
 for(const schema of [blueprintSchema,sceneResponseSchema.properties.setDesign,sceneResponseSchema.properties.newAssets.items.properties.blueprint]){
  const properties=schema.properties.parts.items.properties;
  for(const field of ['position','size','rotation']){const s=properties[field];assert.equal(s.minItems,3);assert.equal(s.maxItems,3);assert.deepEqual([s.items.minimum,s.items.maximum],PART_LIMITS[field]);}
 }
 const original=part('box',[0,0,0],[1,1,1],'#82512f');
 for(const field of ['position','size','rotation']){const [min,max]=PART_LIMITS[field];for(const value of [min,max]){const p=structuredClone(original);p[field]=[value,value,value];assert.deepEqual(validateParts([p]),[]);}for(const value of [min-.001,max+.001,NaN,Infinity,'0',null]){const p=structuredClone(original);p[field][2]=value;assert.match(validateParts([p]).join(' '),new RegExp(field+'\\[2\\]'));}}
});
test('Pieces 11/12 report exact fields instead of a generic rejection; invalid geometry is never altered',()=>{
 const parts=Array.from({length:12},()=>part('box',[0,0,0],[1,1,1],'#82512f'));parts[10].size[2]=.002;parts[11].rotation[0]=90;const before=JSON.stringify(parts),errors=validateParts(parts);
 assert.equal(errors.length,2);assert.match(errors[0],/Pieza visual 11 inválida: size\[2\].*0.005.*recibido: 0.002/);assert.match(errors[1],/Pieza visual 12 inválida: rotation\[0\].*recibido: 90/);assert.equal(JSON.stringify(parts),before);
});
test('Malformed parts give validation errors without crashing object, character or set validation',()=>{
 for(const parts of [null,{},[null],[false],[{}]]){for(const kind of ['object','character']){const b={...tableBlueprint(),kind,parts};assert.ok(validateBlueprint(b,kind).length);}assert.ok(validateSetDesign({...setDesign(),parts}).length);}
});
test('Brown wooden table has volumetric top and four distinct legs, with no duplicate base table',()=>{
 const table=tableBlueprint();assert.deepEqual(validateBlueprint(table,'object'),[]);assert.equal(table.baseProp,'custom');assert.equal(table.parts.length,5);assert.equal(new Set(table.parts.slice(1).map(p=>[p.position[0],p.position[2]].join(','))).size,4);assert.ok(table.parts.every(p=>p.anchor==='root'&&p.finish==='painted'&&p.size.every(v=>v>0)));
});
