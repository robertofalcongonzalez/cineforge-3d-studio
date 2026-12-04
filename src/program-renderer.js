import * as THREE from 'three';
import {painted} from './textures.js';
export function addProgramParts(parts,parent,anchors={}){
 const materials=new Map();
 for(const p of parts){
  const shape={box:()=>new THREE.BoxGeometry(1,1,1),sphere:()=>new THREE.SphereGeometry(.5,18,12),cylinder:()=>new THREE.CylinderGeometry(.5,.5,1,16),cone:()=>new THREE.ConeGeometry(.5,1,16),torus:()=>new THREE.TorusGeometry(.35,.12,8,20),plane:()=>new THREE.PlaneGeometry(1,1)}[p.shape];
  const key=[p.color,p.finish,p.opacity].join('|');if(!materials.has(key)){const settings={color:p.color,side:THREE.DoubleSide,transparent:p.opacity<1,opacity:p.opacity};materials.set(key,p.finish==='unlit'?new THREE.MeshBasicMaterial({...settings,toneMapped:false}):new THREE.MeshStandardMaterial({...settings,color:'#ffffff',map:painted(p.color,p.finish==='metal'?'metal':'cloth',7),roughness:p.finish==='metal'?.45:.95,metalness:p.finish==='metal'?.35:0}));}
  const mesh=new THREE.Mesh(shape(),materials.get(key));mesh.position.fromArray(p.position);mesh.scale.fromArray(p.size);mesh.rotation.fromArray(p.rotation);mesh.castShadow=true;mesh.receiveShadow=true;(anchors[p.anchor]||parent).add(mesh);
 }
}
export function drawProgramParts(ctx,parts,anchor,front=true){
 for(const p of parts.filter(p=>p.anchor===anchor&&(front?p.position[2]>=0:p.position[2]<0))){
  ctx.save();ctx.translate(p.position[0],p.position[1]);ctx.rotate(p.rotation[2]);ctx.globalAlpha=p.opacity;ctx.fillStyle=p.color;ctx.strokeStyle='#27242d';ctx.lineWidth=.012;const [w,h]=p.size;
  ctx.beginPath();if(p.shape==='sphere')ctx.ellipse(0,0,w/2,h/2,0,0,Math.PI*2);else if(p.shape==='torus'){ctx.ellipse(0,0,w/2,h/2,0,0,Math.PI*2);ctx.ellipse(0,0,w*.27,h*.27,0,0,Math.PI*2,true);}else if(p.shape==='cone'){ctx.moveTo(0,h/2);ctx.lineTo(-w/2,-h/2);ctx.lineTo(w/2,-h/2);ctx.closePath();}else ctx.rect(-w/2,-h/2,w,h);ctx.fill('evenodd');ctx.stroke();ctx.restore();
 }
}
