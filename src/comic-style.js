// Comic/poster finish for a scene: painted backdrop, cel-shaded illustrated
// actors and title text layers. Data only: colors, numbers and plain text.
// Every field is optional at scene level; a scene without `comic` renders as before.
import * as THREE from 'three';
import {COMIC_FONTS} from './comic-contract.js';
export {COMIC_FONTS};

// Fonts ship as same-origin files (CSP default-src 'self'); system fallbacks keep
// rendering if they cannot load.
let fontsPromise=null;
export function loadComicFonts(){
 if(fontsPromise)return fontsPromise;
 if(!globalThis.FontFace||!globalThis.document?.fonts)return fontsPromise=Promise.resolve(false);
 const base=new URL('../fonts/',import.meta.url);
 const faces=[new FontFace('CF Anton',`url(${new URL('Anton.ttf',base)})`),new FontFace('CF Montserrat',`url(${new URL('Montserrat.ttf',base)})`,{weight:'100 900'})];
 return fontsPromise=Promise.all(faces.map(f=>f.load().then(x=>{document.fonts.add(x);return true;}).catch(()=>false))).then(r=>r.every(Boolean));
}
const family=f=>f==='Montserrat'?'"CF Montserrat", "Montserrat", "Arial Black", sans-serif':'"CF Anton", "Anton", Impact, "Arial Narrow", sans-serif';

function rng(seed){let s=(seed||1)>>>0;return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
const mix=(a,b,t)=>'#'+new THREE.Color(a).lerp(new THREE.Color(b),t).getHexString();

function drawBill(c,x,y,w,angle,orange){
 const h=w*.46;c.save();c.translate(x,y);c.rotate(angle);c.lineJoin='round';
 const paper=orange?'#f2a45a':'#8fd39a',deep=orange?'#c66a2c':'#3f9b5f';
 c.fillStyle=paper;c.strokeStyle='#14203a';c.lineWidth=Math.max(1.5,w*.035);c.beginPath();c.roundRect(-w/2,-h/2,w,h,w*.04);c.fill();c.stroke();
 c.strokeStyle=deep;c.lineWidth=Math.max(1,w*.02);c.strokeRect(-w*.42,-h*.36,w*.84,h*.72);
 c.fillStyle=deep;c.beginPath();c.ellipse(0,0,h*.26,h*.3,0,0,Math.PI*2);c.fill();
 c.fillStyle=mix(paper,'#ffffff',.45);c.beginPath();c.ellipse(-w*.03,-h*.05,h*.12,h*.14,0,0,Math.PI*2);c.fill();
 c.font=`700 ${Math.round(h*.24)}px sans-serif`;c.fillStyle='#14203a';c.textAlign='center';c.textBaseline='middle';c.fillText(orange?'100':'$',-w*.33,-h*.2);c.fillText(orange?'100':'$',w*.33,h*.2);
 c.restore();
}
function drawBolt(c,x,y,len,color,r){
 const pts=[[0,0]];let px=0,py=0;for(let i=0;i<5;i++){px+=(i%2?1:-1)*len*.16*(.6+r()*.6);py+=len/5;pts.push([px,py]);}
 for(const [w,col,blur] of [[len*.09,color,len*.25],[len*.035,'#fffbe0',0]]){c.save();c.translate(x,y);c.strokeStyle=col;c.lineWidth=w;c.lineJoin='miter';c.lineCap='round';c.shadowColor=color;c.shadowBlur=blur;c.beginPath();pts.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.stroke();c.restore();}
}
function star(c,x,y,r,color){c.save();c.fillStyle=color;c.shadowColor=color;c.shadowBlur=r*2.5;c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,rr=i%2?r*.28:r;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}c.closePath();c.fill();c.restore();}

