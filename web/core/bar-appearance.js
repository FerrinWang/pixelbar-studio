import {flowBar} from './bar-animation.js';
export function barHeight(props={},fallback=6){return Math.max(5,Math.min(24,Math.floor(Number(props.barHeight)||fallback)));}
export function barAppearanceSchema(height=6){return [
 {name:'barHeight',label:'进度条厚度（像素）',type:'number',default:height,min:5,max:24},
 {name:'barStyle',label:'进度条外观',type:'segmented',default:'classic',options:[{value:'classic',label:'经典'},{value:'ticks',label:'分段刻度'},{value:'capsule',label:'胶囊圆角'},{value:'double',label:'双层仪表（≥9px）'}]},
 {name:'barGap',label:'边框与内容留白',type:'segmented',default:'1',options:[{value:'0',label:'贴边'},{value:'1',label:'1像素'},{value:'2',label:'2像素'}]}
 ];}
export function drawBar(ctx,x,y,w,h,ratio,props={},data={},inset=2,round='floor'){
 if(w<1||h<1)return;
 const requested=Object.hasOwn(props,'barGap')?1+Math.max(0,Math.min(2,Number(props.barGap)||0)):inset;
 if(props.barStyle==='capsule'&&w>=5){drawCapsule(ctx,x,y,w,h,ratio,props,data,requested,round);return;}
 ctx.strokeRect(x,y,w,h);
 const pad=Math.min(props.barStyle==='double'?Math.max(4,requested):requested,Math.floor((h-1)/2)),innerW=Math.max(0,w-2*pad),innerH=Math.max(0,h-2*pad),filled=Math[round==='round'?'round':'floor'](innerW*Math.max(0,Math.min(1,Number(ratio)||0)));
 ctx.fillRect(x+pad,y+pad,filled,innerH);flowBar(ctx,x+pad,y+pad,filled,innerH,props,data);
 if(props.barStyle==='ticks')for(let xx=4;xx<innerW;xx+=5)ctx.clearRect(x+pad+xx,y+pad,1,innerH);
 if(props.barStyle==='double'&&w>=9&&h>=9){ctx.strokeRect(x+2,y+2,w-4,h-4);for(let xx=4;xx<innerW;xx+=5)ctx.clearRect(x+pad+xx,y+pad,1,innerH);}
}
// Sample concentric Euclidean capsules at pixel centres. Square-grid erosion
// makes the smaller endcaps pointed; a shared circular distance keeps them round.
export function capsuleGeometry(w,h,requested=2){
 w=Math.max(1,Math.floor(w));h=Math.max(1,Math.floor(h));const stride=w+2,depth=new Uint16Array((w+2)*(h+2)),r=Math.min(w,h)/2;
 for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const cy=Math.max(r-.5,Math.min(h-r-.5,yy)),cx=Math.max(r-.5,Math.min(w-r-.5,xx)),distance=r-Math.hypot(xx-cx,yy-cy);if(distance>=0)depth[(yy+1)*stride+xx+1]=Math.floor(distance+1e-9)+1;}
 const maximum=depth.reduce((a,b)=>Math.max(a,b),0),gap=Math.max(0,Math.min(Math.floor(requested)-1,maximum-2)),cutoff=gap+2;
 let left=w,right=-1,top=h,bottom=-1;for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)if(depth[(yy+1)*stride+xx+1]>=cutoff){left=Math.min(left,xx);right=Math.max(right,xx);top=Math.min(top,yy);bottom=Math.max(bottom,yy);}
 return {w,h,stride,depth,gap,cutoff,left,right,top,bottom};
}
function drawCapsule(ctx,x,y,w,h,ratio,props,data,requested,round){
 const g=capsuleGeometry(w,h,requested),value=Math.max(0,Math.min(1,Number(ratio)||0)),filled=Math[round==='round'?'round':'floor'](Math.max(0,g.right-g.left+1)*value),end=g.left+filled;
 ctx.clearRect(x,y,w,h);
 for(let yy=0;yy<g.h;yy++)for(let xx=0;xx<g.w;xx++){const d=g.depth[(yy+1)*g.stride+xx+1];if(d===1||d>=g.cutoff&&xx<end)ctx.pixel(x+xx,y+yy);}
 if(filled&&g.bottom>=g.top)flowBar({pixel:(px,py,on)=>{const xx=px-x,yy=py-y;if(xx>=g.left&&xx<end&&yy>=0&&yy<g.h&&g.depth[(yy+1)*g.stride+xx+1]>=g.cutoff)ctx.pixel(px,py,on);}},x+g.left,y+g.top,filled,g.bottom-g.top+1,props,data);
}
