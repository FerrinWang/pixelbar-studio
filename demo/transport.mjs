import {runEngine} from '../server/server.js';
import {resolve} from 'node:path';
export const engine=resolve(import.meta.dirname,'../companion/pixelbar-engine');
export async function ensureIndependent(){
 try{const response=await fetch('http://127.0.0.1:4173/',{signal:AbortSignal.timeout(700)});if(response.ok)throw new Error('请先从菜单栏退出 PixelBar Studio 伴侣，避免自动推送干扰拍摄。演示结束再打开即可，原设置不会被修改。');}catch(e){if(!['TypeError','TimeoutError'].includes(e.name))throw e;}
}
export async function direct(args,onProgress=()=>{}){await ensureIndependent();return runEngine(engine,args,180000,onProgress);}