export function paintBackdrop(b,width,height){
 const W=Math.round(width),H=Math.round(height),canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const c=canvas.getContext('2d'),r=rng(b.seed??7);
 const top=b.top||'#0a0f2c',bottom=b.bottom||'#0b1d3a',gl=b.glowLeft||'#19d3c5',gr=b.glowRight||'#8a3ff0';
 const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,top);g.addColorStop(1,bottom);c.fillStyle=g;c.fillRect(0,0,W,H);
 for(const [x,col] of [[W*.05,gl],[W*.95,gr]]){const rg=c.createRadialGradient(x,H*.55,0,x,H*.55,W*.85);rg.addColorStop(0,col+'cc');rg.addColorStop(.45,col+'44');rg.addColorStop(1,col+'00');c.fillStyle=rg;c.fillRect(0,0,W,H);}
 const side=b.billsSide||'left',band=x=>side==='both'?x:side==='left'?x*.5:.5+x*.5;
 for(let i=0;i<(b.streaks??0);i++){const x=band(r())*W,y=r()*H*.8,l=H*(.05+r()*.12);const lg=c.createLinearGradient(x,y,x,y+l);lg.addColorStop(0,gl+'00');lg.addColorStop(1,gl+'cc');c.strokeStyle=lg;c.lineWidth=Math.max(1,W*.002);c.beginPath();c.moveTo(x,y);c.lineTo(x,y+l);c.stroke();}
 for(let i=0;i<(b.sparkles??0);i++){const x=r()*W,y=r()*H*.85,s=W*(.002+r()*.006),pal=['#ffffff','#ffe066',gl,gr,'#ff7ad9'];const col=pal[Math.floor(r()*pal.length)];if(r()<.25)star(c,x,y,s*2.2,col);else{c.fillStyle=col;c.globalAlpha=.55+r()*.45;c.beginPath();c.arc(x,y,s,0,Math.PI*2);c.fill();c.globalAlpha=1;}}
 for(let i=0;i<(b.bills??0);i++){const x=band(r())*W,y=H*(.25+r()*.7),w=W*(.07+r()*.08);drawBill(c,x,y,w,(r()-.5)*1.6,r()<.18);}
 for(let i=0;i<(b.bolts??0);i++){const x=W*(.62+r()*.33),y=H*(.18+r()*.4);drawBolt(c,x,y,H*(.07+r()*.06),b.boltColor||'#ffd84a',r);}
 const tex=new THREE.CanvasTexture(canvas);tex.encoding=THREE.sRGBEncoding;return tex;
}

// Cel shading over an illustrated actor canvas. Works on the silhouette so it
// applies to any drawing program: hard shadow band away from the light, a thin
// rim on the lit side and a heavier outer contour.
export function toonPass(canvas,t,work){
 const W=canvas.width,H=canvas.height,dir=t.light==='right'?1:-1,px=W/1.875;
 if(!work.a){work.a=document.createElement('canvas');work.b=document.createElement('canvas');for(const k of ['a','b']){work[k].width=W;work[k].height=H;}}
 const a=work.a.getContext('2d'),b=work.b.getContext('2d'),c=canvas.getContext('2d');
 const band=(color,shift,strength,op)=>{
  if(!strength)return;
  a.globalCompositeOperation='source-over';a.clearRect(0,0,W,H);a.drawImage(canvas,0,0);a.globalCompositeOperation='source-in';a.fillStyle=color;a.fillRect(0,0,W,H);
  a.globalCompositeOperation='destination-out';a.drawImage(canvas,shift[0],shift[1]);
  c.save();c.globalCompositeOperation=op;c.globalAlpha=strength;c.drawImage(work.a,0,0);c.restore();
 };
 band(t.shadowColor||'#1c1240',[dir*px*.055,-px*.03],t.shadowStrength??.42,'source-atop');
 band(t.rimColor||'#7ff7ff',[-dir*px*.018,px*.01],t.rimStrength??.55,'source-atop');
 const o=Math.round((t.outline??.012)*px);
 if(o>0){
  b.globalCompositeOperation='source-over';b.clearRect(0,0,W,H);
  for(let i=0;i<12;i++){const ang=i*Math.PI/6;b.drawImage(canvas,Math.cos(ang)*o,Math.sin(ang)*o);}
  b.globalCompositeOperation='source-in';b.fillStyle=t.ink||'#120e24';b.fillRect(0,0,W,H);
  c.save();c.globalCompositeOperation='destination-over';c.drawImage(work.b,0,0);c.restore();
 }
}

