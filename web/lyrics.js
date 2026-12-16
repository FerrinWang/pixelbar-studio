import {promptPages} from './core/prompter-text.js';
export async function setupLyrics({api,message}){
  const css=document.createElement('link');css.rel='stylesheet';css.href='/lyrics.css?v=20261107-lyrics-effects-1';document.head.append(css);
  const panel=document.createElement('section');panel.className='reminder-panel lyrics-panel';panel.id='netease-lyrics';
  panel.innerHTML=`<h2>歌词与提词器</h2>
    <p class="muted">由伴侣读取这台 Mac 上网易云的播放信息，使用音响原生歌词通道。网页关闭后仍能运行，无需网易云登录授权。</p>
    <label class="lyrics-master"><input type="checkbox" data-enabled>启用文字显示 · 总开关</label>
    <p class="muted">总开关即时生效。显示歌词或提词时，自动暂停画布推送，不更改原自动推送开关；停止后按下方选项推送一次画布。</p>
    <div class="actions lyrics-source" role="group" aria-label="文字来源"><button type="button" data-mode="netease" aria-pressed="true">网易云歌词</button><button type="button" data-mode="prompter" aria-pressed="false">文本提词器</button></div>
    <div class="lyrics-options">
      <label data-netease-only><input type="checkbox" data-auto>自动匹配网易云歌词</label>
      <label><input type="checkbox" data-restore>结束或关闭时，自动推送一次已保存画布</label>
      <label data-netease-only>同步偏移（毫秒）<input type="number" min="-10000" max="10000" step="100" value="0" data-offset></label>
    </div>
    <section class="lyrics-transitions"><h3>原生文字切换动效</h3><div class="actions" data-transitions role="group" aria-label="歌词切换动效"></div><p class="muted">歌词和提词器共用。选择后保存显示设置；设备负责入场与退场，不上传动画图片。</p></section>
    <p class="muted" data-netease-only>正值让歌词提前，负值让歌词延后。自动匹配仅向网易云发送歌名和歌手；匹配失败时可手动选择或导入。</p>
    <div class="actions"><button type="button" data-save class="primary">保存显示设置</button><button type="button" data-detect data-netease-only>检测当前播放</button><button type="button" data-test>测试原生文字</button><button type="button" data-test-long>测试中文长句</button><button type="button" data-diagnose>检查文字通道</button></div><p class="muted" data-diagnosis></p>
    <p role="status" data-status>正在读取设置…</p>
    <section class="settings-row lyrics-now"><h3>当前播放</h3><p data-track>尚未检测到网易云歌曲</p><p data-position class="muted"></p><div data-line class="lyrics-line">—</div></section>
    <section data-prompt-only hidden class="prompter-editor">
      <h3>提词文本</h3><p class="muted">上传 UTF-8 TXT 或直接粘贴，即时预览分行。点击「开始提词」会保存文本与参数、自动启用提词器。也可只保存草稿，不占用音响。</p>
      <label class="lyrics-wide">文本内容<textarea data-prompt-text rows="7" aria-label="提词文本" placeholder="在这里输入需要提示的文字，每行一段…"></textarea></label>
      <div class="actions"><label class="lyrics-file">上传 TXT<input type="file" accept=".txt,text/plain" data-prompt-file></label><button type="button" data-prompt-save>保存文本并分行</button></div>
      <div class="lyrics-options"><label><input type="checkbox" data-prompt-auto checked>定时自动翻行</label><label>每行停留（秒）<input type="number" data-prompt-interval min="1" max="60" step="0.5" value="3"></label><label><input type="checkbox" data-prompt-loop>循环播放</label></div>
      <p class="muted">关闭定时翻行后，可用上一行 / 下一行手动控制。暂停会保留当前文字；停止会结束占屏。</p>
      <div class="actions prompter-controls"><button type="button" class="primary" data-prompt-command="start">开始提词 / 从头播放</button><button type="button" data-prompt-command="previous">上一行</button><button type="button" data-prompt-command="pause">暂停</button><button type="button" data-prompt-command="resume">继续</button><button type="button" data-prompt-command="next">下一行</button><button type="button" data-prompt-command="stop">结束提词</button></div>
      <p data-prompt-state role="status"></p><details open><summary>分行预览（前20行）</summary><ol data-prompt-pages></ol></details>
    </section>
    <details class="lyrics-binding" data-netease-only><summary>手动匹配 / 导入 LRC</summary>
      <p class="muted">绑定信息需要与当前歌名、歌手一致。自动匹配要求歌名、歌手完全一致且时长接近，避免把翻唱或现场版匹配错。</p>
      <div class="lyrics-fields"><label>绑定歌名<input type="text" data-title maxlength="300"></label><label>绑定歌手<input type="text" data-artist maxlength="300"></label></div>
      <div class="actions"><button type="button" data-use-current>填入当前播放</button><button type="button" data-search>搜索候选歌曲</button></div><div data-results class="lyrics-results"></div>
      <label class="lyrics-wide">网易云歌曲链接或 ID<input type="text" data-song placeholder="https://music.163.com/#/song?id=…"></label>
      <div class="actions"><button type="button" data-fetch>获取并绑定歌词</button><label class="lyrics-file">导入本地 LRC<input type="file" accept=".lrc,.txt,text/plain" data-file></label></div>
      <p class="muted">本地文件只保存到这台 Mac，最多 500 KB。暂不支持网易云加密缓存格式。歌词版式、字体与滚动由音响固件决定。</p>
    </details>
    <details data-netease-only><summary>已保存的歌词绑定</summary><div data-library class="lyrics-library"></div></details>`;
  document.querySelector('.settings-panel .settings-rows').after(panel);
  const q=name=>panel.querySelector('[data-'+name+']');
  const labels={disabled:'文字显示已关闭',testing:'测试原生文字通道 · 15秒后继续',suspended:'手动画布或测试优先，15秒后继续',paused:'网易云已暂停', 'waiting-player':'等待网易云播放',matching:'正在匹配歌词…','needs-lyrics':'未找到匹配歌词，请手动绑定',ready:'歌词已就绪，等待设备空闲',displaying:'歌词同步中','prompter-idle':'提词器待机，点击从头开始','prompter-playing':'提词器播放中','prompter-paused':'提词器已暂停，保留当前行','prompter-finished':'提词结束',error:'文字同步遇到问题'};
  let current=null,saved=null,loaded=false,busy=false,polling=false,libraryKey='',source='netease',promptSaved='',promptLoaded=false,draftPageCount=0,draftError='',transition=1;
  const settings=()=>({version:1,enabled:q('enabled').checked,source,autoMatch:q('auto').checked,offsetMs:Number(q('offset').value),restoreCanvas:q('restore').checked,prompterAuto:q('prompt-auto').checked,prompterIntervalMs:Number(q('prompt-interval').value)*1000,prompterLoop:q('prompt-loop').checked,lyricTransition:transition});
  const transitions=['向上切换','中心展开','水平切换','上下切换','下入横出'];
  function markTransition(){for(const b of q('transitions').children)b.setAttribute('aria-pressed',String(Number(b.dataset.value)===transition));}
  transitions.forEach((name,id)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.dataset.value=id;b.onclick=()=>{transition=id;markTransition();refreshDirty();};q('transitions').append(b);});markTransition();
  const dirty=()=>loaded&&JSON.stringify(settings())!==saved;
  function refreshDirty(){q('save').disabled=busy||!loaded||!dirty();q('save').textContent=dirty()?'保存显示设置 · 未保存':'保存显示设置';q('enabled').disabled=busy||!loaded;q('prompt-save').disabled=busy||!promptLoaded;}
  function showSource(){for(const b of panel.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===source));for(const el of panel.querySelectorAll('[data-netease-only]'))el.hidden=source!=='netease';for(const el of panel.querySelectorAll('[data-prompt-only]'))el.hidden=source!=='prompter';}
  for(const b of panel.querySelectorAll('[data-mode]'))b.onclick=()=>{source=b.dataset.mode;showSource();refreshDirty();};
  for(const name of ['enabled','auto','restore','offset','prompt-auto','prompt-interval','prompt-loop'])q(name).addEventListener('input',refreshDirty);
  function display(data,loadSettings=false){
    current=data;
    if(loadSettings){q('enabled').checked=data.settings.enabled;source=data.settings.source||'netease';q('auto').checked=data.settings.autoMatch;q('restore').checked=data.settings.restoreCanvas;q('offset').value=data.settings.offsetMs;q('prompt-auto').checked=data.settings.prompterAuto??true;q('prompt-interval').value=(data.settings.prompterIntervalMs??3000)/1000;q('prompt-loop').checked=data.settings.prompterLoop===true;transition=data.settings.lyricTransition??1;markTransition();saved=JSON.stringify(settings());loaded=true;showSource();}
    const r=data.runtime,p=r.player;q('track').textContent=p?`${p.title}${p.artist?' · '+p.artist:''}`:'未检测到网易云歌曲，请在网易云开始播放';
    const clock=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
    q('position').textContent=p?`${p.playing?'播放中':'已暂停'} · ${clock(p.position)} / ${clock(p.duration)}${r.source?' · '+(r.source==='local'?'本地 LRC':'网易云歌词'):''}`:'';
    if(data.settings.source==='prompter'){q('track').textContent='文本提词器';q('position').textContent=`第 ${(data.prompter?.total?data.prompter.index+1:0)} / ${data.prompter?.total||0} 行`;}
    q('line').textContent=r.line||'—';q('status').textContent=(r.error||labels[r.status]||r.status)+(r.canvasPaused?' · 画布自动推送已暂停':r.lastCanvasPushAt?' · 结束后画布已推送':'');q('status').classList.toggle('error',!!r.error);
    const ps=data.prompter;if(ps)q('prompt-state').textContent=ps.error||(promptLoaded&&q('prompt-text').value!==promptSaved?(draftError||`草稿共 ${draftPageCount} 行 · 点击开始提词将保存新稿`):`${({idle:'待机',playing:'运行中',paused:'暂停',finished:'已完成'})[ps.state]} · 共 ${ps.total} 行`);
    const key=JSON.stringify(data.library);if(key!==libraryKey){libraryKey=key;q('library').replaceChildren();for(const item of data.library){const row=document.createElement('div'),text=document.createElement('span'),remove=document.createElement('button');text.textContent=`${item.title} · ${item.artist||'未填写歌手'} · ${item.lineCount} 行`;remove.type='button';remove.textContent='删除绑定';remove.onclick=()=>action(async()=>display(await api('/api/lyrics/remove',{key:item.key})),'绑定已删除');row.append(text,remove);q('library').append(row);}if(!data.library.length)q('library').textContent='暂无歌词绑定';}
    refreshDirty();
  }
  async function action(fn,success){if(busy)return;busy=true;q('enabled').disabled=true;for(const b of panel.querySelectorAll('button'))b.disabled=true;try{await fn();if(success)message(success);}catch(e){message(e.message,true);q('status').textContent=e.message;}finally{busy=false;for(const b of panel.querySelectorAll('button'))b.disabled=false;refreshDirty();}}
  async function saveSettings(){if(!q('offset').reportValidity()||!q('prompt-interval').reportValidity())throw new Error('请修正时间设置');const next=settings();const result=await api('/api/lyrics',next,'PUT');saved=JSON.stringify(next);display(result);}
  q('save').onclick=()=>action(saveSettings,'显示设置已保存，伴侣后台生效');
  q('enabled').onchange=()=>action(async()=>{const enabled=q('enabled').checked;try{if(enabled)await saveSettings();else{const result=await api('/api/lyrics',{...current.settings,enabled:false},'PUT');saved=JSON.stringify(result.settings);display(result);}}catch(e){q('enabled').checked=current?.settings.enabled===true;throw e;}},'文字显示总开关已更新');
  q('detect').onclick=()=>action(async()=>display(await api('/api/lyrics/detect',{})));
  q('test').onclick=()=>action(async()=>{if(dirty())await saveSettings();display(await api('/api/lyrics/test',{}));},'已按当前保存动效发送文字，请观察音响屏幕');
  q('test-long').onclick=()=>action(async()=>{if(dirty())await saveSettings();display(await api('/api/lyrics/test',{text:'一二三四五六七八九十，春夏秋冬风雨雷电，中文字符完整传输测试。'}));},'中文长句已发送，请留意实屏字形');
  q('diagnose').onclick=()=>action(async()=>{const status=await api('/api/status');if(status.device?.busy)throw new Error('设备正在上传，完成后再检查文字读回');const result=await api('/api/lyrics/diagnose',{});q('diagnosis').textContent=!result.contentAvailable?`设备已响应：每包 ${result.packetSize} 字节；本次未回传歌词内容，字形需看实屏`:result.changedDuringRead?'读回期间歌词已更新，请在暂停提词时重试':!result.complete?'设备只返回部分文字，暂时不能判断全文是否一致':!result.utf8Valid?'设备读回文字存在编码异常':result.matches?'设备读回文字与发送内容一致；如仍有坏字，需要继续检查实屏字形':'设备读回文字与最近发送内容不同，请继续反馈对应歌词';});
  q('use-current').onclick=()=>{const p=current?.runtime.player;if(!p){message('请先播放歌曲并检测当前播放',true);return;}q('title').value=p.title;q('artist').value=p.artist;};
  const binding=()=>{const title=q('title').value.trim(),artist=q('artist').value.trim();if(!title)throw new Error('请先填写绑定歌名，或点击“填入当前播放”');return {title,artist};};
  q('fetch').onclick=()=>action(async()=>display(await api('/api/lyrics/song',{...binding(),id:q('song').value})),'歌词已绑定到这首歌曲');
  q('file').onchange=()=>action(async()=>{const file=q('file').files[0];if(!file)return;if(file.size>512000)throw new Error('LRC 文件最多 500 KB');display(await api('/api/lyrics/import',{...binding(),lrc:await file.text()}));q('file').value='';},'LRC 歌词已保存到本机');
  q('search').onclick=()=>action(async()=>{const data=await api('/api/lyrics/search',{});q('results').replaceChildren();for(const song of data.songs){const button=document.createElement('button');button.type='button';button.textContent=`${song.title} · ${song.artist} · ${Math.round(song.duration)}秒`;button.onclick=()=>{q('song').value=song.id;const p=current?.runtime.player;if(p){q('title').value=p.title;q('artist').value=p.artist;}message('已选候选歌曲，点击“获取并绑定歌词”确认');};q('results').append(button);}if(!data.songs.length)q('results').textContent='没有搜索结果，可导入本地 LRC';});
  function drawPromptPreview(){q('prompt-pages').replaceChildren();draftPageCount=0;draftError='';try{const pages=promptPages(q('prompt-text').value);draftPageCount=pages.length;for(const line of pages.slice(0,20)){const li=document.createElement('li');li.textContent=line;q('prompt-pages').append(li);}q('prompt-state').textContent=`共 ${pages.length} 行 · ${q('prompt-text').value===promptSaved?'文本已保存':'点击开始提词将保存新稿'}`;}catch(e){draftError=q('prompt-text').value.trim()?e.message:'先上传 TXT 或输入文本，再点击开始提词';q('prompt-state').textContent=draftError;}}
  function promptPreview(data){q('prompt-text').value=data.text;promptSaved=data.text;promptLoaded=true;drawPromptPreview();if(data.error)q('prompt-state').textContent=data.error;refreshDirty();}
  q('prompt-file').onchange=()=>action(async()=>{const file=q('prompt-file').files[0];if(!file)return;if(file.size>512000)throw new Error('TXT 最多 500 KB');q('prompt-text').value=await file.text();q('prompt-file').value='';drawPromptPreview();});
  q('prompt-save').onclick=()=>action(async()=>promptPreview(await api('/api/prompter',{text:q('prompt-text').value},'PUT')),'提词文本已保存，尚未开始显示');
  q('prompt-text').oninput=drawPromptPreview;
  for(const button of panel.querySelectorAll('[data-prompt-command]'))button.onclick=()=>action(async()=>{
    const command=button.dataset.promptCommand;
    if(command==='start'){
      if(!q('prompt-interval').reportValidity())throw new Error('每行停留时间为1～60秒');
      promptPages(q('prompt-text').value);
      const result=await api('/api/prompter/start',{settings:settings(),text:q('prompt-text').value});
      promptPreview(result.document);display(result,true);message('提词器已启动，自动画布推送会在占屏期间暂停');return;
    }
    if(!['pause','stop'].includes(command)&&q('prompt-text').value!==promptSaved)throw new Error('文本已修改；点击开始提词使用新稿，或先结束当前提词');
    display(await api('/api/prompter/control',{action:command}));
  });
  refreshDirty();
  try{display(await api('/api/lyrics'),true);}catch(e){q('status').textContent='歌词设置读取失败：'+e.message;}
  try{const data=await api('/api/prompter'),draft=q('prompt-text').value;promptPreview(data);if(draft)q('prompt-text').value=draft;}catch(e){q('prompt-state').textContent='提词文本读取失败：'+e.message;}
  async function poll(){if(polling||busy||document.querySelector('main')?.dataset.workspace!=='lyrics'||document.hidden)return;polling=true;try{display(await api('/api/lyrics'));}catch(e){q('status').textContent='本地伴侣连接中断：'+e.message;}finally{polling=false;}}
  document.addEventListener('click',event=>{if(event.target.closest('[data-tab="lyrics"]'))void poll();});setInterval(poll,1500);
  window.addEventListener('beforeunload',event=>{if(dirty()||promptLoaded&&q('prompt-text').value!==promptSaved){event.preventDefault();event.returnValue='';}});
}
