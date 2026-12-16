export const THEME_KEY='pixelbar-studio-ui-mode-v1';
export function rememberedMode(storage){try{const value=storage.getItem(THEME_KEY);return value==='dark'?'dark':'light';}catch{return 'light';}}
export function setupTheme(){
 if(document.getElementById('ui-theme-toggle'))return;
 const body=document.body;body.id='pixelbar-studio-theme';body.dataset.theme='night';
 const toggle=document.createElement('button');toggle.id='ui-theme-toggle';toggle.type='button';toggle.setAttribute('role','switch');toggle.setAttribute('aria-label','暗色模式');toggle.title='切换亮色 / 暗色；仅改变网页界面';
 const apply=mode=>{body.dataset.mode=mode;toggle.setAttribute('aria-checked',String(mode==='dark'));toggle.textContent=mode==='dark'?'◐ 暗色':'◑ 亮色';};
 let mode='light';try{mode=rememberedMode(localStorage);}catch{}apply(mode);
 toggle.onclick=()=>{const mode=body.dataset.mode==='dark'?'light':'dark';apply(mode);try{localStorage.setItem(THEME_KEY,mode);}catch{toggle.title='本次切换已生效；浏览器不允许记住偏好';}};
 document.querySelector('body>header .actions').prepend(toggle);
 for(const href of ['/theme-tokens.css?v=1','/theme.css?v=2']){const link=document.createElement('link');link.rel='stylesheet';link.href=href;document.head.append(link);}
 window.addEventListener('storage',event=>{if(event.key===THEME_KEY)apply(event.newValue==='dark'?'dark':'light');});
}
if(typeof document!=='undefined')setupTheme();
