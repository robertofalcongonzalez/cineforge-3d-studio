import {build} from 'esbuild';
import {execFileSync} from 'node:child_process';
import {mkdir,readFile,writeFile,copyFile,rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {PAGES_FILES,verifyPages} from './scripts/verify-pages.mjs';
await mkdir('dist',{recursive:true});
execFileSync(process.execPath,['node_modules/tailwindcss/lib/cli.js','-i','src/style.css','-o','dist/studio.css','--minify'],{stdio:'inherit'});
await build({entryPoints:['src/app.js'],bundle:true,format:'esm',minify:true,outfile:'dist/studio.js',legalComments:'eof'});
// Only this fixed build-output directory is replaced; never copy the repository.
const root=path.dirname(fileURLToPath(import.meta.url));
const output=path.resolve(root,'dist','pages');
if(path.dirname(output)!==path.join(root,'dist'))throw new Error('Directorio de publicación inválido.');
await rm(output,{recursive:true,force:true});
await mkdir(output,{recursive:true});
for(const relative of PAGES_FILES){
 const target=path.join(output,relative);await mkdir(path.dirname(target),{recursive:true});
 if(relative==='index.html'){
  const html=await readFile(path.join(root,'index.html'),'utf8');
  await writeFile(target,html.replaceAll('./dist/studio.','./studio.'));
 }else if(relative==='.nojekyll')await writeFile(target,'');
 else await copyFile(path.join(root,relative.startsWith('studio.')?'dist/'+relative:relative),target);
}
await verifyPages(output);
// Keep the full editor on its isolated origin; Pages becomes a migration page.
const editor=path.resolve(root,'dist','editor');
if(path.dirname(editor)!==path.join(root,'dist'))throw new Error('Directorio del editor inválido.');
await rm(editor,{recursive:true,force:true});
for(const relative of PAGES_FILES){const target=path.join(editor,relative);await mkdir(path.dirname(target),{recursive:true});await copyFile(path.join(output,relative),target);}
const editorHtml=await readFile(path.join(editor,'index.html'),'utf8');
await writeFile(path.join(editor,'index.html'),editorHtml.replace(/<meta name="google-adsense-account"[^>]*>/g,''));
await writeFile(path.join(output,'index.html'),await readFile(path.join(root,'sites','studio-moved.html'),'utf8'));
await verifyPages(output);
console.log('CineForge: build local en dist/ y publicación verificada en dist/pages/.');
