import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {PAGES_FILES,verifyPages} from '../scripts/verify-pages.mjs';
async function fixture(t){
 const directory=await mkdtemp(path.join(tmpdir(),'cineforge-pages-'));
 t.after(()=>rm(directory,{recursive:true,force:true}));
 for(const file of PAGES_FILES){await mkdir(path.dirname(path.join(directory,file)),{recursive:true});await writeFile(path.join(directory,file),'');}
 await writeFile(path.join(directory,'index.html'),'<a href="./">Inicio</a><link href="./studio.css"><script src="./studio.js"></script>');
 return directory;
}
test('Pages permite solo archivos públicos conocidos y rutas relativas a cualquier subcarpeta',async t=>{
 const dir=await fixture(t),report=await verifyPages(dir);assert.equal(report.files.length,PAGES_FILES.length);assert.equal(report.relativePaths,true);
 await writeFile(path.join(dir,'index.html'),'<script src="/studio.js"></script>');await assert.rejects(()=>verifyPages(dir),/Ruta de HTML/);
});
test('Pages impide publicar archivos de configuración o un artefacto incompleto',async t=>{
 const dir=await fixture(t);await writeFile(path.join(dir,'.env.local'),'fixture');await assert.rejects(()=>verifyPages(dir),/únicamente/);
 await rm(path.join(dir,'.env.local'));await rm(path.join(dir,'studio.js'));await assert.rejects(()=>verifyPages(dir),/únicamente/);
});
test('Pages rechaza referencias al backend, rutas de equipo y posibles claves en bundles',async t=>{
 const dir=await fixture(t);
 for(const value of ['http://127.0.0.1:5192','http://localhost:5192','/api/generate','C:\\Users\\fixture','sk-'+ 'x'.repeat(32),'AIza'+'x'.repeat(34)]){
  await writeFile(path.join(dir,'studio.js'),value);await assert.rejects(()=>verifyPages(dir));
 }
});
