// One property contract for the inspector and the independent component window.
export function componentSchema(manifest){
 const schema=manifest?.schema||manifest?.properties||[];
 const items=Array.isArray(schema)?schema:Object.entries(schema.properties||schema).map(([name,p])=>({name,...p,type:p.type==='string'?'text':p.type,...(p.enum?{type:'select',options:p.enum}:{})}));
 return items.map((p,i)=>({...p,name:p.name||p.key,_index:i})).sort((a,b)=>groupRank(a)-groupRank(b)||(a.order??a._index)-(b.order??b._index));
}
export function propertyGroup(p){
 if(p.group)return p.group;
 if(/^(primary|secondary)(Countdown|Date|Time)$/.test(p.name)||['window','showWindow','showCountdown','showDate','showTime'].includes(p.name))return '重置时间';
 if(['totalWidth','barHeight','barStyle','barGap','showBar'].includes(p.name))return '进度条尺寸与外观';
 if(p.name.startsWith('bar'))return '进度条动画';
 return '内容与显示';
}
function groupRank(p){const rank=['计时设置','内容与显示','重置时间','进度条尺寸与外观','进度条动画'].indexOf(propertyGroup(p));return rank<0?5:rank;}
export function propertyVisible(property,props={},schema=[]){
 const conditions=property.visibleWhen?[property.visibleWhen].flat():[];
 return conditions.every(c=>{const value=props[c.name]??schema.find(p=>p.name===c.name)?.default;return Object.hasOwn(c,'not')?value!==c.not:Array.isArray(c.values)?c.values.includes(value):value===c.value;});
}
