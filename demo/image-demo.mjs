import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {demoFrame} from './art.js';
import {direct} from './transport.mjs';
const dir=await mkdtemp(join(tmpdir(),'pixelbar-film-image-'));
try{
 const input=process.argv[2],frame=input?await readFile(resolve(input)):demoFrame();
 if(frame.length!==1024)throw new Error('自定义输入需要是256×32单色page-major帧（1024字节）；普通PNG/JPG请在独立演示网页上传。');
 const file=join(dir,'preset.bin');await writeFile(file,frame,{mode:0o600});
 console.log('直接上传图片：不推新闻，不遮挡“图片上传中”，不修改颜色或提示音。');
 console.log(await direct(['demo-image',file],p=>console.log(`${Math.floor(p.completedBytes/p.totalBytes*100)}%`)));
}catch(e){console.error(e.message);process.exitCode=1;}finally{await rm(dir,{recursive:true,force:true});}
