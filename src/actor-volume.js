import * as THREE from 'three';
import {bodyPoint} from './acting.js';
import {addProgramParts} from './program-renderer.js';

// Fixed, articulated geometry for the existing volume style. No downloaded assets.
export function ringGeometry(rings,segments=20){
 const vertices=[],indices=[];
 for(const [y,width,depth,centerZ=0] of rings)for(let i=0;i<segments;i++){const a=i/segments*Math.PI*2;vertices.push(Math.sin(a)*width,y,Math.cos(a)*depth+centerZ);}
 for(let row=0;row<rings.length-1;row++)for(let i=0;i<segments;i++){const a=row*segments+i,b=row*segments+(i+1)%segments,c=a+segments,d=b+segments;indices.push(a,b,c,b,d,c);}
 const bottom=vertices.length/3;vertices.push(0,rings[0][0],rings[0][3]||0);
 const top=vertices.length/3;vertices.push(0,rings.at(-1)[0],rings.at(-1)[3]||0);
 for(let i=0;i<segments;i++){const next=(i+1)%segments,last=(rings.length-1)*segments;indices.push(bottom,next,i,top,last+i,last+next);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();return g;
}

export function createVolumeActor(asset,parent,a){
 const root=new THREE.Group();root.name=asset.name;parent.add(root);
 const body=new THREE.Group();body.name='torso-rig';root.add(body);
 const mat=(name,color,roughness=.8,metalness=0)=>{const m=new THREE.MeshStandardMaterial({color,roughness,metalness});m.name=name;return m;};
 const cloth=mat('Jacket',a.armor&&!a.generated?'#89959b':a.color||'#29465f');
 const trim=mat('Gold trim',a.hatColor||'#d5aa53',.42,.3);
 const skin=mat('Skin',a.skin||'#d8a17e',.9);
 const skinShade=mat('Face details',new THREE.Color(a.skin||'#d8a17e').multiplyScalar(.7));
 const dark=mat('Boots and seams',a.ink||'#17202e');
 const hairMat=mat('Hair',a.hair||'#282432');
 const white=mat('Eyes','#e7e1cc',.45),iris=mat('Iris','#426d7e',.4),pupil=mat('Pupils','#121922');
 function mesh(name,g,m,owner,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.name=name;o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;owner.add(o);return o;}
 function ellipsoid(name,owner,m,x,y,z,sx,sy,sz){const o=mesh(name,new THREE.SphereGeometry(1,20,14),m,owner,x,y,z);o.scale.set(sx,sy,sz);return o;}
 function block(name,owner,m,x,y,z,w,h,d){return mesh(name,new THREE.BoxGeometry(w,h,d),m,owner,x,y,z);}
 function segment(name,m,radius){const o=mesh(name,new THREE.CylinderGeometry(radius*.87,radius,1,12),m,root);return {mesh:o,set(from,to){const start=new THREE.Vector3(...from),end=new THREE.Vector3(...to),delta=end.clone().sub(start);o.position.copy(start.add(end).multiplyScalar(.5));o.scale.set(1,Math.max(.001,delta.length()),1);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());}};}

 mesh('shaped-jacket',ringGeometry([[.75,.24,.14],[.92,.235,.145],[1.18,.32,.18],[1.35,.36,.16],[1.43,.24,.13]]),cloth,body);
 block('jacket-fastener',body,dark,0,1.08,.177,.016,.49,.025);
 for(const sign of [-1,1]){
  const collar=block('collar',body,dark,sign*.10,1.42,.105,.16,.12,.12);collar.rotation.z=-sign*.25;
  const epaulet=block('shoulder-gold',body,trim,sign*.29,1.405,.045,.21,.035,.22);epaulet.rotation.z=-sign*.13;
 }
 block('chest-badge',body,trim,.17,1.18,.18,.115,.06,.025);
 ellipsoid('neck',body,skin,0,1.51,0,.105,.16,.105);
 const head=new THREE.Group();head.name='head';head.position.y=1.74;body.add(head);
 mesh('face-and-jaw',ringGeometry([[-.23,.10,.095,.035],[-.17,.18,.13,.02],[-.03,.24,.18],[.15,.25,.20,-.025],[.30,.21,.175,-.025],[.37,.10,.10,-.025]]),skin,head);
 for(const sign of [-1,1]){
  ellipsoid('ear',head,skin,sign*.25,.06,-.025,.049,.087,.043);
  ellipsoid('inner-ear',head,skinShade,sign*.273,.06,.005,.022,.052,.018);
 }
 ellipsoid('nose-bridge',head,skin,0,.065,.19,.035,.12,.055);
 const nose=mesh('nose-tip',new THREE.ConeGeometry(.055,.13,4),skin,head,0,-.015,.25);nose.rotation.x=Math.PI/2;nose.scale.z=.72;
 for(const sign of [-1,1])ellipsoid('nostril',head,skinShade,sign*.026,-.062,.253,.012,.007,.014);
 const eyes=[],irises=[],pupils=[],brows=[];
 for(const sign of [-1,1]){
  ellipsoid('eye-socket',head,skinShade,sign*.105,.105,.165,.083,.053,.045);
  eyes.push(ellipsoid('eye-white',head,white,sign*.105,.105,.19,.066,.035,.034));
  irises.push(ellipsoid('iris',head,iris,sign*.105,.105,.22,.023,.027,.009));
  pupils.push(ellipsoid('pupil',head,pupil,sign*.105,.105,.228,.011,.019,.004));
  ellipsoid('upper-eyelid',head,skin,sign*.105,.14,.183,.076,.018,.035);
  const brow=block('eyebrow',head,hairMat,sign*.105,.186,.172,.13,.025,.035);brow.rotation.z=-sign*.08;brows.push(brow);
 }
 const mouth=ellipsoid('mouth',head,skinShade,0,-.135,.15,.062,.009,.014);
 ellipsoid('lower-lip',head,skin,0,-.155,.153,.057,.014,.018);
 if(a.hairStyle!=='bald'){
  const cap=mesh('hair-cap',new THREE.SphereGeometry(1,24,14,0,Math.PI*2,0,Math.PI*.48),hairMat,head,0,.035,-.025);cap.scale.set(.265,.36,.222);
  for(const [x,y,z,w,h,d,angle] of [[-.16,.245,.14,.105,.13,.055,-.48],[-.04,.29,.16,.15,.08,.055,-.38],[.11,.275,.14,.12,.09,.055,-.3],[.21,.19,.07,.06,.13,.07,-.18]]){const lock=ellipsoid('hair-lock',head,hairMat,x,y,z,w,h,d);lock.rotation.z=angle;}
  for(const sign of [-1,1])ellipsoid('sideburn',head,hairMat,sign*.235,.14,-.015,.032,.11,.06);
 }
 if(a.hairStyle==='long')ellipsoid('long-hair',head,hairMat,0,-.03,-.15,.27,.35,.12);
 if(a.beard)ellipsoid('beard',head,hairMat,0,-.16,.085,.18,.11,.11);
 if(a.glasses){for(const sign of [-1,1]){const ring=mesh('glasses',new THREE.TorusGeometry(.068,.009,8,24),dark,head,sign*.105,.105,.232);ring.scale.y=.75;}block('glasses-bridge',head,dark,0,.115,.235,.075,.012,.015);}
 if(a.cape)block('cape',body,mat('Cape',a.capeColor||'#714759'),0,1.05,-.19,.66,.83,.045);
 if(a.outfit==='robe')mesh('robe',new THREE.CylinderGeometry(.24,.38,.60,20),cloth,body,0,.59,0);
 const hatMaterial=mat('Hat',a.hatColor||'#b48b43',.7);
 if(a.hat==='helmet')ellipsoid('helmet',head,hatMaterial,0,.23,-.025,.28,.20,.23);
 if(a.hat==='hat'){mesh('hat-brim',new THREE.CylinderGeometry(.34,.34,.035,24),hatMaterial,head,0,.34);mesh('hat-top',new THREE.CylinderGeometry(.22,.25,.22,20),hatMaterial,head,0,.45);}
 if(a.hat==='crown'){mesh('crown-base',new THREE.CylinderGeometry(.25,.25,.08,20),hatMaterial,head,0,.33);for(const x of [-.19,0,.19])block('crown-point',head,hatMaterial,x,.43,.15,.055,.15,.045);}

 const arms=[-1,1].map(sign=>({sign,upper:segment('upper-arm',cloth,.095),lower:segment('forearm',cloth,.073),elbow:ellipsoid('elbow',root,cloth,0,0,0,.078,.078,.078),hand:new THREE.Group()}));
 for(const arm of arms){arm.hand.name=arm.sign<0?'handL':'handR';root.add(arm.hand);ellipsoid('palm',arm.hand,skin,0,0,0,.048,.065,.037);for(let i=0;i<4;i++)ellipsoid('finger',arm.hand,skin,(i-1.5)*.019,-.055,0,.011,.042,.014);ellipsoid('thumb',arm.hand,skin,-arm.sign*.048,-.005,.02,.021,.043,.022);}
 const legs=[-1,1].map(sign=>({sign,upper:segment('thigh',dark,.105),lower:segment('shin',dark,.078),knee:ellipsoid('knee',root,dark,0,0,0,.08,.08,.08),foot:ellipsoid('boot',root,dark,0,0,0,.09,.07,.17)}));
 const torsoAnchor=new THREE.Group();torsoAnchor.position.y=1.02;body.add(torsoAnchor);
 addProgramParts(asset.blueprint?.parts||[],root,{head,torso:torsoAnchor,handL:arms[0].hand,handR:arms[1].hand});

 return {root,head,hands:{handL:arms[0].hand,handR:arms[1].hand},apply(p,t){
  body.position.set(p.shift+.72*Math.sin(p.body),p.lift+.72*(1-Math.cos(p.body)),0);body.rotation.z=p.body;
  head.rotation.set(0,p.gaze*4.5,p.head);
  for(let i=0;i<2;i++){const sign=i===0?-1:1;eyes[i].scale.y=.035*(1-.95*p.blink);irises[i].scale.y=.027*(1-.95*p.blink);pupils[i].scale.y=.019*(1-.95*p.blink);irises[i].position.x=sign*.105+p.gaze*.45;pupils[i].position.x=sign*.105+p.gaze*.45;irises[i].position.y=.105+(p.gazeY||0);pupils[i].position.y=irises[i].position.y;brows[i].position.y=.186+p.brow*.025+(i===1?p.browRight*.045:0);brows[i].rotation.z=-sign*.08+(i===1?p.browRight*.13:0);}
  mouth.scale.y=.009*(p.talking?1+Math.abs(Math.sin(t*20))*3:1);
  const contacts={};
  for(const arm of arms){const hand=arm.sign<0?p.handL:p.handR,s=bodyPoint(p,[arm.sign*.34,1.35]),elbow=bodyPoint(p,[(arm.sign*.34+hand[0])*.5+arm.sign*.12,Math.min(1.3,hand[1])+.10]),h=bodyPoint(p,hand);arm.upper.set([...s,0],[...elbow,.025]);arm.lower.set([...elbow,.025],[...h,.08]);arm.elbow.position.set(...elbow,.025);arm.hand.position.set(...h,.08);arm.hand.rotation.z=p.body;contacts[arm.hand.name]=h;}
  for(const leg of legs){const stride=leg.sign<0?p.stride:-p.stride,lift=leg.sign<0?p.legLiftL:p.legLiftR,hip=bodyPoint(p,[leg.sign*.145,.78]),knee=[leg.sign*.16+stride*.5,.42+lift*.4,.015],ankle=[leg.sign*.18+stride,.09+lift,.025];leg.upper.set([...hip,0],knee);leg.lower.set(knee,ankle);leg.knee.position.fromArray(knee);leg.foot.position.set(ankle[0],.07+lift,.10);}
  return contacts;
 }};
}
