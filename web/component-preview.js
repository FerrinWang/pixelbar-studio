import {fitElement,renderFrame,normalizeScene} from './core/render.js';
import {prepareText} from './text-raster.js';
import {newComponentDraft,freePlacement,overlaps} from './core/component-draft.js';
import {openIconEditor} from './icon-editor.js';
import {propertyGroup,propertyVisible} from './core/component-schema.js';
import {previewColor,previewMode} from './preview-color.js';
import {timerControls} from './timer-controls.js';
import {captureImage} from './image-import.js';
import {openFontPicker} from './font-picker.js';
export function openComponentPreview({manifest,schema,elements,getData,onAdd,onApply,element=null,x=0,y=0,drop=false}){
  if(document.querySelector('.component-preview'))return;
  const editing=!!element,neighbors=editing?elements.filter(other=>other.id!==element.id):elements;
  let draft=editing?structuredClone(element):newComponentDraft(manifest,schema,x,y),placed=editing,image=null;
  const hasImage=()=>image||draft.props.imageSource||Array.isArray(draft.props.pixels);
  const previous=document.activeElement,dialog=document.createElement('dialog');dialog.className='component-preview';
  dialog.setAttribute('aria-label',(editing?'精细编辑：':'配置组件：')+(manifest.name||manifest.id));
  const heading=document.createElement('h2');heading.textContent=(editing?'精细编辑 · ':'配置组件 · ')+(manifest.name||manifest.id);
  const hint=document.createElement('p');hint.className='muted';hint.textContent=editing?'独立调整原元素；应用后更新原图层，取消或按 Esc 不修改画布。':'独立预览，不修改原画布；确认添加后才成为新图层。';
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=32;canvas.className='component-preview-canvas';canvas.setAttribute('aria-label','当前组件的独立像素预览');
  const dimensions=document.createElement('p');dimensions.className='component-preview-metrics';
  const options=document.createElement('div');options.className='component-preview-options';
  const warning=document.createElement('p');warning.className='component-preview-warning';warning.setAttribute('role','status');
  const actions=document.createElement('footer'),cancel=document.createElement('button'),add=document.createElement('button');cancel.textContent='取消';add.textContent='添加到画布';add.className='orange';
  let coordinates=[],conditionalControls=[];
  const groups=new Map();let activeOptions=options;
  function groupFor(property){const name=propertyGroup(property);if(!groups.has(name)){const group=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent=name;group.className='component-property-group';group.append(legend);options.append(group);groups.set(name,group);}return groups.get(name);}
  function paint(){
    try{
      const data=getData(),scene={schemaVersion:1,elements:[draft]};prepareText(scene);
      for(const [node,property] of conditionalControls)node.hidden=!propertyVisible(property,editing&&draft.type==='progress'?{progressMode:'manual',...draft.props}:draft.props,schema);
      const size=draft.props.autoFit?fitElement(draft,data):null;prepareText(scene);
      draft=normalizeScene(scene).elements[0];
      if(!placed){const position=drop?{x,y}:freePlacement(draft,neighbors);if(position)Object.assign(draft,position);placed=true;}
      draft.x=Math.min(draft.x,256-draft.width);draft.y=Math.min(draft.y,32-draft.height);
      const bytes=renderFrame({schemaVersion:1,elements:[{...draft,x:0,y:0}]},data),ctx=canvas.getContext('2d'),pixels=ctx.createImageData(256,32);
      const color=previewColor(document.getElementById('screen-color')?.value||'#8CDF66'),rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
      for(let yy=0;yy<32;yy++)for(let xx=0;xx<256;xx++){const on=(bytes[(yy>>3)*256+xx]>>(yy&7))&1,i=(yy*256+xx)*4;pixels.data.set(on?[...rgb,255]:[9,19,21,255],i);}ctx.putImageData(pixels,0,0);
      const collision=neighbors.some(other=>overlaps(draft,other));
      warning.textContent=[size?.clipped?'内容超过屏幕，部分会被裁切；请减少字段或字号。':'',size?.warning||'',collision?'放置位置与已有素材重叠；可调整 X / Y，或明确确认叠放。':'',draft.type==='image'&&!hasImage()?'请先导入图片。':''].filter(Boolean).join(' ');
      add.textContent=editing?(collision?'应用修改（存在重叠）':'应用修改'):(collision?'确认添加（存在重叠）':'添加到画布');add.disabled=draft.type==='image'&&!hasImage();
      dimensions.textContent=`内容框 ${draft.width} × ${draft.height} · 放置位置 ${draft.x}, ${draft.y} · ${previewMode()==='raw'?'发送 RGB':'外观估计'} · 仅显示本组件`;
      for(const [input,key] of coordinates){if(document.activeElement!==input)input.value=draft[key];input.disabled=(key==='width'||key==='height')&&draft.props.autoFit===true;}
    }catch(error){warning.textContent=error.message;add.disabled=true;}
  }
  function control(property,geometry=false){
    if(property.type==='segmented'){
      const name=property.name||property.key,group=document.createElement('div'),title=document.createElement('span'),buttons=document.createElement('div');
      title.textContent=property.label||property.title||name;group.className='property';buttons.className='mode-buttons';buttons.setAttribute('role','group');buttons.setAttribute('aria-label',title.textContent);
      const update=()=>{for(const button of buttons.children)button.setAttribute('aria-pressed',String(button.dataset.value===(draft.props[name]??property.default)));};
      for(const option of property.options||[]){const value=typeof option==='object'?option.value:option,button=document.createElement('button');button.type='button';button.textContent=typeof option==='object'?option.label:option;button.dataset.value=value;button.onclick=()=>{draft.props[name]=value;update();paint();};buttons.append(button);}
      update();group.append(title,buttons);activeOptions.append(group);if(property.visibleWhen)conditionalControls.push([group,property]);return;
    }
    const name=property.name||property.key,label=document.createElement('label'),title=document.createElement('span');title.textContent=property.label||property.title||name;label.append(title);
    const type=property.type,input=document.createElement(type==='select'||type==='segmented'?'select':type==='textarea'?'textarea':'input');
    if(type==='select'||type==='segmented')for(const option of property.options||[]){const opt=document.createElement('option');opt.value=typeof option==='object'?option.value:option;opt.textContent=typeof option==='object'?option.label:option;input.append(opt);}
    else if(type!=='textarea')input.type=type==='boolean'?'checkbox':type==='number'?'number':'text';
    input.setAttribute('aria-label',title.textContent);
    const legacyDefault=editing&&name==='barGap'?(draft.type==='codex-reset'?'0':'1'):editing&&draft.type==='image'&&name==='imageWidth'?(draft.props.sourceWidth||draft.width):editing&&draft.type==='image'&&name==='imageHeight'?(draft.props.sourceHeight||draft.height):property.default;
    const value=geometry?draft[name]:draft.props[name]??legacyDefault;
    if(type==='boolean')input.checked=!!value;else input.value=value??'';
    if(type==='number'){input.min=property.min??0;input.max=property.max??256;input.step=1;}
    input.addEventListener(type==='boolean'||type==='select'||type==='segmented'?'change':'input',event=>{
      if(event.isComposing)return;
      const value=type==='boolean'?input.checked:type==='number'?Math.max(Number(input.min),Math.min(Number(input.max),Number(input.value))):input.value;
      if(geometry){draft[name]=value;placed=true;}else draft.props[name]=value;
      if(!geometry&&name==='totalWidth')fitElement(draft,getData());
      if(image&&name==='threshold')convertImage();paint();
    });
    input.addEventListener('compositionend',()=>{draft.props[name]=input.value;paint();});
    label.append(input);activeOptions.append(label);if(property.visibleWhen)conditionalControls.push([label,property]);if(geometry)coordinates.push([input,name]);
  }
  activeOptions=groupFor({group:'位置、尺寸与边框'});
  control({name:'autoFit',label:'框自动适配内容',type:'boolean',default:editing?draft.props.autoFit===true:true});
  control({name:'frameEnabled',label:'屏幕显示像素边框',type:'boolean',default:false});
  for(const property of schema){const p={...property};activeOptions=groupFor(p);if(editing&&(p.name||p.key)==='totalWidth'&&draft.type!=='codex-reset'&&!Object.hasOwn(draft.props,'totalWidth'))p.default=draft.width;if(editing&&draft.type==='progress'&&p.name==='progressMode'&&!Object.hasOwn(draft.props,'progressMode'))p.default='manual';if(editing&&draft.type==='codex-reset'&&p.name==='showBar'&&!Object.hasOwn(draft.props,'showBar'))p.default=false;control(p);}
  if(draft.type==='progress')groupFor({group:'计时设置'}).append(timerControls({getElement:()=>draft,onChange:props=>{draft.props=props;paint();},message:text=>{warning.textContent=text;}}));
  if(draft.type==='bilibili-fans'){const edit=document.createElement('button');edit.textContent='编辑小／中／大号图标';edit.onclick=()=>openIconEditor({overrides:draft.props.iconOverrides,size:draft.props.sizePreset||'medium',onApply:icons=>{draft.props.iconOverrides=icons;paint();}});options.append(edit);}
  if(['text','unicode-text'].includes(draft.type)){const browse=document.createElement('button');browse.type='button';browse.textContent='浏览字体样张…';browse.onclick=()=>openFontPicker({value:draft.props.fontId,onSelect:id=>{draft.props.fontId=id;const select=options.querySelector('select[aria-label="像素字体"]');if(select)select.value=id;paint();}});options.prepend(browse);}
  activeOptions=groupFor({group:'位置、尺寸与边框'});
  for(const [name,label,max] of [['x','放置 X',255],['y','放置 Y',31],['width','框宽度',256],['height','框高度',32]])control({name,label,type:'number',min:name==='x'||name==='y'?0:1,max},true);
  function convertImage(){draft.props.imageSource=captureImage(image);draft.props.imageWidth??=draft.width;draft.props.imageHeight??=draft.height;}
  if(draft.type==='image'){const file=document.createElement('input');file.type='file';file.accept='image/*';file.setAttribute('aria-label','选择预览图片');file.onchange=async()=>{try{if(!file.files[0])return;const next=await createImageBitmap(file.files[0]);image?.close();image=next;convertImage();paint();}catch(error){warning.textContent='图片读取失败：'+error.message;}};options.append(file);}
  cancel.onclick=()=>dialog.close();add.onclick=()=>{(editing?onApply:onAdd)(structuredClone(draft));dialog.close();};
  dialog.addEventListener('keydown',event=>event.stopPropagation());
  const timer=setInterval(paint,100);
  dialog.addEventListener('close',()=>{clearInterval(timer);image?.close();dialog.remove();previous?.focus();},{once:true});
  actions.append(cancel,add);dialog.append(heading,hint,canvas,dimensions,options,warning,actions);document.body.append(dialog);dialog.showModal();paint();
}
