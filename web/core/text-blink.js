export const textBlinkSchema=[
 {name:'textBlink',label:'文字闪烁',type:'boolean',default:false,group:'文字闪烁'},
 {name:'blinkOnFrames',label:'显示帧数（每帧100ms）',type:'number',default:5,min:1,max:10,group:'文字闪烁',visibleWhen:{name:'textBlink',value:true}},
 {name:'blinkOffFrames',label:'熄灭帧数（每帧100ms）',type:'number',default:5,min:1,max:10,group:'文字闪烁',visibleWhen:{name:'textBlink',value:true}}
];
export const blinkingText=e=>['text','unicode-text'].includes(e.type)&&e.props?.textBlink===true&&!e.props?.hidden;
export const blinkFrames=v=>Math.max(1,Math.min(10,Math.floor(Number(v)||5)));
export function textVisible(e,data){if(!blinkingText(e))return true;const on=blinkFrames(e.props.blinkOnFrames),off=blinkFrames(e.props.blinkOffFrames),time=data.animationTime??data.now??0;return ((Math.floor(time/100)%(on+off))+(on+off))%(on+off)<on;}
