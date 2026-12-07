import {build} from 'esbuild';
import {execFileSync} from 'node:child_process';
import {mkdir,readFile,writeFile,copyFile,rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {SITE_FILES,verifySite} from './scripts/verify-site.mjs';
const root=path.dirname(fileURLToPath(import.meta.url));
await mkdir('dist',{recursive:true});
// CINEFORGE_RAW_CSS=1 skips Tailwind (offline checks only; CI always compiles it).
if(process.env.CINEFORGE_RAW_CSS==='1')await copyFile('src/style.css','dist/studio.css');
else execFileSync(process.execPath,['node_modules/tailwindcss/lib/cli.js','-i','src/style.css','-o','dist/studio.css','--minify'],{stdio:'inherit'});
// Local preview bundle: browser-only BYOK, no ads.
await build({entryPoints:['src/app.js'],bundle:true,format:'esm',minify:true,outfile:'dist/studio.js',legalComments:'eof',define:{__CINEFORGE_CLOUD__:'false'}});
// Hosted studio (S3 + CloudFront): keys on the server, Google sign-in, side ad rails.
const site=path.resolve(root,'dist','site');
if(path.dirname(site)!==path.join(root,'dist'))throw new Error('Directorio de publicación inválido.');
await rm(site,{recursive:true,force:true});await mkdir(site,{recursive:true});
await build({entryPoints:['src/app.js'],bundle:true,format:'esm',minify:true,outfile:path.join(site,'studio.js'),legalComments:'eof',define:{__CINEFORGE_CLOUD__:'true'}});
const ADS="https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.gstatic.com https://*.adtrafficquality.google https://fundingchoicesmessages.google.com";
const CSP=`default-src 'self'; script-src 'self' ${ADS}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; connect-src 'self' ${ADS}; frame-src ${ADS}; media-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'`;
for(const relative of SITE_FILES){
 const target=path.join(site,relative);await mkdir(path.dirname(target),{recursive:true});
 if(relative==='index.html'){
  let html=(await readFile(path.join(root,'index.html'),'utf8')).replaceAll('./dist/studio.','./studio.');
  html=html.replace(/<meta http-equiv="Content-Security-Policy" content="[^"]*">/,`<meta http-equiv="Content-Security-Policy" content="${CSP}">`).replace(/<meta name="referrer" content="no-referrer">/,'<meta name="referrer" content="strict-origin-when-cross-origin">');
  await writeFile(target,html);
 }else if(relative==='studio.js')continue;
 else if(relative==='studio.css')await copyFile(path.join(root,'dist/studio.css'),target);
 else await copyFile(path.join(root,relative.startsWith('privacy')||relative==='ads.txt'?'sites/hosted/'+relative:relative),target);
}
await verifySite(site);
// Backend: one ESM file for Lambda (AWS SDK v3 comes with the Node 22 runtime).
await build({entryPoints:['backend/handler.mjs'],bundle:true,platform:'node',target:'node22',format:'esm',outfile:'dist/backend/index.mjs',external:['@aws-sdk/*'],legalComments:'none'});
console.log('CineForge: preview en dist/, estudio publicable en dist/site/, backend en dist/backend/.');
