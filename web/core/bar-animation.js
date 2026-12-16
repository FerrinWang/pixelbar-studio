import {blinkingText,blinkFrames} from './text-blink.js';
export const barAnimationSchema=[
 {name:'barAnimation',label:'进度条动画',type:'segmented',default:'off',options:[{value:'off',label:'关闭'},{value:'horizontal',label:'竖条纹'},{value:'vertical',label:'斜条纹'}]},
 {name:'barSlope',label:'条纹倾斜方向',type:'segmented',default:'slash',visibleWhen:{name:'barAnimation',value:'vertical'},options:[{value:'slash',label:'右上 /'},{value:'backslash',label:'右下 \\'}]},
 {name:'barWidth',label:'亮条纹粗细（像素）',type:'number',default:4,min:1,max:8,visibleWhen:{name:'barAnimation',not:'off'}},
 {name:'barDirection',label:'滚动方向',type:'segmented',default:'left',visibleWhen:{name:'barAnimation',not:'off'},options:[{value:'left',label:'向左'},{value:'right',label:'向右'}]},
 {name:'barSpeed',label:'滚动速度（一轮时长）',type:'segmented',default:'normal',visibleWhen:{name:'barAnimation',not:'off'},options:[{value:'fast',label:'快 · 0.5 秒'},{value:'normal',label:'标准 · 1 秒'},{value:'slow',label:'慢 · 2 秒'}]}
];
export function animatedBar(e){return !e.props?.hidden&&['progress','codex-quota','codex-reset','decorative-bar'].includes(e.type)&&['horizontal','vertical'].includes(e.props?.barAnimation)&&(e.type!=='codex-reset'||e.props.showBar===true);}
export function barCycleMs(p){return p.barSpeed==='fast'?500:p.barSpeed==='slow'?2000:1000;}
export function animationPlan(scene){
 const base=baseAnimationPlan(scene),texts=scene.elements.filter(blinkingText);
 if(!texts.length)return base;
 const gcd=(a,b)=>b?gcd(b,a%b):a;
 const duration=texts.map(e=>(blinkFrames(e.props.blinkOnFrames)+blinkFrames(e.props.blinkOffFrames))*100).concat(base.duration?[base.duration]:[]).reduce((a,b)=>a*b/gcd(a,b),1);
 if(duration>2000)throw new Error('文字闪烁与其他动画的共同循环超过20帧；请调整亮/灭帧数，使总周期可在20帧内循环（例如5亮5灭）');
 return {delay:100,count:duration/100,duration};
}
function baseAnimationPlan(scene){
 const animated=scene.elements.filter(animatedBar),geometry=scene.elements.filter(e=>e.type==='geometry'&&!e.props?.hidden&&e.props?.rotate!==false),blinking=scene.elements.some(e=>!e.props?.hidden&&e.type==='clock'&&(e.props?.blinkColon??e.props?.seconds??false));
 if(!animated.length&&!geometry.length)return {delay:blinking?500:null,count:blinking?2:1,duration:blinking?1000:0};
 // The device accepts >=100ms and <=20 component frames. Geometry gets a
 // 100ms common sampling grid; sample decorative stripes on that same grid
 // instead of taking a 25ms GCD and accidentally producing 80 frames.
 if(geometry.length){const duration=geometry.some(e=>e.props?.rotationSpeed!=='fast')||animated.some(e=>barCycleMs(e.props)===2000)?2000:1000;return {delay:100,count:duration/100,duration};}
 const gcd=(a,b)=>b?gcd(b,a%b):a;
 const geometryCycles=geometry.map(e=>e.props?.rotationSpeed==='fast'?1000:2000);
 const duration=[...animated.map(e=>barCycleMs(e.props)),...geometryCycles,...(blinking?[1000]:[])].reduce((a,b)=>a*b/gcd(a,b),1);
 // Four motion poses per cycle; adapt the common grid instead of storing 100ms holds.
 const delay=[...animated.map(e=>barCycleMs(e.props)/4),...geometryCycles.map(c=>c/8),...(blinking?[500]:[])].reduce(gcd);
 return {delay,count:duration/delay,duration};
}
// Only erase stripes inside the filled area; outline and progress endpoint stay fixed.
export function flowBar(ctx,x,y,w,h,p,data={}){
 if(!['horizontal','vertical'].includes(p?.barAnimation)||w<1||h<1)return;
 const bright=Math.max(1,Math.min(8,Math.floor(Number(p.barWidth)||4))),count=bright+2,time=data.animationTime??data.now??Date.now(),cycle=barCycleMs(p),pose=Math.floor(((time%cycle+cycle)%cycle)*4/cycle),phase=Math.floor((p.barDirection==='right'?(4-pose)%4:pose)*count/4);
 // Keep the legacy 'vertical' scene value, now displayed and rendered as diagonal.
 const slope=p.barSlope==='backslash'?-1:1;
 for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)if((((p.barAnimation==='horizontal'?xx:xx+slope*yy)+phase)%count+count)%count<2)ctx.pixel(x+xx,y+yy,0);
}
