// Optional local preview only. Production is a static site with direct BYOK calls.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
const ROOT=path.dirname(fileURLToPath(import.meta.url));
export function createStudioServer({root=ROOT}={}){
 return http.createServer(async(req,res)=>{
  const send=(status,text)=>{res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8','X-Content-Type-Options':'nosniff'});res.end(text);};
  if(!['GET','HEAD'].includes(req.method)){send(405,'Solo vista estática. La IA usa tu clave directamente.');return;}
  try{
   const route=new URL(req.url,'http://localhost').pathname;
   const relative=route==='/'?'index.html':decodeURIComponent(route).slice(1);
   const allowed=relative==='index.html'||/^dist\/[a-zA-Z0-9._-]+\.(js|css)$/.test(relative)||/^\.codex\/skills\/cineforge-director\/(SKILL\.md|references\/[a-zA-Z0-9._-]+\.json)$/.test(relative);
   if(!allowed){send(404,'Archivo no disponible.');return;}
   const data=await readFile(path.join(root,relative));
   const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.md':'text/plain'}[path.extname(relative)];
   res.writeHead(200,{'Content-Type':mime+'; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'});res.end(req.method==='HEAD'?undefined:data);
  }catch{send(404,'Archivo no disponible.');}
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){const port=Number(process.env.PORT||5192);createStudioServer().listen(port,'127.0.0.1',()=>console.log(`CineForge estático: http://127.0.0.1:${port}`));}
