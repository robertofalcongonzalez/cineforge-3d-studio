// Structural checks for the Structured Outputs subset used by CineForge.
// Runs before the network call; it does not claim to replace OpenAI's validator.
export function assertResponseSchema(schema){
 if(schema?.type!=='object'||schema.anyOf)throw new Error('Esquema de respuesta: la raíz debe ser un objeto.');
 function check(s,path){
  const fail=reason=>{throw new Error(`Esquema de respuesta inválido en ${path}: ${reason}`);};
  if(!s||typeof s!=='object'||Array.isArray(s))fail('se requiere un esquema objeto.');
  if(s.anyOf){if(!Array.isArray(s.anyOf)||s.anyOf.length<2)fail('anyOf necesita al menos dos ramas.');s.anyOf.forEach((branch,i)=>check(branch,`${path}.anyOf[${i}]`));return;}
  if(!['object','array','string','number','integer','boolean','null'].includes(s.type))fail('falta un type explícito compatible.');
  if(s.oneOf||s.allOf||s.not||Object.hasOwn(s,'const'))fail('usa tipos explícitos y enum para las restricciones de esta API.');
  if(s.enum){if(!Array.isArray(s.enum)||!s.enum.length)fail('enum vacío.');for(const value of s.enum){const matches=s.type==='integer'?Number.isInteger(value):s.type==='number'?typeof value==='number'&&Number.isFinite(value):s.type==='null'?value===null:typeof value===s.type;if(!matches)fail('enum no coincide con type.');}}
  if(s.type==='object'){
   if(!s.properties||typeof s.properties!=='object'||Array.isArray(s.properties)||s.additionalProperties!==false)fail('el objeto debe declarar properties y additionalProperties:false.');
   const names=Object.keys(s.properties);if(!Array.isArray(s.required)||new Set(s.required).size!==s.required.length||s.required.length!==names.length||!names.every(k=>s.required.includes(k)))fail('todos los campos deben estar en required.');
   for(const [name,value] of Object.entries(s.properties))check(value,`${path}.properties.${name}`);
  }
  if(s.type==='array'){if(!s.items)fail('el array necesita items.');check(s.items,`${path}.items`);}
 }
 check(schema,'$');return schema;
}

// Apply the full original contract before any result can alter a project.
export function assertResponseValue(schema,value,path='$'){
 const fail=()=>{throw new Error(`Respuesta JSON inválida en ${path}. No se aplicó ningún cambio.`);};
 if(schema.anyOf){for(const branch of schema.anyOf){try{assertResponseValue(branch,value,path);return value;}catch{}}fail();}
 const type=schema.type,valid=type==='null'?value===null:type==='array'?Array.isArray(value):type==='object'?value!==null&&typeof value==='object'&&!Array.isArray(value):type==='integer'?Number.isInteger(value):type==='number'?typeof value==='number'&&Number.isFinite(value):typeof value===type;
 if(!valid||schema.enum&&!schema.enum.includes(value))fail();
 if(type==='object'){
  if(schema.required?.some(k=>!Object.hasOwn(value,k))||schema.additionalProperties===false&&Object.keys(value).some(k=>!Object.hasOwn(schema.properties,k)))fail();
  for(const [k,v] of Object.entries(value))if(schema.properties[k])assertResponseValue(schema.properties[k],v,path+'.'+k);
 }
 if(type==='array'){if(schema.minItems!==undefined&&value.length<schema.minItems||schema.maxItems!==undefined&&value.length>schema.maxItems)fail();value.forEach((v,i)=>assertResponseValue(schema.items,v,path+'['+i+']'));}
 if(type==='number'||type==='integer')if(schema.minimum!==undefined&&value<schema.minimum||schema.maximum!==undefined&&value>schema.maximum)fail();
 if(type==='string'&&schema.pattern&&!new RegExp(schema.pattern).test(value))fail();
 return value;
}
