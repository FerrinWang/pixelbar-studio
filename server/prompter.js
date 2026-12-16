import {readFile,writeFile,rename} from 'node:fs/promises';
import {join} from 'node:path';
import {promptPages} from '../web/core/prompter-text.js';
export {promptPages};
export async function createPrompter({stateDir,now=Date.now}){
  let text='',pages=[],state='idle',index=0,nextAt=null,displayedIndex=null,error=null,saveChain=Promise.resolve();
  try{text=JSON.parse(await readFile(join(stateDir,'prompter-text.json'),'utf8')).text;pages=promptPages(text);}catch(e){text='';pages=[];if(e.code!=='ENOENT')error='提词文本读取失败，原文件保留';}
  const status=()=>({state,index,total:pages.length,line:pages[index]||'',nextAt,error});
  return {
    status,document:()=>({text,pages,...status()}),
    save:next=>{const nextPages=promptPages(next);saveChain=saveChain.catch(()=>{}).then(async()=>{const file=join(stateDir,'prompter-text.json');await writeFile(file+'.tmp',JSON.stringify({version:1,text:next}),{mode:0o600});await rename(file+'.tmp',file);text=next;pages=nextPages;state='idle';index=0;nextAt=null;displayedIndex=null;error=null;return {text,pages,...status()};});return saveChain;},
    command(action){
      if(!['start','pause','resume','previous','next','stop'].includes(action))throw new Error('未知提词操作');
      if(action!=='stop'&&!pages.length)throw new Error('请先上传或保存提词文本');
      if(action==='start'){state='playing';index=0;displayedIndex=null;nextAt=null;}
      if(action==='pause'){if(state==='playing')state='paused';nextAt=null;}
      if(action==='resume'){if(state==='paused'){state='playing';nextAt=null;displayedIndex=null;}}
      if(action==='stop'){state='idle';nextAt=null;}
      if(action==='previous'||action==='next'){index=Math.max(0,Math.min(pages.length-1,index+(action==='next'?1:-1)));if(state==='idle'||state==='finished')state='paused';nextAt=null;displayedIndex=null;}
      return status();
    },
    step({prompterAuto,prompterIntervalMs,prompterLoop}){
      if(state==='playing'&&prompterAuto&&nextAt!==null&&now()>=nextAt){
        if(index+1<pages.length){index++;displayedIndex=null;nextAt=null;}
        else if(prompterLoop){index=0;displayedIndex=null;nextAt=null;}
        else{state='finished';nextAt=null;}
      }
      return status();
    },
    displayed(config){if(state==='playing'&&displayedIndex!==index){displayedIndex=index;nextAt=now()+config.prompterIntervalMs;}},
    invalidate(){displayedIndex=null;nextAt=null;},
    close:()=>saveChain.catch(()=>{})
  };
}
