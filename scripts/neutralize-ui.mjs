// Mechanical color migration for legacy UI rules, not canvas/device RGB data.
import {readdir,readFile,writeFile} from 'node:fs/promises';
const root=new URL('../web/',import.meta.url);
for(const file of (await readdir(root)).filter(f=>f.endsWith('.css')&&!f.startsWith('theme'))){
 const path=new URL(file,root),before=await readFile(path,'utf8');
 const after=before.replace(/[^{}]+\{[^{}]*\}/g,rule=>{
  // These are content: illustrative rainbow lighting gradients, not UI chrome.
  if(/\.effect-swatch|\.firmware-palette-strip/.test(rule))return rule;
  return rule.replace(/#[0-9a-f]{3,8}\b/gi,hex=>{
   let h=hex.slice(1);if(![3,4,6,8].includes(h.length))return hex;
   if(h.length<5)h=[...h].map(c=>c+c).join('');
   const [r,g,b]=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));
   if(hex.toLowerCase()==='#ededeb'||(r>g*1.15&&r>b*1.1))return hex;
   const gray=Math.round(.2126*r+.7152*g+.0722*b).toString(16).padStart(2,'0');
   return '#'+gray.repeat(3)+h.slice(6);
  });
 });
 if(after!==before){await writeFile(path,after);console.log(file);}
}
