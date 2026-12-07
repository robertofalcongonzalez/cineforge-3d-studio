// Keep retargeted arms out of the torso. Retargeted motion comes from a slimmer
// source skeleton, so on stylised (wider) characters elbows, forearms and hands
// pass through the chest and belly. We measure the character's torso from its own
// mesh, then for every frame find the smallest shoulder correction (abduction /
// forward flexion, applied as a world-space rotation of the upper arm about the
// shoulder) that clears the arm, smooth it over time and bake it per frame.
import * as THREE from 'three';

const ARM=s=>({upper:`CC_Base_${s}_Upperarm`,fore:`CC_Base_${s}_Forearm`,hand:`CC_Base_${s}_Hand`,tip:`CC_Base_${s}_Mid1`});

// Torso shape in rest pose, world space with the character at the origin facing +Z.
export function measureTorso(obj,{chest='CC_Base_Spine02',hip='CC_Base_Hip',neck='CC_Base_NeckTwist01',bands=10}={}){
 obj.updateMatrixWorld(true);
 const P=n=>obj.getObjectByName(n).getWorldPosition(new THREE.Vector3());
 const y0=P(hip).y-.04,y1=P(neck).y+.02,shoulderX=Math.abs(P('CC_Base_L_Upperarm').x-P('CC_Base_R_Upperarm').x)/2;
 const B=Array.from({length:bands},()=>({rx:0,zf:-1e9,zb:1e9,n:0}));const v=new THREE.Vector3();
 obj.traverse(o=>{if(!o.isSkinnedMesh)return;const pos=o.geometry.attributes.position,si=o.geometry.attributes.skinIndex,sw=o.geometry.attributes.skinWeight;
  // Leave out vertices driven by arm / hand bones (by dominant skin weight) and anything far outside the shoulders.
  const armBone=o.skeleton.bones.map(b=>/_(L|R)_(Upperarm|Forearm|Hand|Elbow|Clavicle)|Finger|Thumb|Index|Mid\d|Ring|Pinky|Twist0\d$/.test(b.name)&&!/Neck|Spine|Waist/.test(b.name));
  for(let i=0;i<pos.count;i++){let best=0,bw=-1;for(let c=0;c<4;c++){const w=sw.array[i*4+c];if(w>bw){bw=w;best=si.array[i*4+c];}}if(armBone[best])continue;
   v.fromBufferAttribute(pos,i);o.boneTransform?o.boneTransform(i,v):null;v.applyMatrix4(o.matrixWorld);if(v.y<y0||v.y>y1||Math.abs(v.x)>1.3*shoulderX)continue;
   const b=B[Math.min(bands-1,Math.floor((v.y-y0)/(y1-y0)*bands))];b.rx=Math.max(b.rx,Math.abs(v.x));b.zf=Math.max(b.zf,v.z);b.zb=Math.min(b.zb,v.z);b.n++;}});
 // Fill empty bands from neighbours.
 for(let i=0;i<bands;i++)if(!B[i].n){const j=B.findIndex(b=>b.n);if(j>=0)Object.assign(B[i],B[j]);}
 // Head volume: vertices driven mostly by the head/neck, as a box in the head bone's rest frame.
 const headBone=obj.getObjectByName('CC_Base_Head');let head=null;
 if(headBone){const inv=headBone.matrixWorld.clone().invert(),mn=new THREE.Vector3(1e9,1e9,1e9),mx=new THREE.Vector3(-1e9,-1e9,-1e9);let n=0;
  obj.traverse(o=>{if(!o.isSkinnedMesh)return;const pos=o.geometry.attributes.position,si=o.geometry.attributes.skinIndex,sw=o.geometry.attributes.skinWeight;
   const hb=o.skeleton.bones.map(b=>/CC_Base_Head$|NeckTwist02|FacialBone|Jaw|Eye/.test(b.name));
   for(let i=0;i<pos.count;i+=2){let best=0,bw=-1;for(let c=0;c<4;c++){const w=sw.array[i*4+c];if(w>bw){bw=w;best=si.array[i*4+c];}}if(!hb[best])continue;
    v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).applyMatrix4(inv);mn.min(v);mx.max(v);n++;}});
  if(n>50)head={bone:headBone,rest:headBone.matrixWorld.clone(),min:mn,max:mx};}
 const chestBone=obj.getObjectByName(chest);return {y0,y1,bands:B,chest:chestBone,restInv:chestBone.matrixWorld.clone(),shoulderX,head};
}

// Penetration depth (>0 inside) of a point given in the torso rest frame.
function inside(T,p,margin){if(p.y<T.y0||p.y>T.y1)return 0;const b=T.bands[Math.min(T.bands.length-1,Math.floor((p.y-T.y0)/(T.y1-T.y0)*T.bands.length))];
 const cz=(b.zf+b.zb)/2,rz=Math.max(.02,(b.zf-b.zb)/2),rx=Math.max(.02,b.rx);const e=Math.hypot(p.x/(rx+margin),(p.z-cz)/(rz+margin));return Math.max(0,1-e);}

/**
 * Bake per-frame shoulder corrections for a clip.
 * play(t) must pose `obj` at clip time t (e.g. mixer.setTime). Character must be at the origin, unrotated.
 * Returns {fps, L:[abd,flex][], R:[...]} usable by applyArmFix.
 */
