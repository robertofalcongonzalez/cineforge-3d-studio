// Validation for scene.comic (no Three.js dependency, usable from Node tests).
const hex=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const only=(o,k)=>Object.keys(o).every(key=>k.includes(key));
const num=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
export const COMIC_FONTS=Object.freeze(['Anton','Montserrat']);

export const COMIC_EXAMPLE=Object.freeze({
 backdrop:{top:'#0a0f2c',bottom:'#0b1d3a',glowLeft:'#19d3c5',glowRight:'#8a3ff0',sparkles:90,bolts:3,boltColor:'#ffd84a',bills:26,billsSide:'left',streaks:14,seed:7},
 toon:{outline:.012,shadowColor:'#1c1240',shadowStrength:.42,rimColor:'#7ff7ff',rimStrength:.55,light:'left',face:'comic'},
 texts:[{text:'TÍTULO',x:.5,y:.2,size:.09,font:'Anton',fill:'#ffffff',fillTo:'#c9d3e6',stroke:'#0a0a1a',strokeWidth:.12,extrude:.05,glow:'#000000',align:'center',tracking:0,weight:400}]
});

export function validateComic(c){
 if(c===undefined)return [];
 if(!plain(c)||!only(c,['backdrop','toon','texts']))return ['Acabado cómic: objeto con backdrop, toon y texts.'];
 const e=[];
 if(c.backdrop!==undefined){const b=c.backdrop;
  if(!plain(b)||!only(b,['top','bottom','glowLeft','glowRight','sparkles','bolts','boltColor','bills','billsSide','streaks','seed']))e.push('Fondo cómic: campos desconocidos.');
  else{
   for(const k of ['top','bottom','glowLeft','glowRight','boltColor'])if(b[k]!==undefined&&!hex(b[k]))e.push(`Fondo cómic: ${k} debe ser #RRGGBB.`);
   for(const [k,max] of [['sparkles',400],['bolts',8],['bills',80],['streaks',60],['seed',99999]])if(b[k]!==undefined&&!int(b[k],0,max))e.push(`Fondo cómic: ${k} entero entre 0 y ${max}.`);
   if(b.billsSide!==undefined&&!['left','right','both'].includes(b.billsSide))e.push('Fondo cómic: billsSide left, right o both.');
  }}
 if(c.toon!==undefined){const t=c.toon;
  if(!plain(t)||!only(t,['outline','shadowColor','shadowStrength','rimColor','rimStrength','light','face']))e.push('Sombreado cómic: campos desconocidos.');
  else{
   if(t.outline!==undefined&&!num(t.outline,0,.04))e.push('Sombreado cómic: outline entre 0 y 0.04.');
   for(const k of ['shadowStrength','rimStrength'])if(t[k]!==undefined&&!num(t[k],0,1))e.push(`Sombreado cómic: ${k} entre 0 y 1.`);
   for(const k of ['shadowColor','rimColor'])if(t[k]!==undefined&&!hex(t[k]))e.push(`Sombreado cómic: ${k} debe ser #RRGGBB.`);
   if(t.light!==undefined&&!['left','right'].includes(t.light))e.push('Sombreado cómic: light left o right.');
   if(t.face!==undefined&&!['puppet','comic'].includes(t.face))e.push('Sombreado cómic: face puppet o comic.');
  }}
 if(c.texts!==undefined){
  if(!Array.isArray(c.texts)||c.texts.length>12)e.push('Textos: lista de hasta 12.');
  else c.texts.forEach((t,i)=>{const l=`Texto ${i+1}`;
   if(!plain(t)||!only(t,['text','x','y','size','font','fill','fillTo','stroke','strokeWidth','extrude','glow','align','tracking','weight','start','end'])){e.push(`${l}: campos desconocidos.`);return;}
   if(typeof t.text!=='string'||!t.text.trim()||t.text.length>80)e.push(`${l}: text de 1 a 80 caracteres.`);
   for(const [k,min,max] of [['x',0,1],['y',0,1],['size',.01,.3]])if(!num(t[k],min,max))e.push(`${l}: ${k} entre ${min} y ${max}.`);
   for(const [k,min,max] of [['strokeWidth',0,.4],['extrude',0,.2],['tracking',-.1,.5],['weight',100,900],['start',0,300],['end',0,300]])if(t[k]!==undefined&&!num(t[k],min,max))e.push(`${l}: ${k} entre ${min} y ${max}.`);
   if(t.start!==undefined&&t.end!==undefined&&t.end<=t.start)e.push(`${l}: end debe ser mayor que start.`);
   for(const k of ['fill','fillTo','stroke','glow'])if(t[k]!==undefined&&!hex(t[k]))e.push(`${l}: ${k} debe ser #RRGGBB.`);
   if(!hex(t.fill))e.push(`${l}: fill requerido.`);
   if(t.font!==undefined&&!COMIC_FONTS.includes(t.font))e.push(`${l}: font ${COMIC_FONTS.join(' o ')}.`);
   if(t.align!==undefined&&!['left','center','right'].includes(t.align))e.push(`${l}: align left, center o right.`);
  });
 }
 return e;
}

