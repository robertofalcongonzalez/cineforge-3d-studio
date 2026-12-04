// Adapted from prisoner-test/textures.js; seeded painted pigment strokes.
import * as THREE from 'three';

export function random(seed=27){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let n=Math.imul(seed^seed>>>15,1|seed);n=n+Math.imul(n^n>>>7,61|n)^n;return ((n^n>>>14)>>>0)/4294967296;};}
export function painted(base,kind,seed=4){
  const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d'),r=random(seed);
  x.fillStyle=base;x.fillRect(0,0,1024,1024);
  for(let i=0;i<65;i++){
    const px=r()*1024,py=r()*1024,w=60+r()*210,h=15+r()*65;
    x.fillStyle=i%2?'rgba(240,220,196,.035)':'rgba(30,35,46,.035)';
    x.beginPath();x.moveTo(px,py);x.lineTo(px+w,py+5);x.lineTo(px+w-12,py+h);x.lineTo(px+9,py+h+8);x.fill();
  }
  // Uneven overlapping brush planes, then smaller directional pigment strokes.
  for(let i=0;i<1700;i++){
    const px=r()*1024,py=r()*1024,w=20+r()*170,h=1+r()*9;
    x.fillStyle=i%3===0?`rgba(244,232,210,${r()*.045})`:`rgba(34,37,47,${r()*.035})`;
    x.save();x.translate(px,py);x.rotate((r()-.5)*.12);x.fillRect(0,0,w,h);x.restore();
  }
  if(kind==='brick'){
    for(let row=0;row<8;row++)for(let col=-1;col<5;col++){
      const px=col*256+(row%2)*128,py=row*128;
      x.strokeStyle='rgba(55,66,76,.16)';x.lineWidth=1.8;x.strokeRect(px,py,256,128);
      x.strokeStyle='rgba(255,252,232,.20)';x.beginPath();x.moveTo(px+2,py+3);x.lineTo(px+253,py+3);x.stroke();
      x.fillStyle=`rgba(255,245,218,${r()*.06})`;x.fillRect(px+4,py+4,249,121);
    }
  }
  if(kind==='floor')for(let i=0;i<90;i++){
    const px=r()*1024,py=r()*1024;x.strokeStyle=`rgba(30,21,35,${.04+r()*.11})`;x.lineWidth=2+r()*5;
    x.beginPath();x.moveTo(px,py);x.bezierCurveTo(px+10,py-8,px+25,py+12,px+60+r()*70,py+10);x.stroke();
    x.strokeStyle='rgba(236,171,143,.09)';x.lineWidth=1;x.stroke();
  }
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
export function label(text,bg='#d9d4ba',fg='#303b43'){
  const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,256,128);x.fillStyle=fg;x.textAlign='center';x.font='bold 27px Arial';text.split('\n').forEach((s,i)=>x.fillText(s,128,50+i*35));const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;
}
