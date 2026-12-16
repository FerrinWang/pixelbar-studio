// Collection cadence is separate from device upload cadence.
export function autoUploadInterval(scene){
 const minuteDisplay=scene.elements.some(e=>{
  const p=e.props||{};if(p.hidden)return false;
  if(e.type==='clock')return true;
  if(e.type==='progress'&&['countdown','countup'].includes(p.progressMode)&&Number(p.timerStartedAt)>0)return true;
  if(e.type==='codex-reset')return p.showCountdown!==false;
  if(e.type==='codex-quota')return p.primaryCountdown===true||p.secondaryCountdown===true;
  return false;
 });
 return minuteDisplay?60000:300000;
}
export function autoUploadDue(scene,lastPush,now=Date.now()){
 return lastPush==null||now-lastPush>=autoUploadInterval(scene);
}
