import test from 'node:test';
import assert from 'node:assert/strict';
import {timerDuration,timerState,timerAction,isTimer} from '../web/core/progress-timer.js';
import {settingsPayload,lightingEffects} from '../web/core/lighting-model.js';
import {renderFrame,contentUpdateTags,renderPlayback} from '../web/core/render.js';
import {autoUploadInterval} from '../server/auto-cadence.js';
test('timer supports day/hour/minute durations, pause/resume/reset and both directions',()=>{
 let p={progressMode:'countdown',durationDays:1,durationHours:2,durationMinutes:30};assert.equal(timerDuration(p),95400000);
 p=timerAction(p,'start',60000);const s=timerState(p,3660000);assert.equal(s.remaining,91800000);assert.equal(s.text,'1D 01:30');
 p=timerAction(p,'pause',3660000);assert.equal(timerState(p,9000000).elapsed,3600000);p=timerAction(p,'start',10000000);assert.equal(timerState(p,10060000).elapsed,3660000);
 assert.equal(timerState({...p,progressMode:'countup'},10060000).text,'01:01');
 assert.equal(timerState(timerAction(p,'reset'),10060000).elapsed,0);
 assert.throws(()=>timerAction({durationDays:0,durationHours:0,durationMinutes:0},'start'),/大于零/);
 assert.equal(isTimer({}),false);assert.equal(isTimer({progressMode:'manual'}),false);
});
test('timer finishes once, survives serializing and never triggers subminute automatic uploads',()=>{
 const p=timerAction({progressMode:'countdown',durationMinutes:30,showTimerText:true},'start',60000),e={id:'t',type:'progress',x:0,y:0,width:100,height:20,props:p},scene={schemaVersion:1,elements:[e]};
 assert.deepEqual(contentUpdateTags(scene,{now:61000}),contentUpdateTags(scene,{now:119000}));assert.notDeepEqual(contentUpdateTags(scene,{now:61000}),contentUpdateTags(scene,{now:120000}));
 assert.equal(autoUploadInterval(scene),60000);assert.equal(autoUploadInterval({elements:[{...e,props:timerAction(p,'pause',120000)}]}),300000);
 const restored=JSON.parse(JSON.stringify(p));assert.equal(timerState(restored,1900000).complete,true);assert.equal(timerState(restored,9999999).ratio,0);assert.equal(renderPlayback(scene,{now:120000}).frames.length,1);
});
test('capsule is visibly different from classic even at default 5/6px thickness',()=>{
 for(const h of [5,6,8,16]){const e={id:'p',type:'progress',x:0,y:0,width:60,height:h,props:{label:'',value:60,barHeight:h}},scene={schemaVersion:1,elements:[e]},classic=renderFrame(scene,{now:0});const rounded=renderFrame({schemaVersion:1,elements:[{...e,props:{...e.props,barStyle:'capsule'}}]},{now:0});assert.notDeepEqual(rounded,classic);assert.equal(rounded[0]&1,0);assert.equal(classic[0]&1,1);}
});
test('lighting payloads write only the changed target and exclude unsupported effect parameters',()=>{
 const baseline={screen:{supported:true,color:'#ff0000'},lighting:{supported:true,color:'#ff0000',brightness:20,enabled:true,effect:'solid',speed:8}},draft={screen:{color:'#FF0000'},lighting:{...baseline.lighting}};
 assert.deepEqual(settingsPayload(baseline,draft),{});draft.screen.color='#ffffff';assert.deepEqual(settingsPayload(baseline,draft),{screen:{color:'#ffffff'}});
 draft.screen.color='#ff0000';draft.lighting.effect='rainbow';draft.lighting.speed=1;const payload=settingsPayload(baseline,draft);assert.ok(payload.lighting);assert.equal(payload.lighting.speed,undefined);assert.equal(payload.screen,undefined);
 assert.equal(lightingEffects.filter(e=>e.color).length,2);assert.equal(lightingEffects.filter(e=>e.speed).length,2);
 assert.deepEqual(settingsPayload({screen:{supported:false},lighting:{supported:false}},draft),{});
});
