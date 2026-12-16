import {colorModeControl} from './preview-color.js';
import {decorateLayerButtons} from './layer-icons.js';
export function setupWorkspaceLayout({getState}){
 const css=document.createElement('link');css.rel='stylesheet';css.href='/workspace-layout.css';document.head.append(css);
 const lightingCSS=document.createElement('link');lightingCSS.rel='stylesheet';lightingCSS.href='/lighting-workspace.css';document.head.append(lightingCSS);
 const workspace=document.querySelector('.workspace'),editor=document.querySelector('.editor-area'),toolbar=document.querySelector('.canvas-toolbar');
 const deviceArea=document.querySelector('.device-area'),devicePreview=document.querySelector('.device-preview'),deviceScroll=document.createElement('div');deviceScroll.className='device-controls-scroll';deviceScroll.setAttribute('aria-label','设备参数与灯光设置');deviceScroll.tabIndex=0;deviceScroll.append(...deviceArea.children);deviceArea.append(devicePreview,deviceScroll);
 document.querySelector('.workspace-top h1').remove();
 toolbar.querySelector('.actions').append(colorModeControl(),...document.querySelector('.workspace-top .actions').children);
 document.querySelector('.workspace-top').remove();
 const stats=document.getElementById('scene-stat');document.querySelector('.canvas-meta').append(stats);document.querySelector('.scene-summary').remove();
 const dock=document.createElement('section');dock.className='preview-dock';dock.setAttribute('aria-label','固定画布预览');
 dock.append(toolbar,document.getElementById('viewport'),document.querySelector('.canvas-meta'));
 const scroll=document.createElement('div');scroll.className='editor-scroll';scroll.setAttribute('aria-label','图层与画布工具');scroll.tabIndex=0;
 const helpers=document.createElement('details');helpers.className='canvas-helpers';const summary=document.createElement('summary');summary.textContent='对齐与画布辅助';helpers.append(summary,document.querySelector('.canvas-options'),document.querySelector('.layout-tools'));scroll.append(helpers);
 for(const child of [...editor.children])scroll.append(child);editor.append(dock,scroll);
 const actions=document.createElement('section');actions.className='workspace-actions';actions.setAttribute('aria-label','保存与上传');
 const buttons=document.createElement('div');buttons.className='actions';
 buttons.append(document.getElementById('save'),document.getElementById('push'),document.getElementById('refresh'),document.querySelector('.auto'));
 const status=document.createElement('div');status.className='workspace-action-status';const device=document.createElement('span');device.id='workspace-device-state';status.append(document.getElementById('save-chip'),device);actions.append(buttons,status);document.querySelector('.workbench-tabs').after(actions);
 const connection=document.querySelector('.connection-bar');
 function placeConnection(){const tab=document.querySelector('main').dataset.workspace;const host=tab==='editor'?scroll:tab==='device'?deviceScroll:document.querySelector(tab==='lyrics'?'.lyrics-area':'.animation-area');host.append(connection);actions.hidden=tab==='lyrics';document.getElementById('push').textContent=tab==='animation'?'上传当前画布':'上传到设备';}
 for(const button of document.querySelectorAll('.workbench-tabs button'))button.addEventListener('click',placeConnection);placeConnection();
 const tools=document.createElement('div');tools.className='layer-search';const input=document.createElement('input');input.type='search';input.placeholder='搜索图层名称或组件类型';input.setAttribute('aria-label','搜索图层');
 const current=document.createElement('button');current.textContent='定位选中';current.onclick=()=>{input.value='';filter();document.querySelector('#layers .active')?.scrollIntoView({block:'nearest'});};tools.append(input,current);document.querySelector('.layer-heading').after(tools);
 function filter(){decorateLayerButtons();const q=input.value.trim().toLowerCase();for(const row of document.querySelectorAll('#layers .layer'))row.hidden=!row.getAttribute('aria-label').toLowerCase().includes(q);}
 input.oninput=filter;new MutationObserver(filter).observe(document.getElementById('layers'),{childList:true});filter();
 const guide=document.createElement('button');guide.className='plugin-guide';guide.textContent='如何添加组件插件？';document.querySelector('.palette .note').before(guide);
 const dialog=document.createElement('dialog');dialog.className='studio-dialog';dialog.setAttribute('aria-label','组件插件接入');dialog.innerHTML='<h2>单文件组件扩展</h2><ol><li>从菜单栏打开“插件与数据目录”。</li><li>将可信的 .js / .mjs 单文件放入 plugins 文件夹。</li><li>重启后台并刷新网页，组件会自动出现在工具箱。</li></ol><p>统一导出 manifest、render，可选 measure。schema 自动生成侧栏和独立配置窗口，支持分组、顺序与条件显示。新增组件无需修改编辑器。</p><p>网络数据由 providers 文件夹中的采集插件负责，网页关闭后仍可运行。</p><p class="muted">插件是本机可执行代码，目前没有沙箱。只安装你信任的文件；这里不接受网页拖入脚本后直接执行。开发模板：docs/templates/my-component.mjs；完整规范：docs/PLUGINS.md。</p><button type="button">关闭</button>';dialog.querySelector('button').onclick=()=>dialog.close();dialog.addEventListener('keydown',e=>e.stopPropagation());document.body.append(dialog);guide.onclick=()=>dialog.showModal();
 function update(){const s=getState();device.textContent=s.status.device?.connected?(s.status.device.busy?'设备传输中':'设备已连接'):'设备未连接';device.dataset.connected=String(!!s.status.device?.connected);}
 update();setInterval(update,500);
}
