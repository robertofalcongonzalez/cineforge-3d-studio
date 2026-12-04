export function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);}
export const saveJSON=(data,name)=>download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),name);
// ZIP "store" format: no dependencies, executable code or remote upload.
export function zipFiles(files){
 const encoder=new TextEncoder(),parts=[],central=[];let offset=0;
 const crc=bytes=>{let c=0xffffffff;for(const b of bytes){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;};
 const block=(size,values)=>{const a=new Uint8Array(size),v=new DataView(a.buffer);for(const [off,value,len] of values)v[len===2?'setUint16':'setUint32'](off,value,true);return a;};
 for(const [path,content] of Object.entries(files)){const name=encoder.encode(path),data=encoder.encode(content),checksum=crc(data),local=block(30,[[0,0x04034b50,4],[4,20,2],[6,0x800,2],[14,checksum,4],[18,data.length,4],[22,data.length,4],[26,name.length,2]]);parts.push(local,name,data);
  central.push(block(46,[[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0x800,2],[16,checksum,4],[20,data.length,4],[24,data.length,4],[28,name.length,2],[42,offset,4]]),name);offset+=30+name.length+data.length;
 }
 const size=central.reduce((n,a)=>n+a.length,0),count=Object.keys(files).length;return new Blob([...parts,...central,block(22,[[0,0x06054b50,4],[8,count,2],[10,count,2],[12,size,4],[16,offset,4]])],{type:'application/zip'});
}
export function compositeFrame(engine){
 const source=engine.renderer.domElement,portrait=source.height>source.width,canvas=document.createElement('canvas');canvas.width=portrait?720:1280;canvas.height=portrait?1280:720;const c=canvas.getContext('2d');c.drawImage(source,0,0,canvas.width,canvas.height);
 const spoken=engine.previewing?[]:engine.debug?.spoken||[];if(spoken.length){const font=portrait?30:27;c.font=`600 ${font}px Arial`;c.textAlign='center';c.lineJoin='round';const lines=[];for(const {text} of spoken){let line='';for(const word of text.split(/\s+/)){if(c.measureText(line+' '+word).width>canvas.width*.8&&line){lines.push(line);line=word;}else line+=(line?' ':'')+word;}if(line)lines.push(line);}const y=canvas.height*.89-(lines.length-1)*font*1.3;c.lineWidth=6;c.strokeStyle='#15303a';c.fillStyle='#fff6df';lines.forEach((line,i)=>{c.strokeText(line,canvas.width/2,y+i*font*1.3);c.fillText(line,canvas.width/2,y+i*font*1.3);});}
 return canvas;
}
export async function recordScene(engine,onProgress,isCancelled){
 if(!globalThis.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)throw new Error('Este navegador no admite grabación WebM. Usa Edge/Chrome o exporta PNG.');
 const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));if(!mime)throw new Error('No hay codificador WebM disponible.');
 const oldTime=engine.time,oldMode=engine.mode;engine.playing=false;engine.setMode('director');engine.seek(0);const output=compositeFrame(engine),ctx=output.getContext('2d'),stream=output.captureStream(30),chunks=[],recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:7000000});let cancelled=false;
 const done=new Promise((resolve,reject)=>{recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onstop=resolve;recorder.onerror=e=>reject(e.error||new Error('Falló el codificador de vídeo.'));});
 try{recorder.start(500);const start=performance.now();await new Promise(resolve=>{const tick=now=>{const t=Math.min(engine.duration,(now-start)/1000);engine.evaluateSceneAtTime(t);ctx.drawImage(compositeFrame(engine),0,0);onProgress(t);cancelled=isCancelled();if(cancelled||t>=engine.duration){resolve();return;}requestAnimationFrame(tick);};requestAnimationFrame(tick);});recorder.stop();await done;return cancelled?null:new Blob(chunks,{type:'video/webm'});}
 finally{if(recorder.state!=='inactive')recorder.stop();stream.getTracks().forEach(t=>t.stop());engine.setMode(oldMode);engine.seek(oldTime);}
}
