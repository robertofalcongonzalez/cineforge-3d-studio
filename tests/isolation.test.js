import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {AIClient,AI_STORAGE} from '../src/ai-client.js';
import {LEGACY_ORIGIN,STUDIO_URL} from '../src/deployment.js';

test('el origen publicitario nunca recupera ni guarda claves BYOK',async()=>{
 let reads=0,writes=0,removed='';
 const storage={getItem(){reads++;return '{}';},setItem(){writes++;},removeItem(key){removed=key;}};
 const client=new AIClient({storage,origin:LEGACY_ORIGIN});
 assert.equal(removed,AI_STORAGE);assert.equal(reads,0);assert.equal(client.status.configured,false);
 await assert.rejects(()=>client.configure({}),/estudio aislado/);
 assert.equal(writes,0);assert.notEqual(new URL(STUDIO_URL).origin,LEGACY_ORIGIN);
});

test('la publicidad queda bloqueada si no se puede confirmar el borrado de claves antiguas',async()=>{
 const script=await readFile(new URL('../sites/adsense-root/storage-cleanup.js',import.meta.url),'utf8');
 for(const mode of ['ok','blocked','retained']){
  let value='private-fixture';
  const context={window:{},localStorage:{removeItem(){if(mode==='blocked')throw Error('blocked');if(mode==='ok')value=null;},getItem(){return value;}}};
  vm.runInNewContext(script,context);
  assert.equal(context.window.cineforgeStorageClean,mode==='ok');
 }
});

test('el cargador no contacta con Google si la limpieza no se ha confirmado',async()=>{
 const script=await readFile(new URL('../sites/adsense-root/adsense.js',import.meta.url),'utf8');
 for(const clean of [undefined,false]){
  let accesses=0;
  const context={window:{cineforgeStorageClean:clean},document:{querySelector(){return null;},head:{append(){accesses++;}}}};
  vm.runInNewContext(script,context);assert.equal(accesses,0);
 }
 let appends=0;
 vm.runInNewContext(script,{window:{cineforgeStorageClean:true},document:{querySelector(){return null;},documentElement:{dataset:{adsenseReady:'false'}},head:{append(){appends++;}}}});
 assert.equal(appends,0);
 for(const hasSlot of [false,true]){
  let loaded;const slot=hasSlot?{}:null,ad={hidden:true};
  const context={window:{cineforgeStorageClean:true,location:{pathname:'/'}},MutationObserver:class{observe(){}},document:{
   documentElement:{dataset:{adsenseReady:'true'}},
   querySelector(selector){return selector==='.adsbygoogle'?slot:selector==='.advertisement'?ad:null;},
   createElement(){return {};},head:{append(script){loaded=script;}}
  }};
  vm.runInNewContext(script,context);
  assert.equal(loaded.src,'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4434840104092492');
  loaded.onload();assert.equal(context.window.adsbygoogle?.length||0,hasSlot?1:0);
  if(hasSlot)assert.equal(ad.hidden,false);
 }
 const index=await readFile(new URL('../sites/adsense-root/index.html',import.meta.url),'utf8');
 assert.ok(index.indexOf('storage-cleanup.js')<index.indexOf('adsense.js'));
 assert.ok(!index.includes('src="https://pagead2.'));
 const editor=await readFile(new URL('../index.html',import.meta.url),'utf8');
 assert.ok(editor.includes("script-src 'self'"));assert.ok(!editor.includes('adsense'));assert.ok(!editor.includes('adsbygoogle'));
});

test('los anuncios solo pueden cargarse en la homepage y quedan apagados por defecto',async()=>{
 const script=await readFile(new URL('../sites/adsense-root/adsense.js',import.meta.url),'utf8');
 for(const pathname of ['/privacy.html','/terms.html','/contact.html','/editor/','/projects/']){
  let appends=0;
  vm.runInNewContext(script,{window:{cineforgeStorageClean:true,location:{pathname}},document:{querySelector(){return null;},documentElement:{dataset:{adsenseReady:'true'}},head:{append(){appends++;}}}});
  assert.equal(appends,0,pathname);
 }
 const home=await readFile(new URL('../sites/adsense-root/index.html',import.meta.url),'utf8');
 assert.ok(home.includes('data-adsense-ready="false"'));
 for(const file of ['privacy.html','terms.html','contact.html']){
  const html=await readFile(new URL('../sites/adsense-root/'+file,import.meta.url),'utf8');
  assert.ok(!html.includes('src="./adsense.js"'),file);
 }
});
