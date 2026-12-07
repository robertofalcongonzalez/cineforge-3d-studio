export const clamp=x=>Math.max(0,Math.min(1,x));
export const easeInOutCubic=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;};
export const easeOutQuad=x=>1-(1-clamp(x))**2;
export function bodyPoint(p,[x,y]){const c=Math.cos(p.body),s=Math.sin(p.body);return [p.shift+x*c-(y-.72)*s,p.lift+.72+x*s+(y-.72)*c];}
export function propGrip(p,kind,offset){const center=kind==='phone'?p.phone:p.cup,a=kind==='phone'?p.phoneAngle:p.cupAngle;return [center[0]+offset[0]*Math.cos(a)-offset[1]*Math.sin(a),center[1]+offset[0]*Math.sin(a)+offset[1]*Math.cos(a)];}
const mix=(a,b,u)=>a+(b-a)*u;
export function neutralPose(instance){return {body:0,shift:0,lift:0,head:0,gaze:0,gazeY:0,brow:0,browRight:0,surprise:0,palm:0,point:0,handL:[-.30,.85],handR:[.25,.86],phone:[.1,1.16],phoneAngle:0,cup:[.18,1.08],cupAngle:0,swipe:0,blink:0,stride:0,legLiftL:0,legLiftR:0,position:[instance.x,instance.y,instance.z],prop:null,propAngle:0,talking:false,dialogue:'',dirt:0};}
const weight=(t,e)=>{const u=(t-e.start)/e.duration;return easeInOutCubic(u/.2)*easeInOutCubic((1-u)/.2);};
export class ActingLibrary{
 evaluate(ir,instances,t){
  const poses=new Map(instances.filter(i=>i.type==='character').map(i=>[i.asset.name,neutralPose(i)]));
  // Persistent walking displacement is resolved before gaze and pointing targets.
  for(const e of [...ir.actingTimeline].sort((a,b)=>a.start-b.start))if(e.action==='walk'&&t>=e.start){const p=poses.get(e.actor),u=easeInOutCubic((t-e.start)/e.duration);if(!p)continue;const start=p.position.slice(),end=e.to||[start[0]+1.2,start[1],start[2]];p.position=start.map((v,i)=>mix(v,end[i],u));if(t<e.start+e.duration){const cycle=(t-e.start)*Math.PI*4,fade=weight(t,e);p.stride=Math.sin(cycle)*.22*fade;p.legLiftL=Math.max(0,Math.sin(cycle))*.15*fade;p.legLiftR=Math.max(0,-Math.sin(cycle))*.15*fade;p.handL=[-.30-p.stride*.5,.87];p.handR=[.27+p.stride*.5,.87];p.lift=Math.abs(Math.sin(cycle))*.025*fade;}}
  const targetPosition=name=>name==='camera'?null:poses.get(name)?.position||instances.find(i=>i.asset.name===name)&&[...['x','y','z'].map(k=>instances.find(i=>i.asset.name===name)[k])];
  const events=[...ir.actingTimeline].sort((a,b)=>a.start-b.start);
  // A grip persists after hold_object finishes; later seeking reconstructs it from scratch.
  for(const e of events){const p=poses.get(e.actor);if(!p||t<e.start)continue;if(['hold_object','dig'].includes(e.action)){p.prop=e.prop;const u=easeOutQuad((t-e.start)/Math.min(e.duration,.6));p.handR=[mix(.25,.32,u),mix(.86,1.06,u)];}}
  for(const e of events){const p=poses.get(e.actor);if(!p||t<e.start||t>=e.start+e.duration)continue;const w=weight(t,e)*(e.intensity??1),u=clamp((t-e.start)/e.duration),wave=Math.sin(u*Math.PI*(e.count||2)*2);
   switch(e.action){
    case 'swipe_device':p.swipe=(.5-.5*Math.cos(u*Math.PI*2*(e.count||2)))*w;p.handL=[mix(-.3,p.handR[0]-.025+.085*p.swipe,w),mix(.85,p.handR[1]+.14,w)];p.head=-.045*w;p.gazeY=-.018*w;break;
    case 'look_at':{const target=targetPosition(e.target),dx=target?target[0]-p.position[0]:0;p.head=-Math.sign(dx)*.07*w;p.gaze=clamp(Math.abs(dx))*.055*Math.sign(dx)*w;break;}
    case 'raise_eyebrow':p.browRight=.85*w;p.head+=.07*w;break;
    case 'point_at':{const target=targetPosition(e.target),sign=target?Math.sign(target[0]-p.position[0])||1:1;const hand=sign<0?'handL':'handR';if(hand==='handR'&&p.prop){p.handL=p.handL.map((v,i)=>mix(v,[-.54,1.42][i],w));}else p[hand]=p[hand].map((v,i)=>mix(v,[sign*.60,1.45][i],w));p.point=w;p.gaze=sign*.055*w;p.head=-sign*.04*w;break;}
    case 'explain':p.handL=[mix(-.3,-.5,w),mix(.85,1.18+.07*Math.sin(u*Math.PI*4),w)];if(!p.prop)p.handR=[mix(.25,.52,w),mix(.86,1.24+.07*Math.sin(u*Math.PI*4+1),w)];p.palm=w;p.head+=Math.sin(u*Math.PI*4)*.045*w;break;
    case 'react':p.surprise=Math.max(p.surprise,w);p.brow=Math.max(p.brow,.9*w);p.lift+=.015*w;p.head+=.025*w;break;
    case 'shrug':p.handL=[mix(-.3,-.53,w),mix(.85,1.23,w)];if(!p.prop)p.handR=[mix(.25,.53,w),mix(.86,1.23,w)];p.lift+=.04*w;p.head=-.12*w;p.brow=.65*w;p.palm=w;break;
    case 'dig':{const stroke=.5-.5*Math.cos(u*Math.PI*2*(e.count||2));p.body=-.28*stroke*w;p.handR=p.handR.map((v,i)=>mix(v,[.38+.18*stroke,.94-.15*stroke][i],w));p.propAngle=(-.5+.8*stroke)*w;p.handL=p.handL.map((v,i)=>mix(v,[p.handR[0]-.30*Math.sin(p.propAngle),p.handR[1]+.30*Math.cos(p.propAngle)][i],w));p.head=.08*w;p.dirt=Math.max(0,wave)*w;break;}
   }
   if(e.dialogue){p.dialogue=e.dialogue;p.talking=true;}
  }
  for(const [name,p] of poses){const phase=name.length*.33;p.blink=Math.max(0,1-Math.abs((t+phase)%4.1-2.05)/.075);}
  return poses;
 }
}