export function bakeArmFix(obj,T,play,duration,{fps=30,margin=.035,sigma=2.5,crossLimit=.02,headClearance=0,handCeiling=null}={}){
 const n=Math.max(1,Math.round(duration*fps)+1),out={fps,L:new Float32Array(n*2),R:new Float32Array(n*2)};
 const rest=T.restInv,M=new THREE.Matrix4(),q=new THREE.Quaternion(),qa=new THREE.Quaternion(),qf=new THREE.Quaternion(),X=new THREE.Vector3(1,0,0),Z=new THREE.Vector3(0,0,1);
 const grid=[];for(let a=-1.0;a<=1.0001;a+=.05)for(let f=-1.2;f<=.9001;f+=.05)grid.push([a,f,a*a+f*f]);grid.sort((u,v)=>u[2]-v[2]);
 for(let i=0;i<n;i++){
  play(i/fps);obj.updateMatrixWorld(true);M.copy(rest).multiply(new THREE.Matrix4().copy(T.chest.matrixWorld).invert());
  const HM=T.head&&headClearance>0?new THREE.Matrix4().copy(T.head.bone.matrixWorld).invert():null;
  for(const s of ['L','R']){const A=ARM(s),g=k=>obj.getObjectByName(A[k]).getWorldPosition(new THREE.Vector3());
   const piv=g('upper'),fo=g('fore'),ha=g('hand'),ti=g('tip');const pts=[fo,fo.clone().lerp(ha,.5),ha,ti,piv.clone().lerp(fo,.75)];
   const sign=s==='L'?1:-1;
   const pen=(a,f)=>{qa.setFromAxisAngle(Z,a);qf.setFromAxisAngle(X,-f);q.copy(qa).multiply(qf);let sum=0;
    pts.forEach((p,k)=>{const w=p.clone().sub(piv).applyQuaternion(q).add(piv).applyMatrix4(M);sum+=inside(T,w,margin);
     // Hands and forearm may not cross the body's midline in front of the torso.
     if(crossLimit!==null&&k>=1&&k<=3&&w.y>T.y0-.1&&w.y<T.y1+.15)sum+=Math.max(0,-(w.x*sign)-crossLimit)*3;
     // Optional ceiling: hands may not rise above shoulder height + handCeiling (world units).
     if(handCeiling!==null&&(k===2||k===3)){const wy=p.clone().sub(piv).applyQuaternion(q).add(piv).y;sum+=Math.max(0,wy-(piv.y+handCeiling))*4;}
     // Keep hands and forearm out of the head volume (plus a clearance margin).
     if(HM&&headClearance>0&&k<=3){const h=p.clone().sub(piv).applyQuaternion(q).add(piv).applyMatrix4(HM);const m=headClearance;
      const dx=Math.min(h.x-(T.head.min.x-m),(T.head.max.x+m)-h.x),dy=Math.min(h.y-(T.head.min.y-m),(T.head.max.y+m)-h.y),dz=Math.min(h.z-(T.head.min.z-m),(T.head.max.z+m)-h.z);
      if(dx>0&&dy>0&&dz>0)sum+=Math.min(dx,dy,dz)*6;}});return sum;};
   let best=[0,0];if(pen(0,0)>1e-4){let bc=1e9;for(const [a,f,c] of grid){const v=pen(a,f);const cost=v*400+c;if(cost<bc){bc=cost;best=[a,f];if(v<1e-4)break;}}}
   out[s][i*2]=best[0];out[s][i*2+1]=best[1];}
 }
 // Temporal smoothing so corrections ease in and out.
 const r=Math.ceil(sigma*2.5),w=[];for(let k=-r;k<=r;k++)w.push(Math.exp(-k*k/(2*sigma*sigma)));
 for(const s of ['L','R']){const a=out[s],b=new Float32Array(a.length);for(let i=0;i<n;i++)for(let c=0;c<2;c++){let acc=0,ws=0;for(let k=-r;k<=r;k++){const j=Math.min(n-1,Math.max(0,i+k));
  // keep the peak: blend smoothed with the raw max nearby so clearance is not lost
  acc+=w[k+r]*a[j*2+c];ws+=w[k+r];}b[i*2+c]=acc/ws;}
  for(let i=0;i<n;i++)for(let c=0;c<2;c++){let m=0;for(let k=-2;k<=2;k++){const j=Math.min(n-1,Math.max(0,i+k));if(Math.abs(a[j*2+c])>Math.abs(m))m=a[j*2+c];}
   b[i*2+c]=Math.abs(m)>Math.abs(b[i*2+c])?b[i*2+c]*.4+m*.6:b[i*2+c];}
  out[s]=b;}
 return out;
}

// Apply the baked correction at time t. `facing` is the character holder's world quaternion.
const _qa=new THREE.Quaternion(),_qf=new THREE.Quaternion(),_q=new THREE.Quaternion(),_w=new THREE.Quaternion(),_p=new THREE.Quaternion();
export function applyArmFix(obj,fix,t,facing){
 if(!fix)return;const n=fix.L.length/2,x=Math.min(n-1,Math.max(0,t*fix.fps)),i0=Math.floor(x),i1=Math.min(n-1,i0+1),k=x-i0;
 const Z=new THREE.Vector3(0,0,1).applyQuaternion(facing),X=new THREE.Vector3(1,0,0).applyQuaternion(facing);
 for(const s of ['L','R']){const a=fix[s][i0*2]*(1-k)+fix[s][i1*2]*k,f=fix[s][i0*2+1]*(1-k)+fix[s][i1*2+1]*k;if(Math.abs(a)+Math.abs(f)<1e-4)continue;
  const b=obj.getObjectByName(ARM(s).upper);obj.updateMatrixWorld(true);_qa.setFromAxisAngle(Z,a);_qf.setFromAxisAngle(X,-f);_q.copy(_qa).multiply(_qf);
  b.getWorldQuaternion(_w);b.parent.getWorldQuaternion(_p);b.quaternion.copy(_p.invert().multiply(_q.multiply(_w)));b.updateMatrixWorld(true);}
}
