import test from 'node:test';
import assert from 'node:assert/strict';
import {contentUpdateTags,registerPlugin,renderPlayback} from '../web/core/render.js';
import {manifest,render,measure} from '../web/plugins/codex-reset.js';
import {createStudio} from '../server/server.js';
import {mkdtemp,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
registerPlugin(manifest,render,measure);
test('Background polling never resends date-only animation as progress elapses',async()=>{
 const stateDir=await mkdtemp(join(tmpdir(),'pixelbar-content-')),originalNow=Date.now;let now=60000,pushes=0,reset=3600000,app;
 Date.now=()=>now;
 try{
  await writeFile(join(stateDir,'studio.json'),JSON.stringify({scene:{schemaVersion:1,width:256,height:32,elements:[e]},autoPush:true}));
  app=await createStudio({port:0,stateDir,interval:60000,engineCall:async args=>{if(args[0]==='status')return {connected:true,busy:false};if(args[0]==='quota')return {primary:{usedPercent:20,resetsAt:reset,windowDurationMins:60}};if(['push','animation'].includes(args[0]))pushes++;return {ok:true};}});
  await app.tick();assert.equal(pushes,1);
  assert.deepEqual(app.status().autoPushHistory,[60000]);
  reset+=86400000;now=75000;await app.tick();assert.equal(pushes,1,'changed date is queued until five-minute floor');reset-=86400000;
  for(const t of [75000,90000,120000,1800000]){now=t;await app.tick();assert.equal(pushes,1);}
  reset+=86400000;await app.tick();assert.equal(pushes,2);
  assert.deepEqual(app.status().autoPushHistory,[1800000,60000]);
 }finally{if(app)await app.close();Date.now=originalNow;}
});
const e={id:'r',type:'codex-reset',x:0,y:0,width:256,height:5,props:{showBar:true,totalWidth:256,showCountdown:false,showDate:true,barAnimation:'vertical'}};
const data={now:60000,quota:{status:'live',primary:{resetsAt:3600000,windowDurationMins:60}}};
test('Date-only reset tags ignore elapsed minutes but react to displayed reset date',()=>{
 const scene={schemaVersion:1,elements:[e]},key=contentUpdateTags(scene,data);
 assert.deepEqual(key,contentUpdateTags(scene,{...data,now:1800000}));
 assert.notDeepEqual(key,contentUpdateTags(scene,{...data,quota:{...data.quota,primary:{...data.quota.primary,resetsAt:3600000+86400000}}}));
});
test('Countdown minute and clock minute change tags; subminute time and animation loops do not',()=>{
 const scene={schemaVersion:1,elements:[{...e,props:{...e.props,showCountdown:true}},{id:'c',type:'clock',x:0,y:12,width:40,height:5,props:{blinkColon:true}}]};
 const key=contentUpdateTags(scene,data);
 assert.deepEqual(key,contentUpdateTags(scene,{...data,now:62000}));
 assert.notDeepEqual(key,contentUpdateTags(scene,{...data,now:120000}));
 const animation={schemaVersion:1,elements:[{id:'p',type:'progress',x:0,y:0,width:64,height:8,props:{value:70,barAnimation:'vertical'}}]};
 assert.deepEqual(contentUpdateTags(animation,{now:0}),contentUpdateTags(animation,{now:15000}));
 assert.deepEqual(renderPlayback(animation,{now:0}),renderPlayback(animation,{now:15000}));
});
test('Hidden data changes never change tags; visible quota changes do',()=>{
 const scene={schemaVersion:1,elements:[{id:'q',type:'codex-quota',x:0,y:0,width:120,height:24,props:{showLabel:false}}]},before=contentUpdateTags(scene,{now:0,quota:{primary:{usedPercent:20,resetsAt:100}}});
 assert.deepEqual(before,contentUpdateTags(scene,{now:500,quota:{primary:{usedPercent:20,resetsAt:200}}}));
 assert.notDeepEqual(before,contentUpdateTags(scene,{now:500,quota:{primary:{usedPercent:21,resetsAt:200}}}));
});
