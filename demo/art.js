import {PixelContext} from '../web/core/render.js';
export function demoFrame(index=0,total=1){
 const c=new PixelContext();c.strokeRect(0,0,256,32);c.strokeRect(2,2,252,28);
 for(let x=4;x<252;x+=8){c.line(x,3,x+4,7);c.line(x,28,x+4,24);}
 c.fillRect(9,8,64,16,0);c.text('DEMO',12,9,3);c.line(76,8,76,24);
 c.fillRect(81,8,167,16,0);c.text('DEV TEST / UPLOAD',84,9,1);
 c.text(total>1?`FRAME ${String(index+1).padStart(3,'0')} / ${total}`:'DISPLAY TEST / READY',84,18,1);
 if(total>1){const x=84+Math.round(index/(total-1)*157);c.fillRect(x,25,4,3);for(let y=9;y<24;y+=3)c.pixel(242-index%6,y);}
 return c.pack();
}
export const demoAnimation=count=>Buffer.concat(Array.from({length:count},(_,i)=>demoFrame(i,count)));
