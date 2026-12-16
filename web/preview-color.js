import {createAppearanceEstimator} from './core/color-calibration.js';
let lastProfile,lastMode,profileCache,estimate,colorCache=new Map();
export function previewMode(){try{return localStorage.getItem('pixelbar-preview-color-mode')==='raw'?'raw':'estimated';}catch{return 'estimated';}}
export function previewColor(hex,target='screen'){
 return previewColorResolver()(hex,target);
}
// Snapshot settings once per animation frame rather than reread storage per LED.
export function previewColorResolver(){
 try{const mode=previewMode();if(mode==='raw')return hex=>hex;const raw=localStorage.getItem('pixelbar-appearance-calibration-v1');if(raw!==lastProfile||mode!==lastMode){profileCache=JSON.parse(raw||'null');estimate=createAppearanceEstimator(profileCache);lastProfile=raw;lastMode=mode;colorCache.clear();}return (hex,target='screen')=>{try{const key=target+hex;if(!colorCache.has(key)){if(colorCache.size>=2048)colorCache.clear();colorCache.set(key,estimate(hex,target));}return colorCache.get(key);}catch{return hex;}};}catch{return hex=>hex;}
}
export function colorModeControl(){
 const label=document.createElement('label');label.className='preview-color-mode';label.append(document.createTextNode('预览颜色 '));
 const select=document.createElement('select');select.setAttribute('aria-label','预览颜色模式');
 for(const [value,text] of [['estimated','外观估计'],['raw','发送 RGB']]){const option=document.createElement('option');option.value=value;option.textContent=text;select.append(option);}
 const update=()=>select.value=previewMode();update();select.onchange=()=>{try{localStorage.setItem('pixelbar-preview-color-mode',select.value);}catch{}document.dispatchEvent(new Event('preview-color-change'));};document.addEventListener('preview-color-change',update);label.append(select);return label;
}
