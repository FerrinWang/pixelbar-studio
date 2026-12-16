export const isTimer=p=>['countdown','countup'].includes(p?.progressMode);
export const timerSchema=[
 {name:'progressMode',label:'进度来源',type:'segmented',default:'countdown',group:'计时设置',options:[{value:'countdown',label:'倒计时'},{value:'countup',label:'正向计时'},{value:'manual',label:'手动数值'}]},
 ...[['durationDays','天',3650,0],['durationHours','小时',23,0],['durationMinutes','分钟',59,30]].map(([name,label,max,value])=>({name,label,type:'number',min:0,max,default:value,group:'计时设置',visibleWhen:{name:'progressMode',not:'manual'}})),
 {name:'showTimerText',label:'显示计时文字（天 / 时 / 分）',type:'boolean',default:true,group:'计时设置',visibleWhen:{name:'progressMode',not:'manual'}}
];
export function timerDuration(p){return ((Math.max(0,Math.min(3650,Number(p.durationDays)||0))*24+Math.max(0,Math.min(23,Number(p.durationHours)||0)))*60+Math.max(0,Math.min(59,Number(p.durationMinutes??30)||0)))*60000;}
export function timerState(p,now=Date.now()){
 const duration=timerDuration(p),running=Number(p.timerStartedAt)>0,elapsed=Math.max(0,Math.min(duration,(Number(p.timerElapsedMs)||0)+(running?Math.max(0,now-Number(p.timerStartedAt)):0))),remaining=Math.max(0,duration-elapsed),value=p.progressMode==='countup'?elapsed:remaining;
 const minutes=p.progressMode==='countup'?Math.floor(value/60000):Math.ceil(value/60000),days=Math.floor(minutes/1440),pad=v=>String(v).padStart(2,'0');
 return {duration,elapsed,remaining,running,complete:duration>0&&elapsed>=duration,ratio:duration>0?value/duration:0,text:(days?`${days}D `:'')+`${pad(Math.floor(minutes%1440/60))}:${pad(minutes%60)}`};
}
export function timerAction(p,action,now=Date.now()){
 const s=timerState(p,now);if(action==='reset')return {...p,timerStartedAt:null,timerElapsedMs:0};
 if(action==='pause')return {...p,timerStartedAt:null,timerElapsedMs:s.elapsed};
 if(!s.duration)throw new Error('请先设置大于零的计时时长');
 return {...p,timerElapsedMs:s.complete?0:s.elapsed,timerStartedAt:now};
}
