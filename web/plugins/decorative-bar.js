import {barAnimationSchema} from '../core/bar-animation.js';
import {barAppearanceSchema,barHeight,drawBar} from '../core/bar-appearance.js';
import {barContentWidth,barLengthProperty} from '../core/bar-length.js';
export const manifest={apiVersion:1,id:'decorative-bar',name:'装饰进度条',category:'shape',description:'手动百分比 · 可编辑条纹、方向、速度和粗细',width:80,height:8,schema:[
 {name:'value',label:'手动进度（%）',type:'number',default:100,min:0,max:100},
 barLengthProperty(80),...barAppearanceSchema(8),...barAnimationSchema
]};
export function measure(e){return {width:barContentWidth(e)??e.width,height:barHeight(e.props,8)};}
export function render(ctx,e,data={}){const ratio=Math.max(0,Math.min(100,Number(e.props.value??100)||0))/100;drawBar(ctx,e.x,e.y,Math.min(e.width,barContentWidth(e)??e.width),Math.min(e.height,barHeight(e.props,8)),ratio,e.props,data);}
export default {manifest,render,measure};
