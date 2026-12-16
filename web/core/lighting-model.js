export const lightingEffects=[
 {id:'solid',name:'纯色',description:'固定单色，适合与屏幕搭配',color:true,speed:false},
 {id:'breathing',name:'呼吸',description:'单色明暗循环',color:true,speed:true},
 {id:'tide',name:'潮汐',description:'整条同色 · RGB循环换色并呼吸',color:false,speed:true},
 {id:'rainbow',name:'彩色波纹',description:'整条同色 · 常亮RGB循环换色',color:false,speed:false},
 {id:'shadow',name:'光影',description:'固定彩虹 · 横扫后中心展开（近似）',color:false,speed:false},
 {id:'dynamic',name:'动态光影',description:'固定彩虹 · 中心常亮，左右展开收回',color:false,speed:false}
];
export function settingsPayload(baseline,draft){
 const updates={},same=(a,b)=>String(a??'').toLowerCase()===String(b??'').toLowerCase();
 if(baseline.screen?.supported!==false&&baseline.screen?.color&&!same(baseline.screen.color,draft.screen.color))updates.screen={color:draft.screen.color};
 if(baseline.lighting?.supported===true){const original=baseline.lighting,next=draft.lighting,effect=lightingEffects.find(e=>e.id===next.effect),keys=['enabled','brightness','effect',...(effect?.color?['color']:[]),...(effect?.speed?['speed']:[])];
  if(keys.some(key=>!same(original[key],next[key])))updates.lighting={color:next.color,brightness:next.brightness,enabled:next.enabled,effect:next.effect,...(effect?.speed?{speed:next.speed}:{})};
 }
 return updates;
}
