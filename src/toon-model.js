// Stylised 3D ("toon") finish for imported GLB models: banded cel lighting,
// fresnel rim light and an inverted-hull ink outline. Works on static and
// skinned meshes and keeps the model's own texture colours.
import * as THREE from 'three';

const ramps=new Map();
function ramp(steps){
 if(ramps.has(steps))return ramps.get(steps);
 const data=new Uint8Array(steps*4);
 for(let i=0;i<steps;i++){const v=Math.round(255*(.42+.58*i/(steps-1)));data.set([v,v,v,255],i*4);}
 const tex=new THREE.DataTexture(data,steps,1,THREE.RGBAFormat);tex.minFilter=tex.magFilter=THREE.NearestFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
 ramps.set(steps,tex);return tex;
}

export const TOON_DEFAULTS=Object.freeze({steps:3,outline:.012,outlineColor:'#120e24',rimColor:'#8ffcff',rimStrength:.35,saturation:1.15});

function toonMaterial(source,o){
 const proj=o.projection;
 const m=new THREE.MeshToonMaterial({color:proj?new THREE.Color('#ffffff'):source.color?.clone?.()??new THREE.Color('#ffffff'),map:proj?proj.front:source.map||null,gradientMap:ramp(o.steps),transparent:source.transparent,opacity:source.opacity??1,alphaTest:source.alphaTest||0,side:source.side??THREE.FrontSide,skinning:!!o.skinned});
 const rim=new THREE.Color(o.rimColor);
 m.onBeforeCompile=shader=>{
  shader.uniforms.rimColor={value:rim};shader.uniforms.rimStrength={value:o.rimStrength};shader.uniforms.satBoost={value:o.saturation};
  if(proj){
   // Two-view projection: the front and back character sheets are projected along
   // the model's facing axis in bind-pose object space, so they stick to the
   // surface while the skeleton animates. Sides blend by the normal.
   const basis=proj.basis||{side:new THREE.Vector3(1,0,0),up:new THREE.Vector3(0,1,0),fwd:new THREE.Vector3(0,0,1)};
   Object.assign(shader.uniforms,{projFront:{value:proj.front},projBack:{value:proj.back},meshMin:{value:proj.meshMin},meshSize:{value:proj.meshSize},frontBox:{value:proj.frontBox},backBox:{value:proj.backBox},facing:{value:proj.facing??1},pSide:{value:basis.side},pUp:{value:basis.up},pFwd:{value:basis.fwd}});
   if(proj.gain!==undefined&&proj.gain!==1){shader.uniforms.texGain={value:proj.gain};shader.fragmentShader='#define TOON_GAIN\nuniform float texGain;\n'+shader.fragmentShader;}
   if(proj.screen){Object.assign(shader.uniforms,{screenBox:{value:proj.screen.box},eyeGlow:proj.screen.glow,eyeBlink:proj.screen.blink});shader.fragmentShader='#define TOON_SCREEN\nuniform vec4 screenBox;uniform float eyeGlow;uniform float eyeBlink;\n'+shader.fragmentShader;}
   if(proj.mouth){Object.assign(shader.uniforms,{mouthC:{value:proj.mouth.center},mouthS:{value:proj.mouth.size},mouthOpen:proj.mouth.open});shader.fragmentShader='#define TOON_MOUTH\nuniform vec2 mouthC;uniform vec2 mouthS;uniform float mouthOpen;\n'+shader.fragmentShader;}
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vObjPos;varying vec3 vObjNormal;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvObjPos=position;vObjNormal=normal;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vObjPos;varying vec3 vObjNormal;uniform sampler2D projFront;uniform sampler2D projBack;uniform vec3 meshMin;uniform vec3 meshSize;uniform vec4 frontBox;uniform vec4 backBox;uniform float facing;uniform vec3 pSide;uniform vec3 pUp;uniform vec3 pFwd;')
    .replace('#include <map_fragment>',`vec3 bp=vec3(dot(vObjPos,pSide),dot(vObjPos,pUp),dot(vObjPos,pFwd));vec3 rel=(bp-meshMin)/meshSize;float side=rel.x;float h=rel.y;
     vec2 uf=vec2(frontBox.x+(facing>0.0?side:1.0-side)*(frontBox.z-frontBox.x),frontBox.y+(1.0-h)*(frontBox.w-frontBox.y));
     vec2 ub=vec2(backBox.x+(facing>0.0?1.0-side:side)*(backBox.z-backBox.x),backBox.y+(1.0-h)*(backBox.w-backBox.y));
     vec4 cf=texture2D(projFront,vec2(uf.x,1.0-uf.y));vec4 cb=texture2D(projBack,vec2(ub.x,1.0-ub.y));
     float nz=dot(normalize(vObjNormal),pFwd)*facing;float wf=smoothstep(-0.25,0.25,nz);
     #ifdef TOON_MOUTH
     // Procedural talking mouth painted over the front sheet: an ellipse that opens with mouthOpen,
     // dark inside, a strip of upper teeth and a soft lip edge. Only on front-facing surface.
     if(mouthOpen>0.02&&nz>0.35){vec2 md=(uf-mouthC)/vec2(mouthS.x*(1.0-0.18*mouthOpen)*0.5,mouthS.y*mouthOpen*0.5);float r=length(md);
      if(r<1.15){vec3 col=mix(vec3(0.28,0.07,0.08),vec3(0.55,0.16,0.18),smoothstep(0.2,-0.9,-md.y));col=mix(col,vec3(0.96,0.94,0.9),step(md.y,-0.5)*step(r,0.92)*0.95);
       col=mix(col,vec3(0.36,0.12,0.1),smoothstep(0.8,1.0,r));cf.rgb=mix(cf.rgb,col,1.0-smoothstep(0.98,1.12,r));}}
     #endif
     #ifdef TOON_SCREEN
     // Screen face (e.g. a TV head): the bright eye pixels inside screenBox glow with the voice
     // and close into a line when blinking.
     if(nz>0.35&&uf.x>screenBox.x&&uf.x<screenBox.z&&uf.y>screenBox.y&&uf.y<screenBox.w){
      float isEye=step(0.55,cf.r)*step(cf.b,0.4)*step(0.25,cf.r-cf.b);
      float cy=(screenBox.y+screenBox.w)*0.5,hh=(screenBox.w-screenBox.y)*0.5;
      float closed=step((1.0-eyeBlink)*hh+0.004,abs(uf.y-cy));
      vec3 screenCol=vec3(0.16,0.18,0.17);
      cf.rgb=mix(cf.rgb,mix(cf.rgb*(1.0+eyeGlow*0.9)+vec3(0.12,0.05,0.0)*eyeGlow,screenCol,closed),isEye);}
     #endif
     #ifdef TOON_GAIN
     // Per-character brightness; emissive eye pixels (bright orange) keep their glow.
     {float glowPix=step(0.55,cf.r)*step(cf.b,0.4)*step(0.25,cf.r-cf.b);cf.rgb*=mix(texGain,1.0,glowPix);cb.rgb*=texGain;}
     #endif
     diffuseColor.rgb*=mapTexelToLinear(mix(cb,cf,wf)).rgb;`);
  }
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>\nuniform vec3 rimColor;uniform float rimStrength;uniform float satBoost;')
   .replace('#include <dithering_fragment>',`#include <dithering_fragment>
    float fres=1.0-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.0,1.0);
    float rimBand=step(0.72,fres)*rimStrength;
    gl_FragColor.rgb=mix(gl_FragColor.rgb,rimColor,rimBand*0.65);
    float l=dot(gl_FragColor.rgb,vec3(0.299,0.587,0.114));gl_FragColor.rgb=mix(vec3(l),gl_FragColor.rgb,satBoost);`);
 };
 return m;
}

