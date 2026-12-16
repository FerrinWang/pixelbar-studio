import {readFile,writeFile,rename} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createPrompter,promptPages} from './prompter.js';
const exec=promisify(execFile),ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
export const DEFAULT_LYRICS={version:1,enabled:false,source:'netease',autoMatch:true,offsetMs:0,restoreCanvas:true,prompterAuto:true,prompterIntervalMs:3000,prompterLoop:false,lyricTransition:1};
export function validateLyricsSettings(value){
  if(!value||value.version!==1||!['enabled','autoMatch','restoreCanvas'].every(k=>typeof value[k]==='boolean')||!Number.isInteger(value.offsetMs)||Math.abs(value.offsetMs)>10000)throw new Error('歌词设置无效：同步偏移范围为 ±10000 毫秒');
  const normalized={...DEFAULT_LYRICS,...value};
  if(!Number.isInteger(normalized.lyricTransition)||normalized.lyricTransition<0||normalized.lyricTransition>4)throw new Error('请选择设备支持的歌词切换动效');
  if(!['netease','prompter'].includes(normalized.source)||typeof normalized.prompterAuto!=='boolean'||typeof normalized.prompterLoop!=='boolean'||!Number.isInteger(normalized.prompterIntervalMs)||normalized.prompterIntervalMs<1000||normalized.prompterIntervalMs>60000)throw new Error('提词设置无效：每行停留 1–60 秒');
  return Object.fromEntries(Object.keys(DEFAULT_LYRICS).map(k=>[k,normalized[k]]));
}
const clean=v=>Array.from(String(v??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().normalize('NFC')).slice(0,300).join('');
export const trackKey=(title,artist)=>JSON.stringify([clean(title).normalize('NFKC').toLowerCase(),clean(artist).normalize('NFKC').toLowerCase()]);
export function parseLRC(text){
  if(typeof text!=='string'||Buffer.byteLength(text)>512000)throw new Error('LRC 文件最多 500 KB');
  const offset=Number(text.match(/\[offset:([+-]?\d+)\]/i)?.[1]||0);
  if(!Number.isFinite(offset)||Math.abs(offset)>3600000)throw new Error('LRC 时间偏移无效');
  const lines=[];
  for(const raw of text.replace(/^\uFEFF/,'').split(/\r?\n/)){
    const times=[...raw.matchAll(/\[(\d{1,3}):([0-5]\d)(?:[.:](\d{1,3}))?\]/g)];
    const content=clean(raw.replace(/\[[^\]]*\]/g,''));
    for(const match of times)lines.push({at:(Number(match[1])*60000+Number(match[2])*1000+Number((match[3]||'0').padEnd(3,'0'))+offset)/1000,text:content});
  }
  if(!lines.length||lines.length>10000)throw new Error('没有找到有效的 [分:秒] 时间轴歌词');
  return lines.sort((a,b)=>a.at-b.at);
}
export function currentLine(lines,seconds){let lo=0,hi=lines.length;while(lo<hi){const mid=(lo+hi)>>1;if(lines[mid].at<=seconds)lo=mid+1;else hi=mid;}return lo?lines[lo-1].text:'';}
export function neteaseID(value){const raw=String(value??'').trim(),id=/^\d{1,18}$/.test(raw)?raw:raw.match(/^https?:\/\/(?:music\.163\.com|y\.music\.163\.com)\/[^\s]*[?&]id=(\d{1,18})(?:&|$)/)?.[1];if(!id)throw new Error('请填写网易云歌曲 ID 或 music.163.com 歌曲链接');return id;}
async function remoteJSON(path){
  // Fixed host only. No cookies, account tokens or arbitrary URL fetching.
  const response=await fetch('https://music.163.com'+path,{signal:AbortSignal.timeout(8000),headers:{Referer:'https://music.163.com/','User-Agent':'PixelBarStudio/0.1'}});
  if(!response.ok)throw new Error('网易云请求失败：'+response.status);
  let size=0,chunks=[];for await(const chunk of response.body){size+=chunk.length;if(size>1024*1024)throw new Error('网易云响应过大');chunks.push(chunk);}
  const result=JSON.parse(Buffer.concat(chunks).toString());if(result.code!==200)throw new Error('网易云暂时拒绝请求，请稍后重试或导入 LRC');return result;
}
export async function fetchNetEaseLyrics(id){const result=await remoteJSON('/api/song/lyric?id='+neteaseID(id)+'&lv=-1&kv=-1&tv=-1');const lrc=result.lrc?.lyric;if(!lrc)throw new Error('这首歌暂无时间轴歌词，可尝试导入本地 LRC');parseLRC(lrc);return lrc;}
export async function searchNetEase(title,artist){const result=await remoteJSON('/api/search/get?s='+encodeURIComponent(clean(title)+' '+clean(artist))+'&type=1&limit=5');return (result.result?.songs||[]).map(s=>({id:String(s.id),title:clean(s.name),artist:(s.artists||[]).map(a=>clean(a.name)).join(' / '),duration:Number(s.duration||0)/1000}));}
export async function readNowPlaying(){
  const base=process.env.PIXELBAR_MEDIAREMOTE_DIR||join(ROOT,'companion/mediaremote');
  const script=join(base,'mediaremote-adapter.pl');
  try{const {stdout}=await exec('/usr/bin/perl',[script,join(base,'MediaRemoteAdapter.framework'),'get','--now','--no-artwork'],{timeout:4000,maxBuffer:65536});const p=JSON.parse(stdout.trim());
    if(!p)return null;
    if(![p.bundleIdentifier,p.parentApplicationBundleIdentifier].includes('com.netease.163music'))return null;
    if(!p.title)return null;
    const position=Number(p.elapsedTimeNow??p.elapsedTime),duration=Number(p.duration);
    if(!Number.isFinite(position)||position<0)throw new Error('网易云未提供有效播放进度');
    return {title:clean(p.title),artist:clean(p.artist),position,duration:Number.isFinite(duration)?duration:0,playing:p.playing===true,bundleIdentifier:'com.netease.163music'};
  }catch(e){throw new Error(e.code==='ENOENT'?'播放读取组件未安装，请重新构建伴侣':'播放信息读取失败，请确认伴侣已更新、网易云已开启系统播放信息');}
}
export async function createLyrics({stateDir,send,restore,isBusy,readPlayer=readNowPlaying,lookup=searchNetEase,fetchLyrics=fetchNetEaseLyrics,now=Date.now}){
  let config={...DEFAULT_LYRICS},library=[],task=null,saveChain=Promise.resolve(),stopped=false,owned=false,needsEnter=true,lastSent=null,retryAt=0,pausedAt=0,revision=0,suspendedUntil=0,restorePending=false,preparingPrompter=false;
  let runtime={player:null,line:'',error:null,lastSentAt:null,source:null,status:'disabled'};
  const attempted=new Map();
  const prompter=await createPrompter({stateDir,now});
  try{config=validateLyricsSettings(JSON.parse(await readFile(join(stateDir,'lyrics-settings.json'),'utf8')));}catch(e){if(e.code!=='ENOENT')runtime.error='歌词设置读取失败，原文件保留，自动显示已关闭';}
  try{const saved=JSON.parse(await readFile(join(stateDir,'lyrics-library.json'),'utf8'));if(!Array.isArray(saved)||saved.length>100)throw new Error();library=saved.map(item=>{if(typeof item.title!=='string'||!item.title.trim()||typeof item.artist!=='string')throw new Error();return {...item,lines:parseLRC(item.lrc)};});}catch(e){if(e.code!=='ENOENT')runtime.error='歌词库读取失败，原文件未覆盖';}
  async function persist(name,data){const path=join(stateDir,name+'.json');await writeFile(path+'.tmp',JSON.stringify(data,null,2),{mode:0o600});await rename(path+'.tmp',path);}
  const serial=fn=>{saveChain=saveChain.catch(()=>{}).then(fn);return saveChain;};
  const snapshot=()=>({settings:{...config},runtime:structuredClone({...runtime,active:owned,canvasPaused:owned||restorePending,restoringCanvas:restorePending}),prompter:prompter.status(),library:library.map(({title,artist,source,id,updatedAt,lines})=>({title,artist,source,id,updatedAt,lineCount:lines.length,key:trackKey(title,artist)}))});
  async function release(){
    if(isBusy())return;
    if(owned){await send('',()=>!stopped);owned=false;needsEnter=true;lastSent=null;runtime.line='';runtime.source=null;restorePending=config.restoreCanvas;}
    if(restorePending){await restore();restorePending=false;runtime.lastCanvasPushAt=now();}
  }
  async function store({title,artist='',lrc,source='local',id=null}){
    title=clean(title);artist=clean(artist);if(!title)throw new Error('请填写需要绑定的歌曲名称');const lines=parseLRC(lrc),entry={title,artist,lrc,source,id,updatedAt:now(),lines};
    return serial(async()=>{const next=[entry,...library.filter(e=>trackKey(e.title,e.artist)!==trackKey(title,artist))].slice(0,100);await persist('lyrics-library',next.map(({lines,...item})=>item));library=next;revision++;lastSent=null;return snapshot();});
  }
  const tick=()=>{if(task)return task;task=(async()=>{
    if(stopped||preparingPrompter)return;
    if(!config.enabled){runtime.status='disabled';if(now()>=retryAt)try{const hadScreen=owned||restorePending;await release();if(hadScreen&&!owned&&!restorePending)runtime.error=null;}catch(e){runtime.error=e.message;retryAt=now()+10000;}return;}
    if(now()<suspendedUntil){runtime.status='suspended';return;}
    if(now()<retryAt)return;
    const rev=revision;
    try{
      if(restorePending){await release();if(restorePending)return;}
      if(config.source==='prompter'){
        const prompt=prompter.step(config);runtime.player=null;runtime.source='prompter';runtime.error=null;
        if(!['playing','paused'].includes(prompt.state)){runtime.status=prompt.state==='finished'?'prompter-finished':'prompter-idle';await release();return;}
        runtime.line=prompt.line;runtime.status=prompt.state==='paused'?'prompter-paused':'prompter-playing';
        if(isBusy())return;
        if(!owned||needsEnter||prompt.line!==lastSent){const result=await send(prompt.line,()=>!stopped&&config.enabled&&config.source==='prompter'&&revision===rev,!owned||needsEnter,{transition:config.lyricTransition});if(result?.skipped)return;owned=true;needsEnter=false;lastSent=prompt.line;runtime.lastSentAt=now();runtime.sentText=result?.text??prompt.line;runtime.transport=result?.acknowledged===true?'acknowledged':'sent';runtime.truncated=result?.truncated===true;}
        prompter.displayed(config);return;
      }
      const player=await readPlayer();if(stopped||rev!==revision)return;runtime.player=player;runtime.error=null;
      if(!player?.playing){runtime.status=player?'paused':'waiting-player';pausedAt ||= now();if(now()-pausedAt>=3000){await release();runtime.line='';runtime.source=null;}return;}
      pausedAt=0;
      const key=trackKey(player.title,player.artist);let entry=library.find(e=>trackKey(e.title,e.artist)===key);
      if(!entry&&config.autoMatch&&now()>=(attempted.get(key)||0)){
        attempted.set(key,now()+60000);if(attempted.size>200)attempted.delete(attempted.keys().next().value);runtime.status='matching';
        const candidates=await lookup(player.title,player.artist);
        const exact=candidates.find(c=>trackKey(c.title,c.artist)===key&&(!player.duration||!c.duration||Math.abs(player.duration-c.duration)<5));
        if(exact){const lrc=await fetchLyrics(exact.id);if(stopped||rev!==revision)return;await store({title:player.title,artist:player.artist,lrc,source:'netease',id:exact.id});runtime.status='ready';return;}
        else if(stopped||rev!==revision)return;
      }
      if(stopped||!config.enabled)return;
      if(!entry){runtime.status='needs-lyrics';runtime.line='';runtime.source=null;await release();return;}
      const line=currentLine(entry.lines,player.position+config.offsetMs/1000);runtime.line=line;runtime.source=entry.source;runtime.status='ready';
      if(isBusy())return;
      if(!owned||needsEnter&&line!==''||line!==lastSent){const activeRevision=revision;const result=await send(line,()=>!stopped&&config.enabled&&revision===activeRevision,!owned||needsEnter,{transition:config.lyricTransition});if(result?.skipped)return;owned=true;if(line)needsEnter=false;lastSent=line;runtime.lastSentAt=now();runtime.sentText=result?.text??line;runtime.transport=result?.acknowledged===true?'acknowledged':'sent';runtime.truncated=result?.truncated===true;}
      runtime.status='displaying';
    }catch(e){runtime.error=e.message;runtime.status='error';retryAt=now()+10000;if(!restorePending)try{await release();}catch{}}
  })().finally(()=>{task=null;});return task;};
  return {snapshot,tick,active:()=>owned,blocksCanvas:()=>owned||restorePending||config.enabled&&(!!task||runtime.player?.playing&&['ready','matching'].includes(runtime.status)),
    configure:next=>serial(async()=>{next=validateLyricsSettings(next);await persist('lyrics-settings',next);if(next.source!==config.source||!next.enabled)prompter.command('stop');config=next;revision++;retryAt=0;attempted.clear();needsEnter=true;lastSent=null;prompter.invalidate();runtime.error=null;return snapshot();}),
    store,importSong:async data=>{const id=neteaseID(data.id);return store({...data,id,lrc:await fetchLyrics(id),source:'netease'});},
    remove:key=>serial(async()=>{const next=library.filter(e=>trackKey(e.title,e.artist)!==key);await persist('lyrics-library',next.map(({lines,...item})=>item));library=next;revision++;lastSent=null;return snapshot();}),
    search:async()=>{const p=runtime.player;if(!p)throw new Error('请先在网易云播放歌曲，再点击检测播放');return lookup(p.title,p.artist);},
    detect:async()=>{runtime.player=await readPlayer();return snapshot();},
    prompterDocument:()=>prompter.document(),
    savePrompter:async text=>{const result=await prompter.save(text);revision++;lastSent=null;return result;},
    startPrompter:async data=>{
      const next=validateLyricsSettings({...data.settings,source:'prompter',enabled:true});promptPages(data.text);
      return serial(async()=>{preparingPrompter=true;revision++;try{
        await prompter.save(data.text);await persist('lyrics-settings',next);config=next;revision++;needsEnter=true;lastSent=null;retryAt=0;suspendedUntil=0;runtime.error=null;prompter.command('start');
        return {...snapshot(),document:prompter.document()};
      }finally{preparingPrompter=false;}});
    },
    commandPrompter:action=>{if(action!=='stop'&&(!config.enabled||config.source!=='prompter'))throw new Error('请先选择提词器模式，启用并保存文字显示设置');prompter.command(action);revision++;retryAt=0;suspendedUntil=0;return snapshot();},
    test:async(text='网易云歌词测试')=>{if(typeof text!=='string'||!text.trim()||/[\p{Cc}]/u.test(text)||Buffer.byteLength(text)>240)throw new Error('测试文字需要单行，最多240字节');if(!config.enabled)throw new Error('请先启用并保存歌词设置');if(isBusy())throw new Error('设备正在上传，请完成后再试');if(task)await task;if(!config.enabled)throw new Error('歌词设置已关闭');if(task||isBusy())throw new Error('设备或歌词正在处理，请稍后再试');const rev=revision;task=(async()=>{const result=await send(text,()=>!stopped&&config.enabled&&revision===rev,true,{transition:config.lyricTransition});if(result?.skipped)return snapshot();owned=true;needsEnter=false;lastSent=text;runtime.line=lastSent;runtime.sentText=result?.text??text;runtime.transport=result?.acknowledged===true?'acknowledged':'sent';runtime.lastSentAt=now();runtime.status='testing';suspendedUntil=now()+15000;return snapshot();})().finally(()=>{task=null;});return task;},
    suspend:()=>{suspendedUntil=now()+15000;revision++;needsEnter=true;lastSent=null;},
    close:async()=>{stopped=true;revision++;await Promise.allSettled([task,saveChain,prompter.close()].filter(Boolean));}
  };
}
