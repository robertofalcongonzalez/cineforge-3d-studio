import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {GammaCorrectionShader} from 'three/examples/jsm/shaders/GammaCorrectionShader.js';
import {VignetteShader} from 'three/examples/jsm/shaders/VignetteShader.js';
import {bloomAtTime,validateLighting} from './lighting-settings.js';

export class SceneLighting{
 constructor(renderer,scene,camera){this.renderer=renderer;this.scene=scene;this.camera=camera;}
 configure(settings){
  const errors=validateLighting(settings);if(errors.length)throw new Error(errors.join('\n'));
  this.settings=settings;this.renderer.toneMappingExposure=settings?.exposure??1.15;
  if(!settings)return;
  if(!this.composer){
   this.composer=new EffectComposer(this.renderer);
   this.bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.65,.55,.55);
   this.gamma=new ShaderPass(GammaCorrectionShader);
   this.vignette=new ShaderPass(VignetteShader);
   this.composer.addPass(new RenderPass(this.scene,this.camera));
   this.composer.addPass(this.bloom);this.composer.addPass(this.gamma);this.composer.addPass(this.vignette);
  }
  this.bloom.radius=settings.bloomRadius;
  this.vignette.uniforms.darkness.value=1;
  this.vignette.uniforms.offset.value=settings.vignette;
  const size=this.renderer.getSize(new THREE.Vector2());this.resize(size.x,size.y);
 }
 decorate(root,{keepIllustrated=false}={}){
  if(!this.settings)return;
  const {color,accentColor}=this.settings,meshes=[];root.traverse(o=>{if(o.isMesh)meshes.push(o);});
  for(const mesh of meshes){
   // Illustrated actors need a lit alpha-cutout plane, not an unlit billboard.
   const previous=mesh.material;
   if(previous.isMeshBasicMaterial&&previous.map&&previous.alphaTest>0){
    // Comic scenes keep the actor's own cel shading and true skin tones.
    if(keepIllustrated)continue;
    mesh.material=new THREE.MeshStandardMaterial({map:previous.map,alphaTest:.01,transparent:true,depthWrite:false,side:previous.side,roughness:1,metalness:0});
    previous.dispose();continue;
   }
   // Crisp luminous edges on geometry; never outline the actor's rectangular plane.
   if(mesh.geometry.type==='BoxGeometry'||mesh.geometry.type==='CylinderGeometry'){
    const edges=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry,40),new THREE.LineBasicMaterial({color,transparent:true,opacity:.52,toneMapped:false}));
    edges.name='neon-outline';mesh.add(edges);
   }
  }
  const fill=new THREE.PointLight(color,.9,7,2);fill.position.set(-1.8,1.9,1.5);
  const accent=new THREE.PointLight(accentColor,1.4,7,2);accent.position.set(1.8,2,-.6);
  root.add(fill,accent);
 }
 resize(width,height){if(this.composer){this.composer.setPixelRatio(this.renderer.getPixelRatio());this.composer.setSize(width,height);}}
 render(time,enabled=true){
  if(this.settings&&enabled){this.bloom.strength=bloomAtTime(this.settings,time);this.composer.render(0);}
  else this.renderer.render(this.scene,this.camera);
 }
 dispose(){
  if(!this.composer)return;
  this.composer.renderTarget1.dispose();this.composer.renderTarget2.dispose();
  this.bloom.dispose();
  for(const m of [this.bloom.materialHighPassFilter,...this.bloom.separableBlurMaterials,this.bloom.compositeMaterial,this.bloom.materialCopy,this.bloom.basic,this.composer.copyPass.material,this.gamma.material,this.vignette.material])m?.dispose();
  this.composer=null;
 }
}
