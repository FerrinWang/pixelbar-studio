import {overlaps} from './component-draft.js';
export const DRAFT_KEY='pixelbar-studio-draft-v1';
export function componentCategory(type){return ['codex-quota','codex-reset','bilibili-fans','notification','data-value','example'].includes(type)?'data':['clock','text','unicode-text'].includes(type)?'text':'shape';}
export function sceneIssues(scene){
 const visible=scene.elements.filter(e=>!e.props?.hidden),issues=[];
 for(let i=0;i<visible.length;i++){
  const e=visible[i];
  if(e.props?.textMetrics?.clipped)issues.push({id:e.id,kind:'text',text:'文字超出内容框'});
  if(e.props?.textMetrics?.missing?.length)issues.push({id:e.id,kind:'font',text:'字体存在缺字'});
  if(e.type==='bilibili-fans'&&!/^[1-9]\d{0,19}$/.test(String(e.props?.uid||'').trim()))issues.push({id:e.id,kind:'data',text:'尚未填写有效 B站 UID'});
  for(let j=i+1;j<visible.length;j++)if(!['rectangle'].includes(e.type)&&visible[j].type!=='rectangle'&&overlaps(e,visible[j]))issues.push({id:e.id,other:visible[j].id,kind:'overlap',text:'与另一图层重叠（可能是有意叠放）'});
 }
 return issues;
}
export function snapPosition(element,position,elements,enabled=false){
 const {width:w,height:h}=element;let {x,y}=position;
 if(enabled){const xs=[0,(256-w)/2,256-w],ys=[0,(32-h)/2,32-h];for(const e of elements){if(e.id!==element.id&&!e.props?.hidden){xs.push(e.x,e.x+e.width,e.x-w,e.x+e.width-w);ys.push(e.y,e.y+e.height,e.y-h,e.y+e.height-h);}}
  const closest=(value,list)=>list.reduce((a,b)=>Math.abs(b-value)<Math.abs(a-value)?b:a,list[0]);const sx=closest(x,xs),sy=closest(y,ys);if(Math.abs(sx-x)<=1)x=sx;if(Math.abs(sy-y)<=1)y=sy;
 }
 return {x:Math.max(0,Math.min(256-w,Math.round(x))),y:Math.max(0,Math.min(32-h,Math.round(y)))};
}
export function draftCandidate(raw,saved){
 try{const value=JSON.parse(raw);if(value.version!==1||!value.scene||value.scene.schemaVersion!==1||value.scene.width!==256||value.scene.height!==32||!Array.isArray(value.scene.elements)||value.scene.elements.length>128||JSON.stringify(value.scene)===JSON.stringify(saved))return null;return value;}catch{return null;}
}
