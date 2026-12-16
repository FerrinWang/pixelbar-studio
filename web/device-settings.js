import {setupDevicePreview} from './device-preview.js';
import {lightingEffects,settingsPayload} from './core/lighting-model.js';
import {calibrationTestPayload} from './core/calibration-chart.js';
import {defaultColorPresets,validateColorPresets,addColorPreset} from './core/color-presets.js';
export async function setupDeviceSettings({api,message,onScreenColor,getFrame}){
 const panel=document.createElement('section');panel.className='settings-panel lighting-workspace';
 panel.innerHTML='<div class="device-page-title"><div><h2>设备与灯光</h2><p>先在网页预览，确认后再应用到音响。</p></div><span class="device-edit-state" role="status">正在读取设备…</span></div><div class="settings-rows"></div><div class="device-apply-bar"><span class="device-save-hint">尚未读取设备</span><div class="actions"><button data-read>重新读取</button><button data-revert>撤销未应用修改</button><button data-apply class="primary">应用到设备</button></div></div>';
 document.querySelector('.device-panel').after(panel);
 const rows=panel.querySelector('.settings-rows'),controls={},state=panel.querySelector('.device-edit-state'),hint=panel.querySelector('.device-save-hint'),save=panel.querySelector('[data-apply]'),read=panel.querySelector('[data-read]'),revert=panel.querySelector('[data-revert]');
 const card=(name,description)=>{const row=document.createElement('section');row.className='settings-row device-control-card';const h=document.createElement('h3'),p=document.createElement('p');h.textContent=name;p.textContent=description;row.append(h,p);rows.append(row);return row;};
 function control(row,id,label,type,value){const wrap=document.createElement('label'),text=document.createElement('span'),input=document.createElement('input');text.textContent=label;input.id=id;input.type=type;input.setAttribute('aria-label',label);if(type==='checkbox')input.checked=value;else input.value=value;wrap.append(text,input);row.append(wrap);controls[id]=input;return input;}
 const screen=card('像素屏颜色','只控制屏幕文字与图形的颜色，独立于机身灯光。');control(screen,'screen-color','屏幕发送颜色','color','#66afff');
 const effects=card('机身灯效','选择效果，再调整这个效果支持的参数。');control(effects,'lighting-enabled','机身灯光开关','checkbox',true);
 const select=document.createElement('select');select.id='lighting-effect';select.setAttribute('aria-label','灯光效果');select.hidden=true;controls['lighting-effect']=select;effects.append(select);
 const grid=document.createElement('div');grid.className='lighting-effect-grid';grid.setAttribute('role','group');grid.setAttribute('aria-label','选择机身灯效');effects.append(grid);
 for(const item of lightingEffects){const option=document.createElement('option');option.value=item.id;option.textContent=item.name;select.append(option);const b=document.createElement('button');b.type='button';b.dataset.effect=item.id;b.innerHTML='<span class="effect-swatch" aria-hidden="true"></span><strong></strong><small></small>';b.querySelector('strong').textContent=item.name;b.querySelector('small').textContent=item.description;b.onclick=()=>{select.value=item.id;changed();};grid.append(b);}
 const current=document.createElement('option');current.value='current';current.textContent='当前固件效果';select.append(current);
 const parameters=card('灯效参数','网页示意不等于固件的精确播放轨迹。');control(parameters,'lighting-color','机身发送颜色','color','#66afff');const brightness=control(parameters,'lighting-brightness','机身亮度','range',100);brightness.min=10;brightness.max=100;brightness.step=10;
 const speed=control(parameters,'lighting-speed','灯效速度','range',8);speed.min=1;speed.max=10;speed.step=1;
 const effectHint=document.createElement('p');effectHint.className='effect-capability-note';parameters.append(effectHint);
 const firmwarePalette=document.createElement('div');firmwarePalette.className='firmware-color-preview';firmwarePalette.hidden=true;firmwarePalette.innerHTML='<span>RGB 自动配色</span><div class="firmware-palette-strip" aria-label="灯效基础配色"></div><small>基础配色示意，不随熄灭阶段变黑；由固件配色，不能手动指定。</small>';controls['lighting-color'].parentElement.after(firmwarePalette);
 const presetKey='pixelbar-device-color-presets-v1';let presets=validateColorPresets({version:1});
 try{const raw=localStorage.getItem(presetKey);if(raw)presets=validateColorPresets(JSON.parse(raw));}catch{message('自定义颜色预设读取失败，原数据未覆盖',true);}
 for(const [row,id] of [[screen,'screen-color'],[parameters,'lighting-color']]){
  const hex=document.createElement('input');hex.type='text';hex.className='device-hex';hex.setAttribute('aria-label',id==='screen-color'?'屏幕颜色 HEX':'机身颜色 HEX');hex.maxLength=7;hex.spellcheck=false;
  controls[id].parentElement.append(hex);hex.oninput=()=>{if(/^#[0-9a-f]{6}$/i.test(hex.value)){controls[id].value=hex.value;hex.setCustomValidity('');changed();}else{hex.setCustomValidity('请输入 #RRGGBB');save.disabled=true;state.textContent='颜色格式无效';}};
  const target=id==='screen-color'?'screen':'lighting',name=target==='screen'?'屏幕':'机身',swatches=document.createElement('div');swatches.className='device-color-swatches';
  const actions=document.createElement('div');actions.className='actions device-preset-actions';const add=document.createElement('button'),manage=document.createElement('details'),summary=document.createElement('summary'),list=document.createElement('div');add.type='button';add.textContent='＋ 保存当前颜色为预设';add.setAttribute('aria-label',name+'新增颜色预设');summary.textContent='管理自定义预设';manage.append(summary,list);actions.append(add,manage);controls[id].parentElement.after(swatches,actions);
  function store(next){localStorage.setItem(presetKey,JSON.stringify(next));presets=next;render();changed();}
  function render(){swatches.replaceChildren();list.replaceChildren();for(const color of [...defaultColorPresets,...presets[target]]){const b=document.createElement('button');b.type='button';b.style.background=color;b.title=color;b.setAttribute('aria-label',name+'颜色 '+color);b.onclick=()=>{controls[id].value=color;changed();};swatches.append(b);}for(const color of presets[target]){const remove=document.createElement('button');remove.type='button';remove.textContent='删除 '+color;remove.setAttribute('aria-label',name+'删除预设 '+color);remove.onclick=()=>{try{store({...presets,[target]:presets[target].filter(c=>c!==color)});}catch(e){message(e.message,true);}};list.append(remove);}if(!presets[target].length)list.textContent='还没有自定义预设';}
  add.onclick=()=>{try{if(!hex.reportValidity())return;const next=addColorPreset(presets,target,controls[id].value);store(next);message('颜色预设已保存到此浏览器，不写入设备');}catch(e){message(e.message,true);}};render();
 }
 const match=document.createElement('button');match.type='button';match.textContent='沿用像素屏颜色';match.onclick=()=>{controls['lighting-color'].value=controls['screen-color'].value;changed();};controls['lighting-color'].parentElement.after(match);
 const appearance=setupDevicePreview({panel,controls,getFrame,message,api,showTestColor});
 // Keep manual calibration out of the everyday lighting flow, without removing it.
 const calibration=panel.querySelector('.calibration-editor');panel.append(calibration);
 panel.prepend(panel.querySelector('.device-page-title'));
 const preview=panel.querySelector('.device-preview');rows.before(preview);preview.querySelector('.device-preview-controls').append(state);panel.querySelector('.device-page-title').remove();
 let settings={screen:{supported:false},lighting:{supported:false}},busy=false,loaded=false,error='';
 const draft=()=>({screen:{color:controls['screen-color'].value},lighting:{color:controls['lighting-color'].value,brightness:Number(brightness.value),enabled:controls['lighting-enabled'].checked,effect:select.value,speed:Number(speed.value)}});
 function changed(){
  const effect=lightingEffects.find(e=>e.id===select.value),supported=settings.lighting?.supported===true,on=controls['lighting-enabled'].checked,updates=settingsPayload(settings,draft());
  for(const b of grid.children){b.setAttribute('aria-pressed',String(b.dataset.effect===select.value));b.disabled=busy||!supported||Array.isArray(settings.lighting.effects)&&!settings.lighting.effects.includes(b.dataset.effect);}
  controls['screen-color'].disabled=busy||!loaded||settings.screen?.supported===false;
  for(const id of ['lighting-enabled','lighting-brightness'])controls[id].disabled=busy||!supported;
  controls['lighting-color'].disabled=busy||!supported||!on||!effect?.color;speed.disabled=busy||!supported||!on||!effect?.speed;match.disabled=controls['lighting-color'].disabled;
  const automatic=!!effect&&!effect.color;firmwarePalette.hidden=!automatic;controls['lighting-color'].parentElement.hidden=automatic;match.hidden=automatic;parameters.querySelector('.device-color-swatches').hidden=automatic;parameters.querySelector('.device-preset-actions').hidden=automatic;
  for(const [row,id] of [[screen,'screen-color'],[parameters,'lighting-color']]){const hex=row.querySelector('.device-hex');if(document.activeElement!==hex)hex.value=controls[id].value.toUpperCase();hex.disabled=controls[id].disabled;for(const b of row.querySelectorAll('.device-color-swatches button')){b.disabled=controls[id].disabled;b.setAttribute('aria-pressed',String(b.title.toLowerCase()===controls[id].value.toLowerCase()));}}
  for(const input of [brightness,speed]){let output=input.parentElement.querySelector('output');if(!output){output=document.createElement('output');input.parentElement.append(output);}output.textContent=input===brightness?brightness.value+'%':speed.value+' / 10';}
  effectHint.textContent=!supported?'灯光能力未确认；请连接设备后重新读取。':!on?'机身灯光已关闭；像素屏仍独立显示。':!effect?'当前固件效果未映射；可读取或选择已支持效果。':effect.color?(effect.speed?'支持自选颜色与速度。':'支持自选颜色；纯色没有速度参数。'):(effect.speed?'颜色由固件生成；仅速度可调。':'配色和播放速度由固件生成，不支持自选。');
  const dirty=Object.keys(updates).length>0;state.textContent=busy?'正在与设备通信…':error||(!loaded?'设备尚未读取':dirty?'预览中 · 尚未应用':'与已读取设备设置一致');state.dataset.dirty=String(dirty);hint.textContent=dirty?'当前改动只在网页预览，点击应用后才写设备。':'屏幕与机身分别控制；应用时只发送改变的部分。';save.disabled=busy||!loaded||!dirty;revert.disabled=busy||!dirty;read.disabled=busy;onScreenColor(controls['screen-color'].value);
 }
 function apply(data){settings=structuredClone(data);loaded=true;error='';appearance.useDeviceSettings(data);for(const [id,value] of Object.entries({'screen-color':data.screen?.color||'#66afff','lighting-color':data.lighting?.color||'#66afff','lighting-brightness':data.lighting?.brightness??100,'lighting-effect':data.lighting?.effect||'current','lighting-speed':data.lighting?.speed||8}))controls[id].value=value;controls['lighting-enabled'].checked=data.lighting?.enabled!==false;changed();}
 async function showTestColor(target,color){
  if(busy||!loaded)throw new Error('请等待设备读取完成');
  if(Object.keys(settingsPayload(settings,draft())).length&&!confirm('显示测试色只发送这一种颜色，并撤销其他尚未应用的网页灯光修改，是否继续？'))return null;
  busy=true;changed();try{const before=await api('/api/device-settings'),updates=calibrationTestPayload(before,target,color);await api('/api/device-settings',updates,'PUT');const after=await api('/api/device-settings');if(after[target]?.color?.toUpperCase()!==color.toUpperCase())throw new Error('设备读回颜色与测试色不一致，请检查连接后重试');apply(after);return {previousColor:before[target].color};}catch(e){error='测试色写入或确认失败 · 请重新读取';throw e;}finally{busy=false;changed();}
 }
 for(const control of Object.values(controls)){control.disabled=true;control.addEventListener('input',changed);control.addEventListener('change',changed);}
 revert.onclick=()=>apply(settings);
 read.onclick=async()=>{if(Object.keys(settingsPayload(settings,draft())).length&&!confirm('重新读取会放弃尚未应用的网页灯光修改，是否继续？'))return;busy=true;changed();try{apply(await api('/api/device-settings'));}catch(e){error='读取失败 · 请检查连接后重试';message(e.message,true);}finally{busy=false;changed();}};
 save.onclick=async()=>{const updates=settingsPayload(settings,draft());if(!Object.keys(updates).length)return;busy=true;changed();try{await api('/api/device-settings',updates,'PUT');apply(await api('/api/device-settings'));message('设备设置已应用并读回确认');}catch(e){error='应用或确认失败 · 请重新读取核对';message(e.message,true);}finally{busy=false;changed();}};
 try{apply(await api('/api/device-settings'));}catch(e){error='读取失败 · 可重新读取';message(e.message,true);changed();}
}
