import * as THREE from 'three';
import {painted,random} from './textures.js';
import {parseAppearance,propKind} from './model.js';
import {createActor} from './actor-illustrated.js';
import {createVolumeActor} from './actor-volume.js';
import {addProgramParts} from './program-renderer.js';
export function box(g,w,h,d,m,x=0,y=0,z=0){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o;}
function sphere(g,r,m,x,y,z,sx=1,sy=1,sz=1){const o=new THREE.Mesh(new THREE.SphereGeometry(r,20,16),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;g.add(o);return o;}
export const material=(color,kind='cloth',seed=3)=>new THREE.MeshStandardMaterial({map:painted(color,kind,seed),roughness:.94});
function cylinder(g,rt,rb,h,m,x=0,y=0,z=0){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,16),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o;}
export function makeCharacter(asset,parent,lighting,comic){
 const a=parseAppearance(asset);
 if(asset.style!=='volume'){
  const actor=createActor(a.template,parent,{...a,glowColor:comic?.toon?null:lighting?.color,toon:comic?.toon});
  actor.mesh.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:actor.mesh.material.map,alphaTest:.1});
  return {...actor,apply(p,t){return actor.draw(t,{pose:p,talking:p.talking});}};
 }
 return createVolumeActor(asset,parent,a);
}

