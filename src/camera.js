import {easeInOutCubic} from './acting.js';
export class CameraDirector{
 sample(ir,t,poses,instances,aspect=16/9){
  const c=ir.cameraDirector,u=easeInOutCubic((t-c.startTime)/c.duration),pose=poses.get(c.focusTarget),instance=instances.find(i=>i.asset.name===c.focusTarget),all=[...poses.values()];
  let center=pose?pose.position.slice():instance?[instance.x,instance.y,instance.z]:all.length?all.reduce((a,p)=>a.map((v,i)=>v+p.position[i]/all.length),[0,0,0]):[0,0,0];
  const initial=instances.find(i=>i.asset.name===c.focusTarget);if(c.movement!=='pan_follow'&&initial)center=[initial.x,initial.y,initial.z];
  if(c.focusTarget==='scene'&&c.movement!=='pan_follow'){const actors=instances.filter(i=>i.type==='character');center=actors.length?actors.reduce((a,p)=>a.map((v,i)=>v+[p.x,p.y,p.z][i]/actors.length),[0,0,0]):[0,0,0];}
  const distance={wide:8.4,medium:5.8,medium_close_up:4.1,close_up:2.8}[c.shotType];
  // Keep a two-person composition inside the portrait frame rather than cropping faces.
  const span=c.focusTarget==='scene'&&all.length>1?Math.max(...all.map(p=>p.position[0]))-Math.min(...all.map(p=>p.position[0]))+1.6:1.7;
  let d=Math.max(distance,span/(2*Math.tan(43*Math.PI/360)*aspect));
  if(c.movement==='dolly_in')d*=1-.16*u;
  if(c.movement==='dolly_out')d*=.84+.16*u;
  const breath=c.movement==='static_breath'?Math.sin(u*Math.PI*2)*.025:0;
  const target=[center[0],center[1]+1.25,center[2]],position=[center[0]+.42+breath,center[1]+2.18+breath,center[2]+d];
  return {position,target,fov:43};
 }
}
