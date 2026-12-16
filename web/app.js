import './theme.js';
import {builtins,registerPlugin,renderFrame,renderPlayback,normalizeScene,defaultScene,clamp,fitElement,measureElement} from './core/render.js';
import {explainError} from './core/status-messages.js';
import {setupStudioUX} from './studio-ux.js?v=20261107-lyrics-effects-1';
import {snapPosition} from './core/editor-tools.js';
import {freePlacement} from './core/component-draft.js';
import {setupDeviceSettings} from './device-settings.js';
import {setupLyrics} from './lyrics.js?v=20261107-lyrics-effects-1';
import {showAutoPushHistory} from './auto-push-history.js';
import {prepareText} from './text-raster.js';
import {setupAnimation} from './animation.js';
import {loadBitmapFonts} from './core/bitmap-fonts.js';
import {setupWorkbench} from './workbench.js?v=20261107-lyrics-effects-1';
import {openIconEditor} from './icon-editor.js';
import {setupUpdateNotice} from './update-notice.js';
import {openComponentPreview} from './component-preview.js';
import {componentSchema,propertyGroup as schemaGroup,propertyVisible} from './core/component-schema.js';
import {previewColor} from './preview-color.js';
import {timerControls} from './timer-controls.js';
import {captureImage} from './image-import.js';
import {openFontPicker} from './font-picker.js';
import {setupReminders} from './reminders.js';
const compactStyle=document.createElement('link');compactStyle.rel='stylesheet';compactStyle.href='/compact.css';document.head.append(compactStyle);
const $=id=>document.getElementById(id), clone=v=>JSON.parse(JSON.stringify(v));
let scene=clone(defaultScene),selected='quota',status={},lastSuccess=0,history=[],future=[],dirty=false,loading=false,frame=new Uint8Array(1024),lastFrame='',drag=null,plugins=[...builtins];
const canvas=$('canvas'),ctx=canvas.getContext('2d');
const inspectorGroups=new Map();
let screenColor=[102,175,255],studioReady=false,previewPausedAt=null;
const currentPreviewColor=()=>previewColor('#'+screenColor.map(v=>v.toString(16).padStart(2,'0')).join(''));
function message(text,error=false){$('message').textContent=text;$('message').classList.toggle('error',error);}
async function api(path,body,method=body===undefined?'GET':'POST'){
 const request=()=>fetch(path,{method,credentials:'same-origin',signal:AbortSignal.timeout(path==='/api/animation'||path==='/api/component-playback'||path==='/api/reminders/test'?135000:path==='/api/frame'||path==='/api/refresh'||path==='/api/device-settings'||path.startsWith('/api/lyrics/')?25000:8000),headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
 let r=await request();
 // Renew a rotated companion session without reloading an unsaved canvas.
 // A 403 is rejected before any mutation, so one retry is safe.
 if(r.status===403){await fetch('/',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(8000)});r=await request();}
 const text=await r.text();let result;try{result=text?JSON.parse(text):null;}catch{throw new Error(`${path}: 服务返回无效数据`);}if(!r.ok)throw new Error(explainError(result?.error||`${path}: ${r.status}`));return result;
}
function checkpoint(){history.push(clone(scene));if(history.length>80)history.shift();future=[];dirty=true;}
function current(){return scene.elements.find(e=>e.id===selected);}
function fitCurrent(e=current()){if(!e)return;const result=fitElement(e,{quota:status.quota,providers:status.providers,now:Date.now()});prepareText(scene);return result;}
function safeChange(){scene=normalizeScene(scene);for(const e of scene.elements)if(e.props.autoFit)fitCurrent(e);prepareText(scene);dirty=true;render();layers();inspector();statusView();}
function elementOutlines(){let overlay=$('element-outlines');if(!overlay){overlay=document.createElement('div');overlay.id='element-outlines';overlay.setAttribute('aria-hidden','true');$('canvas-wrap').insertBefore(overlay,$('selection'));}const ids=new Set(scene.elements.map(e=>e.id));for(const child of [...overlay.children])if(!ids.has(child.dataset.elementId))child.remove();for(const e of scene.elements){if(e.props.hidden){const old=[...overlay.children].find(child=>child.dataset.elementId===e.id);old?.remove();continue;}let box=[...overlay.children].find(child=>child.dataset.elementId===e.id);if(!box){box=document.createElement('div');box.className='element-outline';box.dataset.elementId=e.id;overlay.append(box);}Object.assign(box.style,{left:e.x/256*100+'%',top:e.y/32*100+'%',width:e.width/256*100+'%',height:e.height/32*100+'%'});box.classList.toggle('selected',e.id===selected);}}
function encode(bytes){let text='';for(const b of bytes)text+=String.fromCharCode(b);return btoa(text);}
function render(){try{const hex=currentPreviewColor(),color=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));for(const e of scene.elements)if(e.props.autoFit){const before=[e.x,e.y,e.width,e.height].join();fitCurrent(e);if(before!==[e.x,e.y,e.width,e.height].join())dirty=true;}frame=renderFrame(scene,{quota:status.quota,providers:status.providers,now:previewPausedAt??Date.now()});const img=ctx.createImageData(256,32);for(let y=0;y<32;y++)for(let x=0;x<256;x++){const on=(frame[(y>>3)*256+x]>>(y&7))&1,i=(y*256+x)*4;img.data[i]=on?color[0]:9;img.data[i+1]=on?color[1]:19;img.data[i+2]=on?color[2]:21;img.data[i+3]=255;}ctx.putImageData(img,0,0);if($('grid').checked&&$('canvas-wrap').clientWidth/256>=3){ctx.fillStyle='#0005';for(let x=0;x<256;x++)ctx.fillRect(x,0,.13,32);for(let y=0;y<32;y++)ctx.fillRect(0,y,256,.13);}elementOutlines();selection();}catch(e){message(`渲染失败：${e.message}`,true);}}
function selection(){const e=current(),box=$('selection');box.style.display=e&&!e.props.hidden?'block':'none';if(e)Object.assign(box.style,{left:e.x/256*100+'%',top:e.y/32*100+'%',width:e.width/256*100+'%',height:e.height/32*100+'%'});$('undo').disabled=!history.length;$('redo').disabled=!future.length;let note=$('draft-note');if(!note){note=document.createElement('p');note.id='draft-note';note.className='muted';$('push-state').after(note);}note.textContent=status.autoPush?(dirty?'有未保存修改 · 请先保存；内容变化后按最低间隔上传已保存场景':'自动更新已保存场景 · 有时间显示至少隔 1 分钟，否则至少 5 分钟'):(dirty?'本地草稿 · 保存后可供后台自动推送':'手动推送当前画布，自动推送使用已保存场景');note.style.color=dirty?'var(--orange)':'';}
function layers(){$('layers').replaceChildren();$('layer-count').textContent=scene.elements.length;$('duplicate').disabled=$('delete').disabled=!current();for(const e of [...scene.elements].reverse()){const row=document.createElement('div');row.className='layer'+(e.id===selected?' active':'');row.tabIndex=0;row.setAttribute('role','button');row.setAttribute('aria-label','选择图层：'+(e.props.layerName||plugins.find(p=>p.id===e.type)?.name||e.type));row.setAttribute('aria-pressed',String(e.id===selected));row.dataset.hidden=String(!!e.props.hidden);const title=document.createElement('span');title.textContent=e.props.layerName||plugins.find(p=>p.id===e.type)?.name||e.type;title.title=title.textContent;const size=document.createElement('small');size.textContent=`${e.width} × ${e.height}`;row.append(title,size);for(const [key,text,label] of [['hidden','◉','隐藏图层'],['locked','◇','锁定位置']]){const toggle=document.createElement('button');toggle.type='button';toggle.textContent=e.props[key]?(key==='hidden'?'○':'◆'):text;toggle.title=label;toggle.setAttribute('aria-label',label+'：'+title.textContent);toggle.setAttribute('aria-pressed',String(!!e.props[key]));toggle.onclick=event=>{event.stopPropagation();checkpoint();e.props[key]=!e.props[key];safeChange();};row.append(toggle);}for(const [text,delta] of [['↑',1],['↓',-1]]){const button=document.createElement('button');button.textContent=text;button.title='调整图层顺序';button.onclick=event=>{event.stopPropagation();const index=scene.elements.indexOf(e),target=index+delta;if(target<0||target>=scene.elements.length)return;checkpoint();[scene.elements[index],scene.elements[target]]=[scene.elements[target],scene.elements[index]];safeChange();};row.append(button);}row.onclick=()=>{selected=e.id;inspector();layers();selection();};row.onkeydown=event=>{if(event.target!==row)return;if(event.key==='Enter'||event.key===' '){event.preventDefault();row.onclick();}};$('layers').append(row);}}
function field(parent,name,label,type,value,onChange,extra={}){
 if(type==='segmented'){
  const group=document.createElement('div');group.className='property';const title=document.createElement('span');title.textContent=label;
  const buttons=document.createElement('div');buttons.className='mode-buttons';buttons.setAttribute('role','group');buttons.setAttribute('aria-label',label);
  for(const option of extra.options||[]){const button=document.createElement('button');button.type='button';button.textContent=option.label;button.setAttribute('aria-pressed',String(value===option.value));button.onclick=()=>onChange(option.value);buttons.append(button);}
  group.append(title,buttons);parent.append(group);return;
 }
 const wrap=document.createElement('label');wrap.className='property';const text=document.createElement('span');text.textContent=label;
 const input=document.createElement(type==='select'?'select':type==='textarea'?'textarea':'input');
 if(type==='textarea')input.rows=3;else if(type!=='select')input.type=type==='boolean'?'checkbox':type==='number'?'number':'text';
 if(type==='select')for(const option of extra.options||[]){const opt=document.createElement('option');opt.value=typeof option==='object'?option.value:option;opt.textContent=typeof option==='object'?option.label:option;input.append(opt);}
 if(type==='boolean')input.checked=!!value;else input.value=value??'';
 if(type==='number'){input.step=1;if(extra.min!==undefined)input.min=extra.min;if(extra.max!==undefined)input.max=extra.max;}
 input.name=name;input.disabled=extra.disabled===true;input.setAttribute('aria-label',label);
 if((type==='textarea'||type==='text')&&extra.preview){input.maxLength=256;let started=false;const preview=()=>{if(!started){checkpoint();started=true;}extra.preview(input.value);};input.oninput=event=>{if(!event.isComposing)preview();};input.oncompositionend=preview;input.onchange=()=>{started=false;render();statusView();};}
 else input.onchange=()=>onChange(type==='boolean'?input.checked:type==='number'?Number(input.value):input.value);
 wrap.append(text,input);parent.append(wrap);
}
function schemaOf(manifest){return componentSchema(manifest);}
function inspector(){
 const root=$('properties');root.replaceChildren();const e=current(),manifest=plugins.find(p=>p.id===e?.type);$('selected-title').textContent=manifest?.name||'元素属性';
 if(!e){const hint=document.createElement('p');hint.className='muted';hint.textContent='选择画布上的元素，或拖入一个组件。';root.append(hint);return;}
 const fineEdit=document.createElement('button');fineEdit.textContent='精细编辑…';fineEdit.type='button';fineEdit.title='在独立配置窗口中编辑原元素，确认后应用';fineEdit.disabled=!manifest;
 fineEdit.onclick=()=>openComponentPreview({manifest,schema:schemaOf(manifest),element:e,elements:scene.elements,getData:()=>({quota:status.quota,providers:status.providers,now:Date.now()}),onApply:updated=>{const index=scene.elements.findIndex(item=>item.id===e.id);if(index<0)return;checkpoint();scene.elements[index]={...updated,id:e.id,type:e.type};selected=e.id;safeChange();message('原元素已更新到本地草稿；保存后供后台使用');}});root.append(fineEdit);
 field(root,'layerName','图层名称','text',e.props.layerName||manifest?.name||e.type,v=>{checkpoint();e.props.layerName=String(v).slice(0,64);safeChange();},{preview:v=>{const target=scene.elements.find(item=>item.id===e.id);if(!target)return;target.props.layerName=String(v).slice(0,64);dirty=true;layers();statusView();}});
 const geometry=document.createElement('div');geometry.className='geometry';
 const placement=document.createElement('details');placement.className='placement-controls';placement.open=!['text','unicode-text','bilibili-fans','notification'].includes(e.type);
 const placementTitle=document.createElement('summary');placementTitle.textContent=`位置与尺寸 · ${e.width} × ${e.height}`;placement.append(placementTitle,geometry);root.append(placement);
 const frameTools=document.createElement('div');frameTools.className='frame-tools';
 field(frameTools,'frameEnabled','屏幕显示像素边框','boolean',e.props.frameEnabled,v=>{checkpoint();e.props.frameEnabled=v;if(v)fitCurrent(e);safeChange();});
 field(frameTools,'autoFit','框自动适配内容','boolean',e.props.autoFit,v=>{checkpoint();e.props.autoFit=v;if(v)fitCurrent(e);safeChange();});
 const fitBox=document.createElement('button');fitBox.textContent='框适配内容';fitBox.onclick=()=>{checkpoint();const result=fitCurrent(e);safeChange();message(result?.clipped?'内容超过 256 × 32，请缩小字号或简化内容':'素材框已适配内容',!!result?.clipped);};frameTools.append(fitBox);root.append(frameTools);
 for(const [name,label,max] of [['x','X 坐标',255],['y','Y 坐标',31],['width','实际框宽（自动适配时只读）',256],['height','实际框高（自动适配时只读）',32]])field(geometry,name,label,'number',e[name],v=>{checkpoint();e[name]=v;safeChange();},{min:name==='x'||name==='y'?0:1,max,disabled:e.props.locked&&['x','y'].includes(name)||e.props.autoFit&&['width','height'].includes(name)});
 const isText=e.type==='text'||e.type==='unicode-text',legacy=e.type==='unicode-text'&&(!e.props.fontId||e.props.fontId==='legacy')&&Array.isArray(e.props.pixels),tiny=e.type==='text'&&(!e.props.fontId||e.props.fontId==='tiny');
 if(isText){const browse=document.createElement('button');browse.type='button';browse.textContent='浏览字体样张…';browse.onclick=()=>openFontPicker({value:e.props.fontId,onSelect:id=>{checkpoint();e.props.fontId=id;safeChange();}});root.append(browse);}
 const groups={};function propertyGroup(key,title,open){if(!groups[key]){const details=document.createElement('details'),summary=document.createElement('summary');details.className='property-group';summary.textContent=title;details.open=inspectorGroups.get(e.id+key)??open;details.ontoggle=()=>inspectorGroups.set(e.id+key,details.open);details.append(summary);root.append(details);groups[key]=details;}return groups[key];}
 for(const property of schemaOf(manifest)){
  const p={...property},name=p.name||p.key;if(!name)continue;
  if(!propertyVisible(p,e.type==='progress'?{progressMode:'manual',...e.props}:e.props,schemaOf(manifest)))continue;
  if(e.type==='progress'&&name==='progressMode'&&!Object.hasOwn(e.props,name))p.default='manual';
  if(name==='totalWidth'&&e.type!=='codex-reset'&&!Object.hasOwn(e.props,'totalWidth'))p.default=e.width;
  if(name==='barGap'&&!Object.hasOwn(e.props,name))p.default=e.type==='codex-reset'?'0':'1';
  if(e.type==='image'&&!Object.hasOwn(e.props,name)&&['imageWidth','imageHeight'].includes(name))p.default=name==='imageWidth'?(e.props.sourceWidth||e.width):(e.props.sourceHeight||e.height);
  if(isText&&((name==='scale'&&!tiny)||(['pixelScale','lineGap'].includes(name)&&(tiny||legacy))))continue;
  if(name==='fontId'&&legacy)p.options=[{value:'legacy',label:'原有文字点阵（保留）'},...p.options];
  if(name==='pixelScale'){p.min=1;p.max=3;}if(name==='lineGap'){p.min=0;p.max=8;}
  if(e.type==='bilibili-fans'&&(name==='uid'||name==='label'))p.preview=v=>{e.props[name]=v;dirty=true;render();statusView();};
  if(name==='text'&&isText)p.preview=v=>{e.props.text=v;prepareText(scene);dirty=true;render();statusView();const hint=root.querySelector('.text-metrics'),m=e.props.textMetrics;if(hint&&m){hint.textContent=`文字需要 ${m.width} × ${m.height} 像素${m.clipped?' · 超出元素边界，请适应尺寸':''}${m.missing?.length?' · 缺字：'+m.missing.join(''):''}`;hint.classList.toggle('warning',m.clipped||!!m.missing?.length);}};
  const group=schemaGroup(p),target=propertyGroup(group,group,group!=='进度条动画'||['horizontal','vertical'].includes(e.props.barAnimation));
  field(target,name,p.label||p.title||name,p.type,e.type==='codex-reset'&&name==='showBar'&&!Object.hasOwn(e.props,'showBar')?false:name==='fontId'&&legacy?'legacy':e.props[name]??p.default,v=>{checkpoint();e.props[name]=p.type==='number'?clamp(v,p.min??-Infinity,p.max??Infinity):v;if(name==='totalWidth'||e.type==='bilibili-fans'&&name==='sizePreset'||e.type==='codex-quota'&&/^(primary|secondary)(Countdown|Date|Time)$/.test(name))fitCurrent(e);safeChange();},p);
 }
 if(['progress','codex-quota'].includes(e.type)){const hint=document.createElement('p'),size=measureElement(e,{quota:status.quota,now:Date.now()});hint.className='text-metrics';hint.textContent='组件总长度包含边框；用量条的总长度同时包含左侧标签区。缩短不会改变百分比或动画速度。'+(size.warning||'');hint.classList.toggle('warning',!!size.warning);root.append(hint);}
 if(e.type==='progress'){const controls=timerControls({getElement:()=>e,onChange:props=>{checkpoint();e.props=props;safeChange();},message});root.prepend(controls);const hint=document.createElement('p');hint.className='text-metrics';hint.textContent='天、时、分组成目标时长；倒计时显示剩余，正向计时显示已完成。开始或暂停后请保存场景，后台才会使用该状态。屏幕按分钟更新，不显示精准秒。';root.append(hint);}
 if(e.type==='codex-quota'){const hint=document.createElement('p');hint.className='text-metrics';hint.textContent='5H / WK 的倒计时、日期、时间分别开关；日期与时间使用本机时区，倒计时精确到分钟。缺少真实重置时间时显示 --；开启全部字段再加边框可能超过屏幕高度。';root.append(hint);}
 if(e.type==='codex-reset'){const hint=document.createElement('p');hint.className='text-metrics';const size=measureElement(e,{quota:status.quota,now:Date.now()});hint.textContent='文字与进度条同排，固定总宽度含边框。文字多时条变短，文字少时条变长；进度按重置周期剩余时间，时长未知显示 ?。旧组件开启进度条或修改总宽度后使用新单排布局。'+(size.warning||'');hint.classList.toggle('error',!!size.warning);root.append(hint);}
 if(isText&&!tiny){
  const metrics=e.props.textMetrics,hint=document.createElement('p');hint.className='text-metrics';
  hint.textContent=legacy?'原有文字点阵已保留。切换字体后使用新的原生点阵渲染。':metrics?`文字需要 ${metrics.width} × ${metrics.height} 像素${metrics.clipped?' · 超出元素边界，请适应尺寸':''}${metrics.missing?.length?' · 缺字：'+metrics.missing.join(''):''}`:'选择字体后按原生像素绘制。';
  hint.classList.toggle('warning',!!metrics?.clipped||!!metrics?.missing?.length);root.append(hint);
  if(!legacy){const fitButton=document.createElement('button');fitButton.textContent='适应文字尺寸';fitButton.onclick=()=>{checkpoint();fitCurrent(e);safeChange();};root.append(fitButton);}
 }
 if(e.type==='image'){const button=document.createElement('button');button.textContent='导入图片 · 转为单色';button.onclick=()=>$('image-file').click();root.append(button);}
 if(e.type==='bilibili-fans'){
  const editIcon=document.createElement('button');editIcon.textContent='编辑小／中／大号图标';editIcon.className='edit-icon-button';editIcon.onclick=()=>openIconEditor({overrides:e.props.iconOverrides,size:e.props.sizePreset||'medium',onApply:icons=>{const target=scene.elements.find(item=>item.id===e.id);if(!target)return;checkpoint();target.props.iconOverrides=icons;safeChange();message('图标已应用到当前组件；保存场景后供后台使用');}});root.append(editIcon);
  const hint=document.createElement('p');hint.className='text-metrics';hint.textContent='填写 UID 后可直接读取，无需先保存。保存后后台每 60 秒采集；最多三个账号。小电视＋完整数字，标题可隐藏或修改。';root.append(hint);
  const refresh=document.createElement('button');refresh.textContent='读取当前 UID 的粉丝数';refresh.onclick=async()=>{refresh.disabled=true;try{const uid=String(e.props.uid||'').trim();if(!/^[1-9]\d{0,19}$/.test(uid))throw new Error('请填写有效的数字 UID');await api('/api/refresh',{bilibiliUIDs:[uid]});await poll();const entry=status.providers?.bilibili?.value?.accounts?.[uid];message(entry?.follower!==undefined?`粉丝数：${entry.follower}${entry.status==='stale'?'（上次数据）':''}`:entry?.error||status.providerErrors?.bilibili||'暂未读到粉丝数，请稍后重试',!entry||entry.status!=='live');}catch(error){message(error.message,true);}finally{refresh.disabled=false;}};root.append(refresh);
 }
 if(e.type==='notification'){
  const hint=document.createElement('p');hint.className='text-metrics';hint.textContent='接入地址：POST /api/notifications。无消息时留空；可在通知结束后保留最近正文。保存组件并启用自动推送后，新消息先显示静音摘要，再回到含正文的待机画布。摘要最多15中文/32英文，正文自动换行；不读取系统通知。';root.append(hint);
  const test=document.createElement('button');test.textContent='发送预览通知';test.onclick=async()=>{test.disabled=true;try{await api('/api/notifications',{channel:e.props.channel||'general',title:'屏幕通知',text:'你好，消息已接入 PixelBar',ttlSeconds:60});await poll();message('通知已接收；手动模式请点推送，自动模式将更新已保存场景');}catch(error){message(error.message,true);}finally{test.disabled=false;}};root.append(test);
 }
}
function add(type,x=0,y=0,drop=false){const manifest=plugins.find(p=>p.id===type);if(!manifest)return;openComponentPreview({manifest,schema:schemaOf(manifest),elements:scene.elements,getData:()=>({quota:status.quota,providers:status.providers,now:Date.now()}),x,y,drop,onAdd:e=>{checkpoint();scene.elements.push(e);selected=e.id;safeChange();inspector();message('组件已添加到本地草稿；保存后供后台使用');}});}
function palette(){$('plugins').replaceChildren();const visible=plugins.filter(p=>!['sparkline','data-value','example'].includes(p.id));$('plugin-count').textContent=visible.length;visible.forEach(p=>{const button=document.createElement('button');button.className='plugin';button.dataset.type=p.id;button.draggable=true;const title=document.createElement('strong'),icon=document.createElement('span');icon.className='icon';icon.setAttribute('aria-hidden','true');icon.textContent=({'unicode-text':'文',text:'T',rectangle:'□',clock:'◷','codex-quota':'▥',progress:'▰',image:'▧','bilibili-fans':'▣','codex-reset':'◴',notification:'≡'})[p.id]||'◈';title.append(icon,document.createTextNode(p.name||p.id));const detail=document.createElement('small');detail.textContent=p.description||'本地像素插件';button.append(title,detail);button.ondragstart=event=>event.dataTransfer.setData('application/pixelbar-plugin',p.id);button.onclick=()=>add(p.id);$('plugins').append(button);});}
function point(event){const r=canvas.getBoundingClientRect();return {x:Math.floor((event.clientX-r.left)/r.width*256),y:Math.floor((event.clientY-r.top)/r.height*32)};}
canvas.ondragover=e=>e.preventDefault();canvas.ondrop=e=>{e.preventDefault();const pos=point(e);add(e.dataTransfer.getData('application/pixelbar-plugin'),pos.x,pos.y,true);};
canvas.onpointerdown=event=>{canvas.focus();const p=point(event);const e=[...scene.elements].reverse().find(e=>!e.props.hidden&&p.x>=e.x&&p.x<e.x+e.width&&p.y>=e.y&&p.y<e.y+e.height);selected=e?.id;inspector();layers();selection();if(e&&!e.props.locked){drag={id:e.id,x:p.x,y:p.y,startX:e.x,startY:e.y,moved:false};canvas.setPointerCapture(event.pointerId);}};
canvas.onpointermove=event=>{if(!drag)return;const e=current(),p=point(event);if(!e)return;if(!drag.moved&&(p.x!==drag.x||p.y!==drag.y)){checkpoint();drag.moved=true;}Object.assign(e,snapPosition(e,{x:drag.startX+p.x-drag.x,y:drag.startY+p.y-drag.y},scene.elements,$('snap')?.checked===true));render();};
canvas.onpointerup=canvas.onpointercancel=()=>{if(drag?.moved){safeChange();inspector();}drag=null;};
function remove(){if(!current())return;checkpoint();scene.elements=scene.elements.filter(e=>e.id!==selected);selected=scene.elements.at(-1)?.id;safeChange();inspector();}
function duplicate(){const e=current();if(!e)return;checkpoint();const copy=clone(e);copy.id=crypto.randomUUID();copy.x=Math.min(256-copy.width,copy.x+3);copy.y=Math.min(32-copy.height,copy.y+2);copy.props.locked=false;const position=freePlacement(copy,scene.elements.filter(item=>!item.props.hidden));if(position)Object.assign(copy,position);scene.elements.push(copy);selected=copy.id;safeChange();inspector();}
function undo(redo=false){const from=redo?future:history,to=redo?history:future;if(!from.length)return;to.push(clone(scene));scene=from.pop();dirty=true;render();layers();inspector();}
document.addEventListener('keydown',event=>{if(event.defaultPrevented||event.target.closest('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return;const mod=event.metaKey||event.ctrlKey;if(mod&&event.key.toLowerCase()==='z'){event.preventDefault();undo(event.shiftKey);return;}if(mod&&event.key.toLowerCase()==='d'){event.preventDefault();duplicate();return;}if(event.key==='Delete'||event.key==='Backspace'){event.preventDefault();remove();return;}const e=current(),d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];if(e&&d&&!e.props.locked){event.preventDefault();checkpoint();e.x+=d[0]*(event.shiftKey?8:1);e.y+=d[1]*(event.shiftKey?8:1);safeChange();inspector();}});
$('undo').onclick=()=>undo();$('redo').onclick=()=>undo(true);$('delete').onclick=remove;$('duplicate').onclick=duplicate;
function fit(){const value=$('zoom').value;$('canvas-wrap').style.width=value==='fit'?'100%':256*Number(value)+'px';render();}new ResizeObserver(fit).observe($('viewport'));$('zoom').onchange=fit;$('grid').onchange=render;
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('export').onclick=()=>download(new Blob([JSON.stringify(scene,null,2)],{type:'application/json'}),'pixelbar-scene.json');
$('png').onclick=()=>{const out=document.createElement('canvas');out.width=256;out.height=32;const c=out.getContext('2d'),image=c.createImageData(256,32);for(let y=0;y<32;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4,on=frame[(y>>3)*256+x]&(1<<(y&7));image.data[i]=image.data[i+1]=image.data[i+2]=on?255:0;image.data[i+3]=255;}c.putImageData(image,0,0);out.toBlob(blob=>download(blob,'pixelbar-frame.png'));};
$('import').onclick=()=>$('json-file').click();$('json-file').onchange=async event=>{const file=event.target.files[0];if(!file)return;try{if(file.size>2e6)throw new Error('场景文件不得超过 2 MB');const next=normalizeScene(JSON.parse(await file.text()));checkpoint();scene=next;selected=scene.elements[0]?.id;safeChange();inspector();message('场景已导入；点击保存同步到本地服务');}catch(e){message(e.message,true);}event.target.value='';};
$('image-file').onchange=async event=>{const file=event.target.files[0],e=current();if(!file||e?.type!=='image')return;try{const bitmap=await createImageBitmap(file),source=captureImage(bitmap);bitmap.close();checkpoint();e.props.imageSource=source;e.props.imageWidth??=e.width;e.props.imageHeight??=e.height;safeChange();message('图片已导入，可继续调整输出宽高、适配方式及阈值');}catch(err){message('图片导入失败：'+err.message,true);}event.target.value='';};
async function sendFrame(force=false){const playback=renderPlayback(scene,{quota:status.quota,providers:status.providers,now:Date.now()}),frames=playback.frames.map(encode),key=frames.join(':');if(!force&&key===lastFrame)return;const result=playback.delay?await api('/api/component-playback',{frames,delay:playback.delay}):await api('/api/frame',{pixels:frames[0]});lastFrame=key;return result;}
function run(button,action){button.onclick=async()=>{button.disabled=true;button.dataset.pending='true';button.setAttribute('aria-busy','true');try{await action();}catch(e){message(e.message,true);}finally{delete button.dataset.pending;button.removeAttribute('aria-busy');button.disabled=false;}};}
run($('save'),async()=>{const snapshot=clone(scene);await api('/api/scene',snapshot,'PUT');dirty=JSON.stringify(scene)!==JSON.stringify(snapshot);statusView();message('场景已保存到本地服务');});
run($('push'),async()=>{render();const result=await sendFrame(true);if(result?.lastPush)status.lastPush=result.lastPush;statusView();message(result?.result?.experimentalAnimation?'组件动画已上传，设备将自行循环；自动更新设置保持不变':'当前静态画面已上传到 PixelBar');});
run($('refresh'),async()=>{const bilibiliUIDs=[...new Set(scene.elements.filter(e=>e.type==='bilibili-fans').map(e=>String(e.props.uid||'').trim()).filter(Boolean))];await api('/api/refresh',{bilibiliUIDs});await poll();const failed=bilibiliUIDs.map(uid=>status.providers?.bilibili?.value?.accounts?.[uid]).find(entry=>!entry||entry.status!=='live');message(failed?.error||'数据已刷新',!!failed);});
$('auto').onchange=async()=>{const enabled=$('auto').checked;$('auto').disabled=true;try{await api('/api/auto',{enabled});status.autoPush=enabled;message(enabled?'后台自动推送已开启':'自动推送已关闭');}catch(e){$('auto').checked=!enabled;message(e.message,true);}finally{$('auto').disabled=false;}};
function statusView(){showAutoPushHistory(status);$('push').disabled=!!status.device?.busy||$('push').dataset.pending==='true';const updated=Number(status.quota?.updatedAt)||0;const stale=!lastSuccess||Date.now()-lastSuccess>10000||status.quota?.status==='stale'||!updated;$('freshness').textContent=stale?`数据过期${updated?' · '+new Date(updated).toLocaleTimeString('zh-CN'):' · 等待同步'}`:`已同步 · ${new Date(updated).toLocaleTimeString('zh-CN')}`;$('freshness').classList.toggle('error',stale);for(const key of ['primary','secondary']){const q=status.quota?.[key];$(key).textContent=q?.usedPercent==null?'—':`${Math.round(clamp(q.usedPercent,0,100))}%`;const reset=q?.resetsAt;const date=reset?new Date(typeof reset==='number'&&reset<1e12?reset*1000:reset):null;$(key+'-reset').textContent=(stale?'过期数据 · ':'')+(date&&!isNaN(date)?`${date.toLocaleString('zh-CN')} 重置`:'暂无重置时间');}$('device-state').textContent=status.device?.connected?(status.device.busy?'PixelBar 正在传输…':'设备已连接 · PixelBar 就绪'):'PixelBar 未连接';$('push-state').title=status.error||'';$('push-state').textContent=explainError(status.error)|| (status.lastPush?`最近推送：${new Date(typeof status.lastPush==='number'&&status.lastPush<1e12?status.lastPush*1000:status.lastPush).toLocaleString('zh-CN')}`:'尚未推送');$('push-state').classList.toggle('error',!!status.error);if(!$('auto').disabled)$('auto').checked=!!status.autoPush;selection();}
async function poll(){if(loading)return;loading=true;try{status=await api('/api/status')||{};lastSuccess=Date.now();render();}catch(e){message('本地服务暂不可用：'+e.message,true);}finally{loading=false;statusView();}}
async function loadPlugins(){try{const manifests=await api('/api/plugins');if(!Array.isArray(manifests))return;for(const entry of manifests){try{const url=new URL(entry.module,location.origin);if(url.origin!==location.origin||!url.pathname.startsWith('/plugins/')||!url.pathname.endsWith('.js')||url.search||url.hash)throw new Error('插件必须是本地 /plugins/*.js 模块');const mod=await import(url.href),render=mod.render||mod.default?.render;const manifest={...(mod.manifest||mod.default?.manifest||{}),...entry};registerPlugin(manifest,render,mod.measure||mod.default?.measure);plugins=plugins.filter(p=>p.id!==manifest.id);plugins.push(manifest);}catch(e){message(`插件 ${entry.name||entry.id}：${e.message}`,true);}}palette();inspector();render();}catch(e){message('插件列表暂不可用；内置组件已就绪',true);}}
document.querySelector('.canvas-toolbar>span').textContent='PixelBar 预览';
document.querySelector('.palette .note').textContent='原生像素 · 本地运行 · 256 × 32 / PixelBar。插件与后台共用渲染引擎。';
document.querySelector('.inspector .note').textContent='中英文均可切换像素字体；建议使用原生 10 / 12 px。超出边界时可点「适应文字尺寸」。设备实际上传仍可能显示提示。';
try{await loadBitmapFonts();}catch(e){message(e.message,true);}
palette();layers();inspector();render();
setupDeviceSettings({api,message,getFrame:()=>frame,onScreenColor:color=>{screenColor=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));render();}});
setupLyrics({api,message});
setupAnimation({api,message,getPreviewColor:currentPreviewColor,getFrame:()=>{render();return frame;},onUploaded:result=>{status.autoPush=false;status.lastPush=result.lastPush;statusView();}});
setupWorkbench({selected:current,message,change:apply=>{const e=current();if(e){if(e.props.locked){message('此图层已锁定位置，请先解除锁定');return;}checkpoint();apply(e);safeChange();}}});
void setupUpdateNotice({api,message});
void setupReminders({api,message});
await Promise.allSettled([loadPlugins(),(async()=>{try{const loaded=await api('/api/scene');if(loaded&&!dirty){scene=normalizeScene(loaded);prepareText(scene);selected=scene.elements[0]?.id;render();layers();inspector();}}catch(e){message('使用默认布局；保存后将同步到本地服务',true);}})()]);
layers();inspector();render();studioReady=true;
setupStudioUX({setPreviewPaused:paused=>{previewPausedAt=paused?Date.now():null;render();},getState:()=>({scene,status,dirty,plugins,ready:studioReady}),restore:next=>{checkpoint();scene=normalizeScene(next);selected=scene.elements[0]?.id;safeChange();},add,select:id=>{selected=id;layers();inspector();selection();},message});
if(location.hash==='#netease-lyrics'){document.querySelector('.workbench-tabs [data-tab="lyrics"]')?.click();document.getElementById('netease-lyrics')?.scrollIntoView({block:'start'});}
function transferView(){let progress=$('transfer-progress');if(!progress){progress=document.createElement('progress');progress.id='transfer-progress';progress.max=100;progress.setAttribute('aria-label','设备上传进度');progress.style.width='100%';$('push-state').after(progress);}const p=status.transfer;progress.hidden=!(status.device?.busy&&p&&p.phase!=='done');if(!progress.hidden){const percent=Math.floor(p.completedBytes/p.totalBytes*100);progress.value=percent;$('push-state').textContent=p.phase==='verifying'?'文件已传完，正在确认设备模式…':`上传 ${percent}% · ${p.completedBytes} / ${p.totalBytes} 字节，请等待设备确认`;}}
await poll();setInterval(poll,3000);setInterval(()=>{if(!document.hidden){render();statusView();transferView();}},100);
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