function catScreen(){const c=document.createElement('canvas');c.width=256;c.height=384;const x=c.getContext('2d');x.fillStyle='#18344b';x.fillRect(0,0,256,384);x.fillStyle='#82b4c0';x.beginPath();x.ellipse(128,173,94,113,0,0,Math.PI*2);x.fill();x.strokeStyle='#e2eadd';x.lineWidth=10;x.stroke();x.fillStyle='#bf8a55';x.beginPath();x.moveTo(65,203);x.lineTo(64,98);x.lineTo(109,126);x.lineTo(150,126);x.lineTo(190,98);x.lineTo(193,203);x.closePath();x.fill();x.fillStyle='#292938';for(const px of [98,157]){x.beginPath();x.ellipse(px,174,8,13,0,0,Math.PI*2);x.fill();}x.fillStyle='#dddcc9';x.fillRect(78,285,100,60);x.fillStyle='#d1b96e';x.fillRect(96,302,21,21);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;}
export function makeProp(asset,parent){
 const root=new THREE.Group();parent.add(root);const kind=asset.blueprint?.baseProp||propKind(asset.prompt+' '+asset.name);if(kind==='custom'){addProgramParts(asset.blueprint.parts,root);return {root,kind};}const wood=material('#a2835d','floor',8),metal=material('#8199a0','metal',10),dark=material('#293e49','metal',9);
 if(kind==='phone'){box(root,.23,.42,.045,dark,0,.14,0);const screen=new THREE.Mesh(new THREE.PlaneGeometry(.197,.365),new THREE.MeshBasicMaterial({map:catScreen(),toneMapped:false}));screen.position.set(0,.14,.025);root.add(screen);}
 if(kind==='shovel'){cylinder(root,.025,.03,1.05,wood,0,-.10);const blade=box(root,.22,.30,.045,metal,0,-.78);blade.rotation.x=-.13;const handle=new THREE.Mesh(new THREE.TorusGeometry(.075,.019,6,16),dark);handle.position.y=.47;root.add(handle);}
 if(kind==='sword'){box(root,.07,.84,.035,metal,0,.50);box(root,.36,.045,.06,wood,0,.08);cylinder(root,.025,.025,.18,dark,0,-.02);}
 if(kind==='table'){box(root,1.6,.10,.9,wood,0,.8);for(const x of [-.66,.66])for(const z of [-.32,.32])box(root,.08,.76,.08,dark,x,.38,z);}
 if(kind==='box'||kind==='chest'){box(root,.65,.48,.48,wood,0,.24);for(const x of [-.22,.22])box(root,.055,.50,.50,metal,x,.25);if(kind==='chest'){const lid=box(root,.67,.18,.50,wood,0,.57);lid.rotation.z=-.04;box(root,.08,.13,.035,metal,0,.40,.26);}}
 addProgramParts(asset.blueprint?.parts||[],root);return {root,kind};
}
export function addSetDesign(design,parent,existingGround=null){
 const root=new THREE.Group();parent.add(root);
 // Additive sets share the visible environment's ground: two coplanar floors
 // otherwise fight in the depth buffer and look like striped/broken lighting.
 if(!design.replaceDefault&&existingGround){
  existingGround.material.map.dispose();existingGround.material.map=painted(design.floorColor,'floor');existingGround.material.needsUpdate=true;
 }else{
  const floor=new THREE.Mesh(new THREE.CylinderGeometry(5.1,5.1,.08,64),material(design.floorColor,'floor'));floor.position.y=-.02;floor.receiveShadow=true;root.add(floor);
 }
 addProgramParts(design.parts,root);return root;
}
export function makeEnvironment(kind,parent){
 const g=new THREE.Group();parent.add(g);const palette={studio:['#8b9fa3','#bcb8a3','#253d4b'],meadow:['#9bb99e','#718d64','#527962'],night:['#142c43','#384c64','#24435c'],desert:['#cfb08c','#b58d60','#926e53']}[kind];
 const floor=material(palette[1],'floor',13),wall=material(palette[0],'brick',14),trim=material(palette[2],'cloth',15);
 cylinder(g,5.2,5.4,.24,trim,0,-.17);const ground=cylinder(g,5.1,5.1,.08,floor,0,-.02);ground.receiveShadow=true;
 if(kind==='studio'){
  box(g,10,4.2,.18,wall,0,2,-2.5);for(const x of [-4.7,4.7])box(g,.13,3.8,4,wall,x,1.9,-.6);
  for(const x of [-3.3,3.3]){box(g,1.6,2,.10,trim,x,2.35,-2.34);box(g,1.4,1.8,.03,material('#a6c1bb','cloth',21),x,2.35,-2.27);box(g,.05,1.8,.06,trim,x,2.35,-2.24);box(g,1.4,.05,.06,trim,x,2.35,-2.23);}
  box(g,2.1,.08,.30,trim,0,2.8,-2.27);for(let i=0;i<7;i++)box(g,.14,.28+(i%3)*.07,.18,material(['#ae8f60','#698c92','#927b9b'][i%3]),-.6+i*.2,3,-2.23);
 }else{
  const rng=random(38);for(let i=0;i<13;i++){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.4+rng()*.6,0),floor);rock.position.set((rng()-.5)*8,.05,-2-rng()*1.7);rock.scale.set(1.4,.5+rng(),1);rock.castShadow=true;g.add(rock);}
  if(kind==='meadow'||kind==='night'){for(const x of [-3.4,3.5]){cylinder(g,.10,.17,1.8,material('#77634d','floor'),x,.9,-1.9);for(const [dx,y,r] of [[-.35,2.1,.65],[.35,2.25,.72],[0,2.8,.7]])sphere(g,r,trim,x+dx,y,-1.9,1,.95,.75);}}
  if(kind==='desert')for(const x of [-3.5,3.5]){cylinder(g,.13,.16,1.5,trim,x,.75,-1.6);const arm=cylinder(g,.10,.10,.65,trim,x+.25,1,-1.6);arm.rotation.z=Math.PI/2;cylinder(g,.10,.10,.5,trim,x+.55,1.2,-1.6);}
  const sun=new THREE.Mesh(new THREE.SphereGeometry(.34,24,16),new THREE.MeshBasicMaterial({color:kind==='night'?'#e5dfb9':'#f6d5a1'}));sun.position.set(-2.8,4.2,-4);g.add(sun);
 }
 return {root:g,background:palette[0],ground};
}
export function disposeTree(root){const geometries=new Set(),materials=new Set(),textures=new Set();root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of [o.material,o.customDepthMaterial].flat().filter(Boolean)){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());root.parent?.remove(root);}
