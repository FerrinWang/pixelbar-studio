// Isolated browser QA: never opens the HID engine or production state directory.
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createStudio} from '../server/server.js';
const stateDir=await mkdtemp(join(tmpdir(),'pixelbar-layout-qa-'));
const app=await createStudio({port:4187,stateDir,engineCall:async args=>{
 if(args[0]==='status')return {connected:false,busy:false};
 if(args[0]==='quota')return {primary:{usedPercent:26,windowDurationMins:300,resetsAt:Math.floor(Date.now()/1000)+3600},secondary:{usedPercent:4,windowDurationMins:10080,resetsAt:Math.floor(Date.now()/1000)+604800}};
 if(args[0]==='settings')return {screen:{color:'#FF0000'},lighting:{arrays:[{array:32,currentIndex:3,groups:[...[1,2,3,4,5,6].map(index=>({index,rgb:[255,0,0],brightness:20,speed:8})),{index:7,rgb:[0,0,1]}]}]}};
 throw new Error('QA 禁止设备写入');
}});
console.log(`Isolated QA (mock data, no hardware): http://127.0.0.1:${app.port}`);
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,async()=>{await app.close();process.exit(0);});
