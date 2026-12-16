import {hexRGB,rgbHex,validateCalibration} from './color-calibration.js';
export const calibrationHues=[['red','红',0],['orange','橙',30],['yellow','黄',60],['green','绿',120],['cyan','青',180],['blue','蓝',240],['violet','紫',270]];
export function calibrationChart(steps=4,mode='saturation'){
 if(!['saturation','brightness'].includes(mode))throw new Error('色卡类型无效');
 if(mode==='brightness')steps=5;
 if(![3,4,5].includes(Number(steps)))throw new Error('色卡档数需要3、4或5');
 const levels=Array.from({length:Number(steps)},(_,i)=>Math.round((i+1)/Number(steps)*100));
 const rows=calibrationHues.map(([id,name,hue])=>({id,name,kind:mode,cells:levels.map(level=>{
  const h=hue/60,s=level/100,x=1-Math.abs(h%2-1),base=[[1,x,0],[x,1,0],[0,1,x],[0,x,1],[x,0,1],[1,0,x]][Math.floor(h)];
  return {id:`${mode}-${id}-${level}`,name:`${name} · ${mode==='brightness'?'明度 V':'饱和度'} ${level}%`,level,input:rgbHex(base.map(v=>(mode==='brightness'?v*s:v*s+1-s)*255))};
 })}));
 rows.push({id:'white',name:'白 / 灰',kind:'brightness',cells:levels.map(level=>({id:`white-${level}`,name:`白 / 灰 · 亮度 ${level}%`,level,input:rgbHex([1,1,1].map(()=>255*level/100))}))});return {steps:Number(steps),levels,rows};
}
export function calibrationSample(profile,target,input){return profile.samples.find(s=>s.target===target&&s.input.toUpperCase()===input.toUpperCase());}
export function copyScreenCalibrationToLighting(profile){
 const next=validateCalibration(profile),existing=new Set(next.samples.filter(s=>s.target==='lighting').map(s=>s.input));
 const extra=next.samples.filter(s=>s.target==='screen'&&!existing.has(s.input)).map(s=>({...s,target:'lighting'}));
 if(!next.samples.some(s=>s.target==='screen'))throw new Error('还没有屏幕校准样本');
 return validateCalibration({...next,samples:[...next.samples,...extra]});
}
export function saveCalibrationSample(profile,target,input,observed){
 hexRGB(input);hexRGB(observed);return validateCalibration({...profile,samples:[...profile.samples.filter(s=>!(s.target===target&&s.input.toUpperCase()===input.toUpperCase())),{target,input,observed}]});
}
export function validateChart(value={}){
 const steps=Number(value.steps??4),mode=value.mode??'saturation';calibrationChart(steps);calibrationChart(steps,mode);if(!Array.isArray(value.extras??[])||(value.extras??[]).length>8)throw new Error('最多8个额外色卡');
 const extras=(value.extras??[]).map((e,i)=>{hexRGB(e.input);return {id:String(e.id||'extra-'+i).slice(0,64),name:String(e.name||'额外色卡').slice(0,32),input:e.input.toUpperCase()};});
 return {version:1,steps,mode,extras};
}
export function calibrationTestPayload(settings,target,input){
 hexRGB(input);if(target==='screen'){if(settings.screen?.supported!==true)throw new Error('屏幕颜色能力未确认');return {screen:{color:input}};}
 if(target!=='lighting'||settings.lighting?.supported!==true)throw new Error('机身灯光能力未确认');
 const l=settings.lighting;if(l.effect!=='solid'||l.enabled!==true)throw new Error('请先将机身灯光设为纯色并开启，再显示校准色');
 return {lighting:{color:input,brightness:l.brightness,enabled:l.enabled,effect:l.effect}};
}
