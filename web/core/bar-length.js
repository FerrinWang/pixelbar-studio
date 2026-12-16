// The editable total includes the optional 2px inset on each side.
export function barContentWidth(element,min=8){
 const value=Number(element.props?.totalWidth);
 if(!Number.isFinite(value)||value<=0)return null;
 return Math.max(min,Math.min(256,Math.floor(value)))-(element.props.frameEnabled?4:0);
}
export function barLengthProperty(value,min=8){return {name:'totalWidth',label:'组件总长度（像素，含边框）',type:'number',default:value,min,max:256};}
