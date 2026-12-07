import {readdir,readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const skill='.codex/skills/cineforge-director/';
export const SITE_FILES=Object.freeze(['index.html','studio.js','studio.css','ads.txt','privacy.html','fonts/Anton.ttf','fonts/Montserrat.ttf','fonts/OFL-Anton.txt','fonts/OFL-Montserrat.txt',...['SKILL.md','references/script-ir.schema.json','references/example.json','references/visual-program.schema.json','references/scene-plan.schema.json'].map(name=>skill+name)]);
const secret=/(?:\bsk-(?:proj-|ant-)?[A-Za-z0-9_-]{16,}|\bAIza[A-Za-z0-9_-]{30,}|\bgh[pousr]_[A-Za-z0-9]{20,})/;
export async function verifySite(directory){
 const found=[];
 async function walk(relative=''){
  for(const entry of await readdir(path.join(directory,relative),{withFileTypes:true})){
   const name=relative+entry.name;
   if(entry.isDirectory()){
    if(!SITE_FILES.some(file=>file.startsWith(name+'/')))throw new Error('Directorio inesperado en el sitio: '+name);
    await walk(name+'/');
   }else if(entry.isFile())found.push(name);
   else throw new Error('El sitio no admite enlaces simbólicos: '+name);
  }
 }
 await walk();
 if(found.length!==SITE_FILES.length||found.some(file=>!SITE_FILES.includes(file)))throw new Error('El sitio debe contener únicamente HTML, bundles, fuentes, ads.txt, privacidad y los cinco archivos de la skill.');
 for(const file of found){
  const text=await readFile(path.join(directory,file),'utf8');
  if(secret.test(text))throw new Error('Posible credencial en '+file+'; no se publicará.');
  if(/(?:127\.0\.0\.1|localhost|file:\/\/|[A-Za-z]:\\Users\\|\/api\/(?:status|config))/.test(text))throw new Error('Referencia local o backend no publicable en '+file);
 }
 const html=await readFile(path.join(directory,'index.html'),'utf8');
 for(const match of html.matchAll(/(?:src|href)="([^"]+)"/g)){
  const url=match[1];if(/^(?:https?:|data:|#)/.test(url))continue;
  const relative=url==='./'?'index.html':url.replace(/^\.\//,'');
  if(url.startsWith('/')||!SITE_FILES.includes(relative))throw new Error('Ruta de HTML no publicable: '+url);
 }
 return {files:found.sort(),relativePaths:true,localReferences:0,credentialCandidates:0};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
 console.log(JSON.stringify(await verifySite(path.join(root,'dist','site')),null,2));
}
