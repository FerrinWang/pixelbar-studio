import {readFile,writeFile,rename} from 'node:fs/promises';
import {join} from 'node:path';
export function normalizeHistory(value){
 return (Array.isArray(value)?value:[]).filter(at=>Number.isSafeInteger(at)&&at>=0).sort((a,b)=>b-a).slice(0,10);
}
export async function createAutoPushHistory(stateDir){
 const file=join(stateDir,'auto-push-history.json');let items=[];
 try{items=normalizeHistory(JSON.parse(await readFile(file,'utf8')));}catch(e){if(e.code!=='ENOENT')console.warn('Automatic push history unavailable; original file preserved until next successful push.');}
 let chain=Promise.resolve();
 return {
  get items(){return [...items];},
  record(at){items=normalizeHistory([at,...items]);const snapshot=JSON.stringify(items,null,2);chain=chain.catch(()=>{}).then(async()=>{await writeFile(file+'.tmp',snapshot,{mode:0o600});await rename(file+'.tmp',file);});return chain;},
  flush(){return chain;}
 };
}
