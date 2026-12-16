import {hexRGB} from './color-calibration.js';
export const defaultColorPresets=['#FFFFFF','#FF0000','#FF8000','#FFFF00','#00FF00','#00FFFF','#0000FF','#8000FF'];
export function validateColorPresets(value){
 if(value?.version!==1)throw new Error('颜色预设格式无效');
 const result={version:1};for(const target of ['screen','lighting']){const colors=value[target]??[];if(!Array.isArray(colors)||colors.length>32)throw new Error('每组最多32个自定义颜色');result[target]=[...new Set(colors.map(color=>{hexRGB(color);return color.toUpperCase();}))];}return result;
}
export function addColorPreset(value,target,color){if(!['screen','lighting'].includes(target))throw new Error('颜色预设对象无效');hexRGB(color);const next=validateColorPresets(value),normalized=color.toUpperCase();if(!defaultColorPresets.includes(normalized)&&!next[target].includes(normalized))next[target].push(normalized);return validateColorPresets(next);}
