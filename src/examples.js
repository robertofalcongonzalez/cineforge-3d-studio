// Proyectos predefinidos que se pueden abrir desde Archivo → Proyectos de ejemplo.
// Cada uno se carga como copia independiente; el original nunca se modifica.
import useallComic from './examples/useall-comic.json' with {type:'json'};
import comicCover from './examples/comic-cover.json' with {type:'json'};
import moneyFrame from './examples/money-frame.json' with {type:'json'};
export const EXAMPLES=Object.freeze([
 {key:'useall-comic',label:'Lucas & Pedro · 20 apps em 5 semanas (cómic)',project:useallComic},
 {key:'comic-cover',label:'Lucas & Pedro · Portada cómic',project:comicCover},
 {key:'money-frame',label:moneyFrame.name,project:moneyFrame}
]);
export const exampleCopy=key=>{const e=EXAMPLES.find(x=>x.key===key);return e?structuredClone(e.project):null;};
