import test from 'node:test';
import assert from 'node:assert/strict';
import {componentSchema,propertyVisible,propertyGroup} from '../web/core/component-schema.js';
import {barHeight} from '../web/core/bar-appearance.js';
import {renderFrame,renderPlayback,measureElement,builtins,registerPlugin} from '../web/core/render.js';
import {manifest as reset,render,measure} from '../web/plugins/codex-reset.js';
import {animationPresets,presetFrames} from '../web/core/animation-presets.js';
import {validatePluginModule} from '../web/core/plugin-contract.js';
import * as template from '../docs/templates/my-component.mjs';
registerPlugin(reset,render,measure);
test('shared schemas group related fields and hide only irrelevant animation controls',()=>{
 const schema=componentSchema(builtins.find(p=>p.id==='progress'));
 assert.equal(propertyGroup(schema.find(p=>p.name==='barHeight')),'进度条尺寸与外观');
 for(const name of ['barWidth','barDirection','barSpeed']){const property=schema.find(p=>p.name===name);assert.equal(propertyVisible(property,{},schema),false);assert.equal(propertyVisible(property,{barAnimation:'horizontal'},schema),true);}
 assert.equal(propertyVisible(schema.find(p=>p.name==='barSlope'),{barAnimation:'horizontal'},schema),false);
 assert.equal(propertyVisible(schema.find(p=>p.name==='barSlope'),{barAnimation:'vertical'},schema),true);
});
test('all three progress components support explicit thickness without increasing animation frame count',()=>{
 const now=1000000,data={now,quota:{primary:{usedPercent:40,resetsAt:2000,windowDurationMins:300},secondary:{usedPercent:60,resetsAt:3000,windowDurationMins:10080}}};
 for(const type of ['progress','codex-quota','codex-reset']){
  const e={id:'test',type,x:0,y:0,width:128,height:24,props:{autoFit:true,totalWidth:128,showLabel:false,label:'',showBar:true,showCountdown:false,showWindow:false,window:'primary',value:60,barAnimation:'vertical'}};
  const before=renderPlayback({schemaVersion:1,elements:[e]},data).frames.length;
  e.props.barHeight=12;e.props.barStyle='ticks';const size=measureElement(e,data);assert.ok(size.height>=12);assert.equal(size.width,128);
  assert.equal(renderPlayback({schemaVersion:1,elements:[e]},data).frames.length,before);
  assert.equal(renderFrame({schemaVersion:1,elements:[e]},data).length,1024);
 }
 assert.equal(barHeight({barHeight:100}),24);assert.equal(barHeight({barHeight:-1}),5);
});
test('appearance styles change pixels, not original props, and keep output deterministic',()=>{
 const e={id:'bar',type:'progress',x:0,y:0,width:100,height:16,props:{label:'',value:75,barHeight:16}},scene={schemaVersion:1,elements:[e]};const original=JSON.stringify(scene),classic=renderFrame(scene,{now:0});assert.equal(JSON.stringify(scene),original);
 for(const style of ['ticks','capsule']){const next=structuredClone(scene);next.elements[0].props.barStyle=style;const bytes=renderFrame(next,{now:0});assert.notDeepEqual(bytes,classic);assert.deepEqual(bytes,renderFrame(next,{now:0}));}
});
test('animation presets are independent, bounded and visibly distinct',()=>{
 for(const p of animationPresets){const frames=presetFrames(p.id);assert.equal(frames.length,p.count);assert.ok(p.count<=4);assert.ok(frames.every(f=>f.length===1024));assert.notDeepEqual(frames[0],frames[1]);frames[0].fill(0);assert.ok(presetFrames(p.id)[0].some(Boolean));}
});
test('plugin contract accepts single-file template and rejects collisions or unsupported schemas',()=>{
 assert.equal(validatePluginModule(template).manifest.apiVersion,1);
 assert.throws(()=>validatePluginModule(template,['my-component']),/已存在/);
 assert.throws(()=>validatePluginModule({...template,manifest:{...template.manifest,apiVersion:9}}),/版本/);
 assert.throws(()=>validatePluginModule({...template,manifest:{...template.manifest,schema:[{name:'x',type:'script'}]}}),/控件/);
 assert.deepEqual(template.measure({props:{label:'V'}},{}),{width:7,height:12});
});
