import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {ActingLibrary,bodyPoint} from './acting.js';
import {CameraDirector} from './camera.js';
import {castFor,emptyScript} from './contract.js';
import {makeCharacter,makeProp,makeEnvironment,addSetDesign,disposeTree} from './assets.js';
export class VisualEngine{
 constructor(canvas,onFrame){
  this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.outputEncoding=THREE.sRGBEncoding;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.15;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(43,16/9,.03,100);this.controls=new OrbitControls(this.camera,canvas);this.controls.enableDamping=true;this.controls.enabled=false;this.controls.minDistance=1.4;this.controls.maxDistance=25;this.controls.maxPolarAngle=Math.PI*.49;
  this.hemi=new THREE.HemisphereLight('#ffebd0','#34566a',.75);this.key=new THREE.DirectionalLight('#ffecd4',1.25);this.key.position.set(-3.5,6,4);this.key.castShadow=true;this.key.shadow.mapSize.set(2048,2048);Object.assign(this.key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:25});this.key.shadow.normalBias=.035;this.key.shadow.bias=-.0001;this.key.shadow.radius=4;
  this.rim=new THREE.DirectionalLight('#8bc7df',.7);this.rim.position.set(3,4,-4);this.scene.add(this.hemi,this.key,this.rim);
  this.acting=new ActingLibrary();this.director=new CameraDirector();this.mode='director';this.time=0;this.playing=false;this.onFrame=onFrame;this.last=0;
  this.renderer.setAnimationLoop(ms=>{const dt=Math.min(.1,(ms-this.last)/1000||0);this.last=ms;if(this.playing){this.time=Math.min(this.duration,this.time+dt);if(this.time>=this.duration)this.playing=false;}if(this.project)this.evaluateSceneAtTime(this.time);});
 }
 load(project,scene){
  if(this.previewGroup)disposeTree(this.previewGroup);this.previewGroup=null;if(this.content)disposeTree(this.content);this.content=new THREE.Group();this.scene.add(this.content);this.project=project;this.currentScene=scene;this.duration=scene.duration;this.ir=scene.compiledScript||emptyScript(scene);this.instances=castFor(project,scene);this.actors=new Map();this.props=new Map();
  const env=makeEnvironment(scene.environment,this.content);this.scene.background=new THREE.Color(env.background);this.scene.fog=new THREE.FogExp2(env.background,scene.environment==='night'?.055:.025);this.hemi.intensity=scene.environment==='night'?.45:.75;this.key.intensity=scene.environment==='night'?.6:1.25;this.key.color.set(scene.environment==='night'?'#b9d8fa':'#ffecd4');
  this.rim.color.set('#8bc7df');if(scene.setDesign){const d=scene.setDesign;env.root.visible=!d.replaceDefault;addSetDesign(d,this.content,env.ground);this.scene.background.set(d.backgroundColor);this.scene.fog.color.set(d.fogColor);this.key.color.set(d.keyColor);this.key.intensity=d.keyIntensity;this.hemi.intensity=d.ambientIntensity;this.rim.color.set(d.rimColor);}
  for(const i of this.instances){const item=i.type==='character'?makeCharacter(i.asset,this.content):makeProp(i.asset,this.content);item.root.position.set(i.x,i.y,i.z);item.root.rotation.y=THREE.MathUtils.degToRad(i.rotY);(i.type==='character'?this.actors:this.props).set(i.asset.name,{...item,instance:i});}
  this.dirt=Array.from({length:12},()=>{const o=new THREE.Mesh(new THREE.DodecahedronGeometry(.035,0),new THREE.MeshStandardMaterial({color:'#8c7051',roughness:1}));this.content.add(o);return o;});
  this.previewing=null;this.time=0;this.playing=false;this.evaluateSceneAtTime(0);
 }
 resize(width,height){if(width<1||height<1)return;this.renderer.setSize(width,height,false);this.camera.aspect=width/height;this.camera.updateProjectionMatrix();}
 setMode(mode){this.mode=mode;this.controls.enabled=mode==='free';if(mode==='free')this.controls.target.copy(this.lastTarget||new THREE.Vector3(0,1.2,0));}
 preview(asset){
  if(!this.previewing)this.beforePreview={position:this.camera.position.clone(),target:this.controls.target.clone()};if(this.previewGroup)disposeTree(this.previewGroup);this.previewGroup=new THREE.Group();this.scene.add(this.previewGroup);this.content.visible=false;this.previewing=asset;
  if(asset.kind==='character'){this.previewActor=makeCharacter(asset,this.previewGroup);this.previewActor.apply({body:0,shift:0,lift:0,head:0,gaze:0,gazeY:0,brow:0,browRight:0,handL:[-.3,.85],handR:[.3,.9],stride:0,legLiftL:0,legLiftR:0,swipe:0,blink:0},0);}else makeProp(asset,this.previewGroup);
  this.playing=false;this.camera.position.set(1.2,1.9,4.4);this.controls.target.set(0,asset.kind==='character'?1.2:.3,0);this.camera.lookAt(this.controls.target);this.controls.enabled=true;
 }
 endPreview(){if(this.previewGroup)disposeTree(this.previewGroup);if(this.previewing&&this.beforePreview){this.camera.position.copy(this.beforePreview.position);this.controls.target.copy(this.beforePreview.target);this.camera.lookAt(this.controls.target);}this.previewGroup=null;this.previewing=null;this.beforePreview=null;if(this.content)this.content.visible=true;this.controls.enabled=this.mode==='free';}
 evaluateSceneAtTime(t){
  this.time=Math.max(0,Math.min(this.duration,t));if(this.previewing){this.controls.update();this.renderer.render(this.scene,this.camera);return this.debug;}
  const poses=this.acting.evaluate(this.ir,this.instances,this.time),contacts={};
  for(const [name,a] of this.actors){const p=poses.get(name);a.root.position.fromArray(p.position);a.root.rotation.y=THREE.MathUtils.degToRad(a.instance.rotY);a.apply(p,this.time);a.root.updateMatrixWorld(true);contacts[name]={handR:bodyPoint(p,p.handR),handL:bodyPoint(p,p.handL)};}
  for(const [name,prop] of this.props){const owner=[...poses].find(([,p])=>p.prop===name);if(owner){const [actor,p]=owner,root=this.actors.get(actor).root,hand=bodyPoint(p,p.handR),local=new THREE.Vector3(hand[0],hand[1],.09);prop.root.position.copy(root.localToWorld(local));prop.root.rotation.set(0,root.rotation.y,p.body+p.propAngle);prop.root.updateMatrixWorld(true);const contact=root.worldToLocal(prop.root.getWorldPosition(new THREE.Vector3()));contacts[actor].prop=contact.toArray();contacts[actor].propName=name;}else{prop.root.position.set(prop.instance.x,prop.instance.y,prop.instance.z);prop.root.rotation.set(0,THREE.MathUtils.degToRad(prop.instance.rotY),0);}}
  const digging=[...poses.values()].find(p=>p.dirt>.01);this.dirt.forEach((o,i)=>{o.visible=!!digging;if(digging){const u=(this.time*1.4+i/12)%1;o.position.set(digging.position[0]+.55+u*.6,digging.position[1]+.10+Math.sin(u*Math.PI)*.35,digging.position[2]+(i%3-1)*.09);o.scale.setScalar(digging.dirt*(1-u));}});
  if(this.mode==='director'){const frame=this.director.sample(this.ir,this.time,poses,this.instances,this.camera.aspect);this.camera.position.fromArray(frame.position);this.lastTarget=new THREE.Vector3(...frame.target);this.camera.lookAt(this.lastTarget);this.camera.fov=frame.fov;this.camera.updateProjectionMatrix();}else this.controls.update();
  this.renderer.render(this.scene,this.camera);const spoken=[...poses].filter(([,p])=>p.dialogue).map(([name,p])=>({name,text:p.dialogue}));this.debug={time:this.time,camera:this.camera.position.toArray(),contacts,poses:Object.fromEntries(poses),spoken,drawCalls:this.renderer.info.render.calls};this.onFrame?.(this.debug);return this.debug;
 }
 seek(t){this.playing=false;return this.evaluateSceneAtTime(t);}
}