function outlineMaterial(o){
 const m=new THREE.MeshBasicMaterial({color:o.outlineColor,side:THREE.BackSide,skinning:!!o.skinned,toneMapped:false});
 m.onBeforeCompile=shader=>{
  shader.uniforms.outlineWidth={value:o.outline};shader.uniforms.outlineDepth={value:o.outlineDepth??.03};
  // The hull is also pushed away from the camera (view space, world units) so it only
  // shows at the silhouette, not through hollows like eye sockets, glasses or nostrils.
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>\nuniform float outlineWidth;uniform float outlineDepth;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed += normalize(normal) * outlineWidth;')
   .replace('#include <project_vertex>','#include <project_vertex>\nmvPosition.xyz += normalize(mvPosition.xyz) * outlineDepth;gl_Position = projectionMatrix * mvPosition;');
 };
 return m;
}

// `outline` is in model-space units after `scale`; pass the scale applied to the root.
export function applyToon(root,options={},rootScale=1){
 const o={...TOON_DEFAULTS,...options};const meshes=[];root.traverse(x=>{if(x.isMesh&&!x.userData.toonOutline)meshes.push(x);});
 for(const mesh of meshes){
  const skinned=!!mesh.isSkinnedMesh,source=mesh.material;
  if(!mesh.geometry.attributes.normal)mesh.geometry.computeVertexNormals();
  mesh.material=Array.isArray(source)?source.map(s=>toonMaterial(s,{...o,skinned})):toonMaterial(source,{...o,skinned});
  const lineMat=outlineMaterial({...o,outline:o.outline/rootScale,skinned});
  const hull=skinned?new THREE.SkinnedMesh(mesh.geometry,lineMat):new THREE.Mesh(mesh.geometry,lineMat);
  if(skinned)hull.bind(mesh.skeleton,mesh.bindMatrix);
  hull.userData.toonOutline=true;hull.castShadow=false;hull.receiveShadow=false;hull.renderOrder=-1;
  mesh.add(hull);mesh.castShadow=true;mesh.receiveShadow=true;
 }
 return root;
}

// Bounds of a geometry expressed in a projection basis (side, up, forward).
export function projectionBounds(geometry,basis){
 const p=geometry.attributes.position,min=new THREE.Vector3(Infinity,Infinity,Infinity),max=new THREE.Vector3(-Infinity,-Infinity,-Infinity),v=new THREE.Vector3(),b=new THREE.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);b.set(v.dot(basis.side),v.dot(basis.up),v.dot(basis.fwd));min.min(b);max.max(b);}
 return {meshMin:min,meshSize:max.sub(min)};
}
