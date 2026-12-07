// Deterministic 3D titles for CineForge: real extruded geometry from typeface JSON
// (fonts/*.typeface.json, made by scripts/ttf2typeface.py), toon-shaded with a
// vertical gradient on the face, a darker extruded side and a bevelled ink outline.
import * as THREE from 'three';

const fonts=new Map();
export async function loadFont3D(url){
 if(!fonts.has(url))fonts.set(url,fetch(url).then(r=>{if(!r.ok)throw new Error('Fuente 3D no encontrada: '+url);return r.json();}).then(j=>new THREE.Font(j)));
 return fonts.get(url);
}

let rampTex=null;
function ramp(){if(rampTex)return rampTex;const d=new Uint8Array([150,150,150,255,215,215,215,255,255,255,255,255]);rampTex=new THREE.DataTexture(d,3,1,THREE.RGBAFormat);rampTex.minFilter=rampTex.magFilter=THREE.NearestFilter;rampTex.needsUpdate=true;return rampTex;}

// Hex colours are sRGB; the engine works in linear space.
const lin=c=>new THREE.Color(c).convertSRGBToLinear();

// Paint a vertical gradient into vertex colours (top -> bottom over the glyph box height).
function gradient(geo,top,bottom,side){
 geo.computeBoundingBox();const {min,max}=geo.boundingBox,h=Math.max(1e-6,max.y-min.y);
 const pos=geo.attributes.position,nor=geo.attributes.normal,cols=new Float32Array(pos.count*3),a=lin(top),b=lin(bottom),s=lin(side),c=new THREE.Color();
 for(let i=0;i<pos.count;i++){const k=(pos.getY(i)-min.y)/h;const isFace=Math.abs(nor.getZ(i))>.7;
  if(isFace)c.copy(b).lerp(a,k);else c.copy(s).lerp(lin(bottom).multiplyScalar(.55),.25*(1-k));cols.set([c.r,c.g,c.b],i*3);}
 geo.setAttribute('color',new THREE.BufferAttribute(cols,3));
}

/**
 * makeText3D(font,{text,size,depth,top,bottom,side,outline,outlineColor,align,letterSpacing})
 * Returns a Group whose origin sits at the text's baseline: centre (align 'center'), left or right.
 */
export function makeText3D(font,o){
 const size=o.size??.3,depth=o.depth??size*.22,outline=o.outline??size*.07;
 const shapes=font.generateShapes(o.text,size);
 const geo=new THREE.ExtrudeGeometry(shapes,{depth,bevelEnabled:true,bevelThickness:depth*.12,bevelSize:size*.012,bevelSegments:2,curveSegments:6});
 geo.computeVertexNormals();
 gradient(geo,o.top??'#ffffff',o.bottom??o.top??'#c6cfdf',o.side??'#2a2b55');
 // Unlit faces keep the title colours vivid under any scene lighting; depth reads from the darker sides.
 const mat=o.lit?new THREE.MeshToonMaterial({vertexColors:true,gradientMap:ramp()}):new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 const face=new THREE.Mesh(geo,mat);
 // Ink outline: the same letters, fattened by a bevel and pushed behind.
 const ogeo=new THREE.ExtrudeGeometry(shapes,{depth:depth*.6,bevelEnabled:true,bevelThickness:outline*.4,bevelSize:outline,bevelSegments:1,curveSegments:6});
 const ink=new THREE.Mesh(ogeo,new THREE.MeshBasicMaterial({color:lin(o.outlineColor??'#0a0a18'),toneMapped:false}));ink.position.z=-outline*.6;
 const g=new THREE.Group(),inner=new THREE.Group();inner.add(ink,face);g.add(inner);
 geo.computeBoundingBox();const bb=geo.boundingBox,w=bb.max.x-bb.min.x;
 inner.position.x=o.align==='left'?-bb.min.x:o.align==='right'?-bb.max.x:-(bb.min.x+w/2);
 g.userData.width=w;g.userData.height=bb.max.y-bb.min.y;
 return g;
}

// Pop-in: 0 before start, quick overshoot to 1, settles. Optional `end` pops out.
export function popScale(t,start,end,dur=.32){
 if(t<start)return 0;
 let k=Math.min(1,(t-start)/dur);const back=1.70158*1.4;let s=1+(back+1)*Math.pow(k-1,3)+back*Math.pow(k-1,2);
 if(end!==undefined&&t>end-.18){s*=Math.max(0,(end-t)/.18);}
 return Math.max(0,s);
}
