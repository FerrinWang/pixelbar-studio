import test from 'node:test';
import assert from 'node:assert/strict';
import {autoUploadDue,autoUploadInterval} from '../server/auto-cadence.js';
test('Uploads have a one-minute floor, and five-minute floor without running time displays',()=>{
 const scene=props=>({elements:[{type:'codex-reset',props}]});
 for(const props of [{showCountdown:false,showDate:true},{showCountdown:false,showTime:true}]){
  assert.equal(autoUploadInterval(scene(props)),300000);assert.equal(autoUploadDue(scene(props),0,299999),false);assert.equal(autoUploadDue(scene(props),0,300000),true);
 }
 assert.equal(autoUploadInterval(scene({showCountdown:true})),60000);
 const clock={elements:[{type:'clock',props:{blinkColon:true}}]};assert.equal(autoUploadDue(clock,0,59999),false);assert.equal(autoUploadDue(clock,0,60000),true);
 assert.equal(autoUploadInterval({elements:[{type:'progress',props:{barAnimation:'vertical'}}]}),300000);
 assert.equal(autoUploadDue(clock,null,0),true);
});
