// Retarget Kimodo SOMA-30 motion (root positions + local XYZW quaternions,
// Y-up, facing +Z, T-pose rest) onto a humanoid rig such as AccuRIG's CC_Base.
// Limbs are aligned by bone direction, so A-pose targets receive T-pose motion
// without the arm offset; the result is baked into a THREE.AnimationClip.
import * as THREE from 'three';

export const SOMA30={
 names:["Hips","Spine1","Spine2","Chest","Neck1","Neck2","Head","Jaw","LeftEye","RightEye","LeftShoulder","LeftArm","LeftForeArm","LeftHand","LeftHandThumbEnd","LeftHandMiddleEnd","RightShoulder","RightArm","RightForeArm","RightHand","RightHandThumbEnd","RightHandMiddleEnd","LeftLeg","LeftShin","LeftFoot","LeftToeBase","RightLeg","RightShin","RightFoot","RightToeBase"],
 parents:[-1,0,1,2,3,4,5,6,6,6,3,10,11,12,13,13,3,16,17,18,19,19,0,22,23,24,0,26,27,28],
 offsets:[[0,0,0],[-.00013727,.0500376256,-.00053726669],[0,.0712530139,-.000298248546],[0,.0755006305,-.00815970992],[-.00181676517,.263112953,-.00553348292],[0,.0770939664,.0230258546],[0,.0612891595,.0195370861],[0,.0047559225,.0309494062],[.0320638079,.0538020513,.0758688308],[-.0322244017,.05361869,.0755823359],[.0162165175,.232371641,.0511341324],[.149198457,0,-.0550232576],[.287393078,0,0],[.270939812,0,0],[.122686267,-.0322017573,.0483306876],[.190119595,-.00312878387,-.000339570373],[-.0138011824,.231803086,.0521415786],[-.150371962,0,-.0554560437],[-.287366393,0,0],[-.271336198,0,0],[-.122642483,-.0321145448,.0480403904],[-.190005945,-.00306615542,-.0003157343],[.10043214,-.0843452671,.0259565473],[0,-.432217537,-.00802912805],[0,-.421550959,-.0348152298],[0,-.0505947206,.132315294],[-.10047278,-.0829525995,.0262031695],[0,-.433622059,-.00805555828],[0,-.421173943,-.0347839785],[0,-.0507960932,.132841956]]
};

// SOMA joint -> [target bone, target child used to measure the bone direction, SOMA child]
export const CC_BASE_MAP={
 Hips:['CC_Base_Hip',null,null],Spine1:['CC_Base_Waist','CC_Base_Spine01','Spine2'],Spine2:['CC_Base_Spine01','CC_Base_Spine02','Chest'],Chest:['CC_Base_Spine02','CC_Base_NeckTwist01','Neck1'],
 Neck1:['CC_Base_NeckTwist01','CC_Base_NeckTwist02','Neck2'],Neck2:['CC_Base_NeckTwist02','CC_Base_Head','Head'],Head:['CC_Base_Head',null,null],
 LeftShoulder:['CC_Base_L_Clavicle','CC_Base_L_Upperarm','LeftArm'],LeftArm:['CC_Base_L_Upperarm','CC_Base_L_Forearm','LeftForeArm'],LeftForeArm:['CC_Base_L_Forearm','CC_Base_L_Hand','LeftHand'],LeftHand:['CC_Base_L_Hand','CC_Base_L_Mid1','LeftHandMiddleEnd'],
 RightShoulder:['CC_Base_R_Clavicle','CC_Base_R_Upperarm','RightArm'],RightArm:['CC_Base_R_Upperarm','CC_Base_R_Forearm','RightForeArm'],RightForeArm:['CC_Base_R_Forearm','CC_Base_R_Hand','RightHand'],RightHand:['CC_Base_R_Hand','CC_Base_R_Mid1','RightHandMiddleEnd'],
 LeftLeg:['CC_Base_L_Thigh','CC_Base_L_Calf','LeftShin'],LeftShin:['CC_Base_L_Calf','CC_Base_L_Foot','LeftFoot'],LeftFoot:['CC_Base_L_Foot','CC_Base_L_ToeBase','LeftToeBase'],
 RightLeg:['CC_Base_R_Thigh','CC_Base_R_Calf','RightShin'],RightShin:['CC_Base_R_Calf','CC_Base_R_Foot','RightFoot'],RightFoot:['CC_Base_R_Foot','CC_Base_R_ToeBase','RightToeBase']
};

