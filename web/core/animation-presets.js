import {PixelContext} from './render.js';
export const animationPresets=[
 {id:'orbit',name:'环形扫描',detail:'4 帧 · 装饰循环',delay:250,count:4},
 {id:'signal',name:'信号脉冲',detail:'4 帧 · 装饰循环',delay:250,count:4},
 {id:'stars',name:'像素星点',detail:'2 帧 · 轻量闪烁',delay:500,count:2}
];
export function presetFrames(id){
 const preset=animationPresets.find(p=>p.id===id);if(!preset)throw new Error('未知动画预设');
 return Array.from({length:preset.count},(_,i)=>{const ctx=new PixelContext();
  if(id==='orbit'){ctx.strokeRect(4,4,248,24);for(let x=10;x<246;x+=12){const y=8+((Math.floor(x/12)+i)%4)*4;ctx.fillRect(x,y,6,3);}}
  if(id==='signal'){for(let x=0;x<32;x++){const h=3+((x*3+i*5)%12);ctx.fillRect(x*8+1,16-h,5,h*2);}ctx.line(0,16,255,16);}
  if(id==='stars'){for(let n=0;n<36;n++){const x=(n*37+11)%252+1,y=(n*13+5)%28+1;ctx.pixel(x,y);if((n+i)%2===0){ctx.pixel(x-1,y);ctx.pixel(x+1,y);ctx.pixel(x,y-1);ctx.pixel(x,y+1);}}}
  return ctx.pack();
 });
}
