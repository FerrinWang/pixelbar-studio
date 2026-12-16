import {isTimer,timerState,timerAction} from './core/progress-timer.js';
export function timerControls({getElement,onChange,message=()=>{}}){
 const root=document.createElement('div');root.className='timer-controls';const status=document.createElement('p'),actions=document.createElement('div'),hint=document.createElement('small');actions.className='actions';hint.textContent='按分钟显示；添加／应用后保存场景，后台才会使用计时状态。';root.append(status,actions,hint);
 for(const [action,title] of [['start','开始 / 继续'],['pause','暂停'],['reset','重置']]){const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=()=>{try{onChange(timerAction(getElement().props,action));update();}catch(e){message(e.message,true);}};b.dataset.timerAction=action;actions.append(b);}
 function update(){const e=getElement();root.hidden=!isTimer(e.props);if(root.hidden)return;const s=timerState(e.props);status.textContent=`${s.complete?'已完成':s.running?'计时中':s.elapsed?'已暂停':'尚未开始'} · ${s.text} · ${Math.round(s.ratio*100)}%`;
 actions.querySelector('[data-timer-action=pause]').disabled=!s.running||s.complete;
 status.title='按真实开始时间计算，关闭网页后后台仍可继续。屏幕按分钟刷新，不显示精准秒；更改后需保存场景。';}
 update();const timer=setInterval(()=>{if(root.isConnected)update();else clearInterval(timer);},1000);return root;
}
