// Trusted local plugin template. Copy to extensions/plugins/my-component.mjs.
// No DOM, fetch, timers, Node APIs or side effects in a renderer.
export const manifest={
 apiVersion:1,id:'my-component',name:'我的像素组件',category:'data',
 description:'单文件插件模板 · 本地真实数据',width:64,height:12,
 schema:[
  {name:'label',label:'标签',type:'text',default:'VALUE',group:'内容与显示',order:1},
  {name:'showValue',label:'显示数值',type:'boolean',default:true,group:'内容与显示',order:2},
  {name:'scale',label:'数值字号',type:'number',min:1,max:3,default:1,group:'内容与显示',order:3,visibleWhen:{name:'showValue',value:true}}
 ]
};
function valueOf(data){const source=data.providers?.['my-source'];return source?.status==='live'?String(source.value?.count??'--'):'--';}
export function measure(element,data){const p=element.props,scale=Math.max(1,Math.min(3,Number(p.scale)||1));return {width:Math.max(1,String(p.label||'').length*4-1,p.showValue===false?0:(valueOf(data).length*4-1)*scale),height:p.showValue===false?5:7+5*scale};}
export function render(ctx,element,data){const {x,y,props:p}=element;ctx.text(p.label||'',x,y);if(p.showValue!==false)ctx.text(valueOf(data),x,y+7,p.scale||1);}
