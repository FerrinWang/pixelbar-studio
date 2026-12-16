// Appearance-only approximation from the user's observations; not firmware timing.
const wrap=(n,d)=>((n%d)+d)%d;
const smooth=(a,b,x)=>{const p=Math.max(0,Math.min(1,(x-a)/(b-a)));return p*p*(3-2*p);};
export function hueColor(hue){
 const h=wrap(hue,1)*6,x=1-Math.abs(h%2-1),colors=[[1,x,0],[x,1,0],[0,1,x],[0,x,1],[x,0,1],[1,0,x]],rgb=colors[Math.floor(h)];
 return '#'+rgb.map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('').toUpperCase();
}
export function lightingPreview(effect,time=0,color='#FFFFFF',count=49){
 const t=Number.isFinite(time)?time:0,step=wrap(t,6)/1.5,phase=Math.floor(step),p=step-phase,breath=(1-Math.cos(wrap(t,3)/3*Math.PI*2))/2;
 let stage=effect==='tide'?'整条RGB换色并呼吸':effect==='rainbow'?'整条常亮RGB换色':effect==='breathing'?'单色呼吸':'固定单色';
 if(effect==='dynamic')stage=['中心 → 左侧','左侧 → 中心','中心 → 右侧','右侧 → 中心'][phase]+' · 中心常亮';
 const shadowStep=wrap(t,9)/1.5,shadowPhase=Math.floor(shadowStep),q=shadowStep-shadowPhase;
 if(effect==='shadow')stage=['左 → 右','右 → 左','熄灭','中心 → 两侧','熄灭','熄灭'][shadowPhase]+' · 近似示意';
 const samples=Array.from({length:Math.max(3,count)},(_,i)=>{
  const x=i/(Math.max(3,count)-1),fixed=['shadow','dynamic'].includes(effect),rgb=fixed?hueColor(x*.82):['tide','rainbow'].includes(effect)?hueColor(t/9):color;
  let level=['breathing','tide'].includes(effect)?breath:1;
  if(effect==='dynamic'){
   const distance=phase===0?p:phase===1?1-p:phase===2?p:1-p;
   const centre=1-smooth(.025,.045,Math.abs(x-.5)),side=phase<2?x<=.5:x>=.5;
   level=Math.max(centre,side?1-smooth(distance*.5-.018,distance*.5+.018,Math.abs(x-.5)):0);
  }
  if(effect==='shadow'){
   // A short sweep band, followed by blackout and a centre-outward reveal.
   level=shadowPhase===0?1-smooth(.07,.12,Math.abs(x-q)):shadowPhase===1?(1-smooth(.07,.12,Math.abs(x-(1-q))))*(1-smooth(.88,1,q)):shadowPhase===3?(1-smooth(q*.5-.018,q*.5+.018,Math.abs(x-.5)))*(1-smooth(.88,1,q)):0;
  }
  return {color:rgb,level};
 });
 return {samples,stage};
}