function drawText(c,t,W,H){
 const font=t.font||'Anton',weight=t.weight??(font==='Anton'?400:800);let size=t.size*H;
 c.save();c.textBaseline='alphabetic';c.lineJoin='round';
 const setFont=()=>{c.font=`${weight} ${size}px ${family(font)}`;if('letterSpacing' in c)c.letterSpacing=`${(t.tracking??0)*size}px`;};setFont();
 // Keep every title inside the frame (with room for its outline).
 const fit=W*.94/(c.measureText(t.text).width+size*(t.strokeWidth??.1));if(fit<1){size*=fit;setFont();}
 const width=c.measureText(t.text).width,align=t.align||'center';
 let x=t.x*W;if(align==='center')x-=width/2;else if(align==='right')x-=width;
 const y=t.y*H+size*.35;c.textAlign='left';
 const stroke=t.stroke||'#0a0a1a',sw=(t.strokeWidth??.1)*size,ex=(t.extrude??0)*size;
 if(t.glow){c.save();c.shadowColor=t.glow;c.shadowBlur=size*.35;c.fillStyle=t.glow;c.fillText(t.text,x,y+ex);c.restore();}
 for(let i=Math.ceil(ex);i>0;i-=Math.max(1,ex/8)){c.lineWidth=sw;c.strokeStyle=stroke;c.fillStyle=stroke;c.strokeText(t.text,x,y+i);c.fillText(t.text,x,y+i);}
 if(sw){c.lineWidth=sw;c.strokeStyle=stroke;c.strokeText(t.text,x,y);}
 const m=c.measureText(t.text),top=y-(m.actualBoundingBoxAscent||size*.8),bottom=y+(m.actualBoundingBoxDescent||0);
 const g=c.createLinearGradient(0,top,0,bottom);g.addColorStop(0,t.fill);g.addColorStop(1,t.fillTo||t.fill);c.fillStyle=g;c.fillText(t.text,x,y);
 // A soft top highlight gives the bevelled poster lettering.
 c.save();c.beginPath();c.rect(0,top,W,(bottom-top)*.42);c.clip();c.globalAlpha=.28;c.fillStyle='#ffffff';c.fillText(t.text,x,y);c.restore();
 c.restore();
}

// Screen-space layer drawn after the 3D render so PNG/WebM exports include it.
export class ComicOverlay{
 constructor(){
  this.canvas=document.createElement('canvas');this.ctx=this.canvas.getContext('2d');
  this.texture=new THREE.CanvasTexture(this.canvas);this.texture.encoding=THREE.sRGBEncoding;
  this.scene=new THREE.Scene();this.camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:this.texture,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));this.scene.add(this.mesh);
  this.texts=[];this.key='';
 }
 configure(texts){this.texts=texts||[];this.key='';loadComicFonts().then(()=>{this.key='';this.onReady?.();});}
 draw(width,height,time){
  const visible=this.texts.filter(t=>(t.start??0)<=time&&(t.end===undefined||time<t.end));
  const key=[width,height,visible.length,...visible.map(t=>t.text)].join('|');if(key===this.key)return visible.length>0;this.key=key;
  if(this.canvas.width!==width||this.canvas.height!==height){this.canvas.width=width;this.canvas.height=height;}
  this.ctx.clearRect(0,0,width,height);for(const t of visible)drawText(this.ctx,t,width,height);this.texture.needsUpdate=true;return visible.length>0;
 }
 render(renderer,time){
  if(!this.texts.length)return;const size=renderer.getDrawingBufferSize(new THREE.Vector2());
  if(!this.draw(size.x,size.y,time))return;
  const auto=renderer.autoClear;renderer.autoClear=false;renderer.setRenderTarget(null);renderer.render(this.scene,this.camera);renderer.autoClear=auto;
 }
 dispose(){this.texture.dispose();this.mesh.geometry.dispose();this.mesh.material.dispose();}
}
