import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {SITE_FILES,verifySite} from '../scripts/verify-site.mjs';
async function fixture(t){
 const directory=await mkdtemp(path.join(tmpdir(),'cineforge-site-'));
 t.after(()=>rm(directory,{recursive:true,force:true}));
 for(const file of SITE_FILES){await mkdir(path.dirname(path.join(directory,file)),{recursive:true});await writeFile(path.join(directory,file),'');}
 await writeFile(path.join(directory,'index.html'),'<a href="./">Inicio</a><link href="./studio.css"><script src="./studio.js"></script>');
 return directory;
}
test('El sitio permite solo archivos públicos conocidos y rutas relativas a cualquier subcarpeta',async t=>{
 const dir=await fixture(t),report=await verifySite(dir);assert.equal(report.files.length,SITE_FILES.length);assert.equal(report.relativePaths,true);
 await writeFile(path.join(dir,'index.html'),'<script src="/studio.js"></script>');await assert.rejects(()=>verifySite(dir),/Ruta de HTML/);
});
test('El sitio impide publicar archivos de configuración o un artefacto incompleto',async t=>{
 const dir=await fixture(t);await writeFile(path.join(dir,'.env.local'),'fixture');await assert.rejects(()=>verifySite(dir),/únicamente/);
 await rm(path.join(dir,'.env.local'));await rm(path.join(dir,'studio.js'));await assert.rejects(()=>verifySite(dir),/únicamente/);
});
test('El sitio rechaza rutas de equipo y posibles claves en bundles',async t=>{
 const dir=await fixture(t);
 for(const value of ['http://127.0.0.1:5192','http://localhost:5192','C:\\Users\\fixture','sk-'+ 'x'.repeat(32),'AIza'+'x'.repeat(34)]){
  await writeFile(path.join(dir,'studio.js'),value);await assert.rejects(()=>verifySite(dir));
 }
});