export function parseKimodo(rootPositions,rotations){
 const pos=new Float32Array(rootPositions),rot=new Float32Array(rotations),J=SOMA30.names.length,frames=pos.length/3;
 if(rot.length!==frames*J*4)throw new Error('Kimodo: tamaños de root_positions y local_rotations no coinciden.');
 return {frames,pos,rot,J};
}

function somaRestWorld(){const p=[];SOMA30.offsets.forEach((o,i)=>{const v=new THREE.Vector3(...o);if(SOMA30.parents[i]>=0)v.add(p[SOMA30.parents[i]]);p.push(v);});return p;}

// `root` must already carry its final world placement (rotation/scale) and rest pose.
export function retargetToClip(motion,root,{map=CC_BASE_MAP,fps=30,name='kimodo',rootBone='CC_Base_Hip',inPlace=false}={}){
 root.updateMatrixWorld(true);
 const bone=n=>{const b=root.getObjectByName(n);if(!b)throw new Error('Hueso no encontrado: '+n);return b;};
 const somaIndex=Object.fromEntries(SOMA30.names.map((n,i)=>[n,i])),somaRest=somaRestWorld();
 const entries=Object.entries(map).map(([s,[t,tc,sc]])=>{const b=bone(t);const restWorldQ=b.getWorldQuaternion(new THREE.Quaternion());let off=new THREE.Quaternion();
  if(tc&&sc){const td=bone(tc).getWorldPosition(new THREE.Vector3()).sub(b.getWorldPosition(new THREE.Vector3())).normalize();const sd=somaRest[somaIndex[sc]].clone().sub(somaRest[somaIndex[s]]).normalize();off.setFromUnitVectors(td,sd);}
  return {s:somaIndex[s],b,restWorldQ,restLocalQ:b.quaternion.clone(),off};});
 // Process parents before children.
 const depth=o=>{let d=0;while(o.parent){d++;o=o.parent;}return d;};entries.sort((a,b)=>depth(a.b)-depth(b.b));
 const hip=bone(rootBone),hipRest=hip.position.clone(),hipWorld0=hip.getWorldPosition(new THREE.Vector3());
 // Kimodo root height at frame 0 is a standing hip height; scale it onto the target's.
 const scale=hipWorld0.y/Math.max(.2,motion.pos[1]);
 const times=new Float32Array(motion.frames),tracks=entries.map(()=>new Float32Array(motion.frames*4)),hipTrack=new Float32Array(motion.frames*3);
 const sw=new Array(motion.J),tmp=new THREE.Quaternion(),pw=new THREE.Quaternion(),hipParentInv=new THREE.Matrix4();
 for(let f=0;f<motion.frames;f++){
  times[f]=f/fps;
  for(let j=0;j<motion.J;j++){const k=(f*motion.J+j)*4;const q=new THREE.Quaternion(motion.rot[k],motion.rot[k+1],motion.rot[k+2],motion.rot[k+3]);const p=SOMA30.parents[j];sw[j]=p>=0?sw[p].clone().multiply(q):q;}
  for(const e of entries)e.b.quaternion.copy(e.restLocalQ);
  root.updateMatrixWorld(true);
  entries.forEach((e,i)=>{
   const want=sw[e.s].clone().multiply(e.off).multiply(e.restWorldQ);
   e.b.parent.getWorldQuaternion(pw);e.b.quaternion.copy(pw.invert().multiply(want));e.b.updateMatrixWorld(true);
   e.b.quaternion.toArray(tracks[i],f*4);
  });
  // Root translation: SOMA metres scaled to the target's leg length, mapped into the hip's parent space.
  const pr=new THREE.Vector3(motion.pos[f*3],motion.pos[f*3+1],motion.pos[f*3+2]);
  const world=new THREE.Vector3(inPlace?hipWorld0.x:pr.x*scale+hipWorld0.x-motion.pos[0]*scale,pr.y*scale,inPlace?hipWorld0.z:pr.z*scale+hipWorld0.z-motion.pos[2]*scale);
  hipParentInv.copy(hip.parent.matrixWorld).invert();world.applyMatrix4(hipParentInv);world.toArray(hipTrack,f*3);
 }
 for(const e of entries)e.b.quaternion.copy(e.restLocalQ);hip.position.copy(hipRest);root.updateMatrixWorld(true);
 const kf=entries.map((e,i)=>new THREE.QuaternionKeyframeTrack(e.b.name+'.quaternion',times,tracks[i]));
 kf.push(new THREE.VectorKeyframeTrack(hip.name+'.position',times,hipTrack));
 return new THREE.AnimationClip(name,motion.frames/fps,kf);
}
