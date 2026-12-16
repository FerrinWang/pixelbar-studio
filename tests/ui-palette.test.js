import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
test('UI chrome contains no green-tinted hex palette; illustrative lighting gradients are content',async()=>{
 const root=new URL('../web/',import.meta.url);
 for(const file of (await readdir(root)).filter(f=>f.endsWith('.css'))){
 const text=await readFile(new URL(file,root),'utf8');
 for(const rule of text.match(/[^{}]+\{[^{}]*\}/g)||[]){
 if(/\.effect-swatch|\.firmware-palette-strip/.test(rule))continue;
 for(const hex of rule.match(/#[0-9a-f]{3,8}\b/gi)||[]){let h=hex.slice(1);if(![3,4,6,8].includes(h.length))continue;if(h.length<5)h=[...h].map(c=>c+c).join('');const [r,g,b]=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));assert.ok(!(g>r+5&&g>b+5),file+': green UI color '+hex);}
 }
 }
 const css=await readFile(new URL('industrial.css',root),'utf8');assert.ok(css.includes('#ededeb'));assert.ok(css.includes('#bb2432'));
});
