import test from 'node:test';
import assert from 'node:assert/strict';
import {snapPosition,sceneIssues,draftCandidate,componentCategory} from '../web/core/editor-tools.js';
import {renderFrame,renderPlayback,contentUpdateTags} from '../web/core/render.js';
import {autoUploadInterval} from '../server/auto-cadence.js';
import {explainError} from '../web/core/status-messages.js';
const e={id:'box',type:'rectangle',x:4,y:4,width:20,height:12,props:{filled:true}};
test('Known connection errors are readable while unexpected diagnostic details remain visible',()=>{
 assert.match(explainError('PixelBar is not connected.'),/USB/);assert.match(explainError('PixelBar is in use by another application.'),/TempoHub/);assert.equal(explainError('unexpected protocol 0x17'), 'unexpected protocol 0x17');
});
test('Magnetic placement is opt-in, respects bounds and ignores hidden guides',()=>{
 assert.deepEqual(snapPosition(e,{x:1,y:1},[],false),{x:1,y:1});assert.deepEqual(snapPosition(e,{x:1,y:1},[],true),{x:0,y:0});
 assert.deepEqual(snapPosition(e,{x:500,y:-4},[],false),{x:236,y:0});
 assert.deepEqual(snapPosition(e,{x:49,y:4},[{...e,id:'other',x:50,props:{hidden:true}}],true),{x:49,y:4});
});
test('Scene checks are advisory and never mutate existing materials',()=>{
 const a={...e,type:'text',props:{text:'abc'}},b={...e,id:'second',type:'text',props:{text:'123'}};
 const scene={elements:[a,b]},original=JSON.stringify(scene);assert.equal(sceneIssues(scene).length,1);assert.equal(JSON.stringify(scene),original);
 assert.equal(sceneIssues({elements:[a,{...b,props:{hidden:true}}]}).length,0);
 assert.equal(componentCategory('codex-reset'),'data');assert.equal(componentCategory('clock'),'text');
});
test('Draft recovery requires a different valid scene, never silently replaces saved scene',()=>{
 const scene={schemaVersion:1,width:256,height:32,elements:[e]},raw=JSON.stringify({version:1,scene,at:100});
 assert.equal(draftCandidate(raw,scene),null);assert.ok(draftCandidate(raw,{...scene,elements:[]}));assert.equal(draftCandidate('invalid',scene),null);
});
test('Hidden layers are absent from device frames, animation plans and timing policy',()=>{
 const scene={schemaVersion:1,elements:[{...e,props:{...e.props,hidden:true}},{id:'c',type:'clock',x:60,y:0,width:30,height:5,props:{hidden:true,blinkColon:true}}]};
 assert.ok(renderFrame(scene,{now:0}).every(v=>v===0));assert.equal(renderPlayback(scene,{now:0}).delay,null);assert.equal(autoUploadInterval(scene),300000);
});
test('Editor-only labels and position locks never trigger content uploads',()=>{
 const scene={schemaVersion:1,elements:[e]},tags=contentUpdateTags(scene,{now:0});
 assert.deepEqual(tags,contentUpdateTags({schemaVersion:1,elements:[{...e,props:{...e.props,layerName:'My material',locked:true}}]},{now:0}));
});
