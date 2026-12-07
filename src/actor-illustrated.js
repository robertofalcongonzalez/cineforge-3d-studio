// Adapted from the approved Lucas/Pedro puppet in short-ia-sede/actor.js.
import * as THREE from 'three';
import {bodyPoint,propGrip} from './acting.js';
import {drawProgramParts} from './program-renderer.js';
import {toonPass} from './comic-style.js';

export function createActor(name,scene,appearance={}){
  const lucas=(appearance.template||name)==='Lucas',root=new THREE.Group();scene.add(root);
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=1120;const c=canvas.getContext('2d');
  const glow=appearance.glowColor?document.createElement('canvas'):null;if(glow){glow.width=canvas.width;glow.height=canvas.height;}
  const toon=appearance.toon||null,comicFace=!!toon&&toon.face!=='puppet',toonWork={};
  const tex=new THREE.CanvasTexture(canvas);tex.encoding=THREE.sRGBEncoding;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1.875,2.734375),new THREE.MeshBasicMaterial({map:tex,alphaTest:.03,side:THREE.DoubleSide,toneMapped:false}));mesh.position.y=1.3671875;mesh.castShadow=true;root.add(mesh);
  const ink=appearance.ink||'#27242d';const base=new THREE.Color(appearance.armor&&!appearance.generated?'#87939b':appearance.color||(lucas?'#3da99e':'#9468b1'));const shade=n=>'#'+base.clone().multiplyScalar(n).getHexString();
  const fingertip=new THREE.Mesh(new THREE.CircleGeometry(.024,12),new THREE.MeshBasicMaterial({color:ink,side:THREE.DoubleSide}));root.add(fingertip);
  function line(points,w=.026,color=ink){c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.strokeStyle=color;c.lineWidth=w;c.stroke();}
  function ellipse(x,y,rx,ry,fill,stroke=true,w=.025){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=ink;c.lineWidth=w;c.stroke();}}
  function draw(t,{talking=false,surprise=false,skeptic=false,typing=false,gesture=false,deadpan=false,seated=false,holdingPhone=false,holdingCup=false,pose={}}={}){
    const p={body:0,shift:0,lift:0,head:0,gaze:deadpan?0:lucas?-.035:.035,brow:0,surprise:surprise?1:0,palm:gesture?1:0,point:0,handL:[-.30,.85],handR:[.25,.86],phone:[.10,1.16],phoneAngle:0,cup:[.18,1.08],cupAngle:0,swipe:0,blink:0,...pose};
    const mouth=talking?Math.floor(t*12)%4:0,nod=talking?Math.sin(t*6)*.012:0,hand=typing?Math.floor(t*10)%2:0,shocked=p.surprise>.45;
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,768,1120);c.setTransform(409.6,0,0,-409.6,384,1120);c.lineCap=c.lineJoin='round';
    const parts=appearance.parts||[],drawAt=(anchor,x,y,front=true,angle=0)=>{c.save();c.translate(x,y);c.rotate(angle);drawProgramParts(c,parts,anchor,front);c.restore();};drawAt('root',0,0,false);
    const stride=p.stride||0,ll=p.legLiftL||0,lr=p.legLiftR||0;
    if(appearance.cape){c.fillStyle=appearance.capeColor||'#7c485b';c.beginPath();c.moveTo(-.22,1.36);c.lineTo(-.48,.58);c.lineTo(.34,.58);c.lineTo(.22,1.36);c.fill();}
    if(seated){line([[-.13,.72],[-.28,.40],[-.10,.06],[-.18,.025]]);line([[.13,.72],[.33,.40],[.27,.06],[.36,.025]]);}else{line([[-.13,.72],[-.17+stride*.5,.37+ll*.4],[-.22+stride,.025+ll],[-.30+stride,.02+ll]]);line([[.13,.72],[.19-stride*.5,.37+lr*.4],[.22-stride,.025+lr],[.30-stride,.02+lr]]);}
    c.save();c.translate(p.shift,p.lift+.72);c.rotate(p.body);c.translate(0,-.72);drawAt('torso',0,1.02,false);
    const g=c.createLinearGradient(-.3,0,.3,0);g.addColorStop(0,shade(.78));g.addColorStop(.5,shade(1.08));g.addColorStop(1,shade(.72));
    c.fillStyle=g;c.strokeStyle=ink;c.lineWidth=.029;c.beginPath();c.moveTo(-.22,1.32);c.quadraticCurveTo(-.31,1.12,-.28,.78);c.quadraticCurveTo(0,.66,.28,.78);c.lineTo(.27,1.28);c.quadraticCurveTo(0,1.42,-.22,1.32);c.fill();c.stroke();
    if(comicFace){const d=toon.light==='right'?-1:1;c.save();c.clip();c.fillStyle=toon.shadowColor||'#20134a';c.globalAlpha=.35;c.beginPath();c.ellipse(d*.34,1.0,.2,.5,d*.15,0,Math.PI*2);c.fill();c.globalAlpha=.9;c.fillStyle=shade(1.25);c.beginPath();c.ellipse(-d*.3,1.12,.05,.26,0,0,Math.PI*2);c.fill();c.restore();}
    if(appearance.outfit==='robe'){c.fillStyle=g;c.beginPath();c.moveTo(-.25,.9);c.lineTo(-.38,.23);c.lineTo(.38,.23);c.lineTo(.25,.9);c.closePath();c.fill();c.stroke();}
    if(appearance.outfit==='jacket'){line([[0,1.23],[0,.77]],.012);for(const y of [.86,1.0,1.14])ellipse(.04,y,.012,.012,ink,false);}
    drawAt('torso',0,1.02);
    line([[-.13,1.34],[0,1.22],[.13,1.34]],.018);line([[-.22,.85],[.19,.84]],.006,lucas?'#a5cfc1':'#d4b2dc');
    for(let i=0;i<11;i++)line([[-.20+(i%4)*.10,.87+Math.floor(i/4)*.12],[-.15+(i%4)*.10,.875+Math.floor(i/4)*.12]],.003,lucas?'#76c3b0':'#b38ccb');
    ellipse(.15,1.13,.055,.045,lucas?'#d7ce9c':'#d3bbdf',false);
    let left=p.handL.slice(),right=p.handR.slice();
    if(holdingPhone){left=propGrip(p,'phone',[-.08,-.12]);right=propGrip(p,'phone',[.08,-.10]);const swipeTarget=propGrip(p,'phone',[.015+.065*p.swipe,.035]);left=left.map((v,i)=>v+(swipeTarget[i]-v)*p.swipe);}
    if(holdingCup){right=p.cup.slice();left=[-.30,.87];}
    if(typing){left=[-.11,.92+hand*.025];right=[.12,.9+(1-hand)*.025];}
    for(const [side,target] of [[-1,left],[1,right]]){
      const shoulder=[side*.24,1.24],elbow=[(shoulder[0]+target[0])*.5+side*.12,Math.min(shoulder[1],target[1])-.12];
      if(comicFace){const skin=appearance.skin||'#f6c29a';line([shoulder,elbow],.10);line([shoulder,elbow],.072,shade(.92));line([elbow,target],.072);line([elbow,target],.048,skin);ellipse(target[0],target[1],.05,.045,skin,true,.016);
       if(p.point>.35&&target[1]>1.15){const dx=target[0]-elbow[0],dy=target[1]-elbow[1],n=Math.hypot(dx,dy),tip=[target[0]+dx/n*.11,target[1]+dy/n*.11];line([target,tip],.042);line([target,tip],.022,skin);}
       continue;}
      line([shoulder,elbow,target],.028);ellipse(target[0],target[1],.027,.027,ink,false);
      if(!holdingPhone&&!holdingCup&&Math.abs(target[0])>.42){
        if(p.point>.35&&target[1]>1.15){const dx=target[0]-elbow[0],dy=target[1]-elbow[1],n=Math.hypot(dx,dy);line([target,[target[0]+dx/n*.095,target[1]+dy/n*.095]],.015);}
        else if(p.palm>.2){for(let i=0;i<3;i++)line([[target[0]+(i-1)*.020,target[1]],[target[0]+(i-1)*.026,target[1]+.068]],.012);}
      }
    }
    c.save();c.translate(0,1.75+nod);c.rotate(p.head+(skeptic?-.035:0));
    drawAt('head',0,0,false);if(appearance.hairStyle==='long')ellipse(0,-.10,.39,.48,appearance.hair);
    const face=c.createRadialGradient(-.1,.1,.02,.0,.0,.42);face.addColorStop(0,appearance.skin||'#fffdf3');face.addColorStop(1,appearance.skin?'#'+new THREE.Color(appearance.skin).multiplyScalar(.9).getHexString():'#e8e1dc');
    if(comicFace){const skin=appearance.skin||'#f6c49c';for(const s of [-1,1]){ellipse(s*.325,-.02,.055,.08,skin,true,.018);line([[s*.315,.01],[s*.33,-.05]],.008,'#c9876d');}
     c.fillStyle=skin;c.strokeStyle=ink;c.lineWidth=.024;c.beginPath();c.moveTo(-.32,.12);c.quadraticCurveTo(-.33,-.17,-.17,-.30);c.quadraticCurveTo(0,-.40,.17,-.30);c.quadraticCurveTo(.33,-.17,.32,.12);c.quadraticCurveTo(.30,.36,0,.37);c.quadraticCurveTo(-.30,.36,-.32,.12);c.closePath();c.fill();c.stroke();
     const d=toon.light==='right'?-1:1;c.save();c.clip();c.fillStyle=toon.shadowColor||'#20134a';c.globalAlpha=.28;c.beginPath();c.ellipse(d*.36,-.05,.17,.42,d*.12,0,Math.PI*2);c.fill();c.beginPath();c.ellipse(0,-.43,.3,.12,0,0,Math.PI*2);c.fill();c.restore();}
    else ellipse(0,0,.34,.36,face);
    if(appearance.hairStyle!=='bald'){c.fillStyle=appearance.hair||(lucas?'#845532':'#332d39');c.beginPath();c.moveTo(-.34,.12);c.quadraticCurveTo(-.39,.37,-.20,.38);c.lineTo(-.12,.46);c.lineTo(-.03,.39);c.lineTo(.11,.45);c.quadraticCurveTo(.35,.40,.35,.10);c.lineTo(.25,.21);c.quadraticCurveTo(.12,.12,.03,.26);c.lineTo(-.07,.19);c.lineTo(-.19,.26);c.lineTo(-.29,.16);c.closePath();c.fill();c.strokeStyle=ink;c.lineWidth=.02;c.stroke();
    line([[-.26,.30],[.08,.35],[.25,.26]],.009,lucas?'#bc8a54':'#67566b');
    if(comicFace){const h=appearance.hair||(lucas?'#845532':'#332d39');c.fillStyle=h;c.strokeStyle=ink;c.lineWidth=.02;const sw=lucas?1:-1;c.beginPath();c.moveTo(-.34,.16);c.lineTo(-.38*sw-.0,.36);c.lineTo(-.22,.38);c.lineTo(-.20+.06*sw,.50);c.lineTo(-.06,.42);c.lineTo(.02+.08*sw,.53);c.lineTo(.10,.42);c.lineTo(.24+.05*sw,.47);c.lineTo(.24,.34);c.lineTo(.37,.30);c.lineTo(.34,.14);c.quadraticCurveTo(0,.30,-.34,.16);c.closePath();c.fill();c.stroke();
     const hl='#'+new THREE.Color(h).lerp(new THREE.Color('#9fb6ff'),.35).getHexString();line([[-.20,.42],[-.08,.47]],.012,hl);line([[.04,.50],[.14,.45]],.012,hl);}}
    const gaze=p.gaze,gazeY=p.gazeY||0,eyeOpen=1-.92*p.blink;
    if(comicFace){const iris=appearance.eyeColor||(lucas?'#2f8f86':'#5a3d2b'),open=(shocked?1.25:1)*eyeOpen;for(const s of [-1,1]){const ex=s*.125;c.fillStyle='#fffdf6';c.strokeStyle=ink;c.lineWidth=.014;c.beginPath();c.ellipse(ex,.005,.075,.058*open,0,0,Math.PI*2);c.fill();c.stroke();c.save();c.beginPath();c.ellipse(ex,.005,.075,.058*open,0,0,Math.PI*2);c.clip();ellipse(ex+gaze,gazeY+.002,.042,.048,iris,false);ellipse(ex+gaze,gazeY,.022,.026,ink,false);ellipse(ex+gaze-.014,gazeY+.018,.011,.011,'#ffffff',false);c.restore();line([[ex-.08,.012],[ex-.03,.06*open+.012],[ex+.04,.062*open+.01],[ex+.082,.02]],.022);}
     line([[.0,-.02],[-.02,-.085],[.012,-.095]],.013);ellipse(-.20,-.13,.05,.025,'#f19b8f80',false);ellipse(.20,-.13,.05,.025,'#f19b8f80',false);}
    else if(shocked){ellipse(-.125,.005,.07,.083*eyeOpen,'#fff9ee');ellipse(.125,.005,.07,.083*eyeOpen,'#fff9ee');ellipse(-.125+gaze,gazeY,.024,.033*eyeOpen,ink,false);ellipse(.125+gaze,gazeY,.024,.033*eyeOpen,ink,false);}else{ellipse(-.125+gaze,gazeY,.025,.040*eyeOpen,ink,false);ellipse(.125+gaze,gazeY,.025,.040*eyeOpen,ink,false);}
    if(appearance.glasses??!lucas){
      c.strokeStyle=ink;c.lineWidth=.016;c.beginPath();c.roundRect(-.235,-.06,.20,.14,.035);c.roundRect(.035,-.06,.20,.14,.035);c.stroke();line([[-.035,.02],[.035,.02]],.015);line([[-.235,.04],[-.32,.09]],.014);line([[.235,.04],[.32,.09]],.014);
    }
    line([[-.205,.12+p.brow*.035],[-.07,(skeptic?.07:.14)+p.brow*.035]],.023);line([[.07,(skeptic?.14:.12)+p.brow*.018+(p.browRight||0)*.06],[.20,.13+p.brow*.035+(p.browRight||0)*.025]],.023);
    if(appearance.beard)ellipse(0,-.16,.24,.19,appearance.hair||'#845532',false);
    if(talking&&mouth!==0){ellipse(0,-.15,.055+mouth*.009,.035+mouth*.013,ink,false);ellipse(0,-.168,.035,.012,'#ce898a',false);}else if(comicFace&&!shocked&&p.surprise>.2){c.strokeStyle=ink;c.lineWidth=.016;c.fillStyle='#6a2a36';c.beginPath();c.moveTo(-.06,-.175);c.quadraticCurveTo(0,-.145,.06,-.165);c.quadraticCurveTo(0,-.205,-.06,-.175);c.fill();c.stroke();}
    else if(shocked&&comicFace){ellipse(0,-.19,.06,.07,'#3a1420');ellipse(0,-.225,.04,.025,'#e2737f',false);c.fillStyle='#ffffff';c.fillRect(-.04,-.14,.08,.018);}else if(shocked){ellipse(0,-.15,.055,.064,ink,false);}else if(deadpan){line([[-.08,-.15],[.08,-.15]],.018);}else{c.strokeStyle=ink;c.lineWidth=.018;c.beginPath();c.moveTo(-.075,-.13);c.quadraticCurveTo(0,-.21,.08,-.12);c.stroke();}
    if(appearance.hat){
      c.fillStyle=appearance.hatColor||(appearance.hat==='crown'?'#d8b75f':appearance.hat==='helmet'?'#83929c':'#745237');c.strokeStyle=ink;c.lineWidth=.02;
      c.beginPath();c.moveTo(-.36,.28);
      if(appearance.hat==='crown'){c.lineTo(-.34,.55);c.lineTo(-.17,.43);c.lineTo(0,.60);c.lineTo(.16,.43);c.lineTo(.33,.55);}else{c.lineTo(-.25,.55);c.lineTo(.24,.55);}
      c.lineTo(.36,.28);c.closePath();c.fill();c.stroke();
    }
    drawAt('head',0,0);c.restore();c.restore();drawAt('root',0,0);for(const [anchor,handPoint] of [['handL',left],['handR',right]]){const hand=bodyPoint(p,handPoint);drawAt(anchor,hand[0],hand[1],false,p.body);drawAt(anchor,hand[0],hand[1],true,p.body);}
    if(toon)toonPass(canvas,{...toon,ink},toonWork);
    if(glow){const g=glow.getContext('2d');g.clearRect(0,0,768,1120);g.drawImage(canvas,0,0);g.globalCompositeOperation='source-in';g.fillStyle=appearance.glowColor;g.fillRect(0,0,768,1120);g.globalCompositeOperation='source-over';c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='destination-over';c.shadowColor=appearance.glowColor;c.shadowBlur=16;c.globalAlpha=.8;c.drawImage(glow,0,0);c.restore();}
    tex.needsUpdate=true;
    const finger=bodyPoint(p,left);fingertip.visible=p.swipe>.03;fingertip.position.set(finger[0],finger[1],.145);
    return {handL:bodyPoint(p,left),handR:bodyPoint(p,right),phone:bodyPoint(p,p.phone),cup:bodyPoint(p,p.cup),head:p.head,gaze:p.gaze,body:p.body,swipe:p.swipe};
  }
  return {name,root,draw,mesh};
}
