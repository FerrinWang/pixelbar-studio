let lastKey=null;
export function showAutoPushHistory(status){
 let panel=document.getElementById('auto-push-history');
 if(!panel){panel=document.createElement('details');panel.id='auto-push-history';const heading=document.createElement('summary');heading.textContent='自动推送记录 · 最新 10 条';const hint=document.createElement('p');hint.className='muted';hint.textContent='仅记录成功自动上传的完成时间，最新在上；不包含手动推送和提醒。';const list=document.createElement('ol');panel.append(heading,hint,list);document.getElementById('push-state').after(panel);}
 const items=status.autoPushHistory||[],key=JSON.stringify([items,status.autoPushHistoryError]);if(key===lastKey)return;lastKey=key;
 const list=panel.querySelector('ol');list.replaceChildren();
 if(!items.length){const empty=document.createElement('li');empty.textContent='暂无自动推送记录';list.append(empty);}
 for(const at of items){const row=document.createElement('li'),time=document.createElement('time');time.dateTime=new Date(at).toISOString();time.textContent=new Date(at).toLocaleString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});row.append(time);list.append(row);}
 panel.title=status.autoPushHistoryError?'记录保存失败：'+status.autoPushHistoryError:'';
}
