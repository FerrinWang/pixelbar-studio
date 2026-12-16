import test from 'node:test';
import assert from 'node:assert/strict';
import {lightingPreview} from '../web/core/lighting-preview.js';
test('tide is spatially uniform cycling RGB with breath; rainbow stays uniformly lit while changing hue',()=>{
 for(const effect of ['tide','rainbow'])for(const t of [0,.75,1.5,3]){const {samples}=lightingPreview(effect,t);assert.equal(new Set(samples.map(s=>s.color)).size,1);assert.equal(new Set(samples.map(s=>s.level)).size,1);}
 assert.notEqual(lightingPreview('rainbow',0).samples[0].color,lightingPreview('rainbow',3).samples[0].color);
 assert.equal(lightingPreview('rainbow',0).samples[0].level,1);assert.equal(lightingPreview('rainbow',3).samples[0].level,1);
 assert.equal(lightingPreview('tide',0).samples[0].level,0);assert.equal(lightingPreview('tide',1.5).samples[0].level,1);
});
test('dynamic keeps its centre lit, fixed spatial rainbow, and left/right grow-return order',()=>{
 const phases=[.75,2.25,3.75,5.25].map(t=>lightingPreview('dynamic',t));for(const phase of phases){assert.equal(phase.samples[24].level,1);assert.deepEqual(phase.samples.map(s=>s.color),phases[0].samples.map(s=>s.color));}
 assert.equal(phases[0].samples[18].level,1);assert.equal(phases[0].samples[30].level,0);assert.equal(phases[2].samples[18].level,0);assert.equal(phases[2].samples[30].level,1);
 assert.match(phases[1].stage,/左侧 → 中心/);assert.match(phases[3].stage,/右侧 → 中心/);
});
test('shadow sweeps both ways then blacks out, reveals centre-outward, and blacks out again',()=>{
 const a=lightingPreview('shadow',.375),b=lightingPreview('shadow',1.875);assert.ok(a.samples[12].level);assert.ok(b.samples[36].level);
 for(const t of [3.5,6.5,8.5])assert.ok(lightingPreview('shadow',t).samples.every(s=>s.level===0));
 const centre=lightingPreview('shadow',5.25);assert.equal(centre.samples[24].level,1);assert.equal(centre.samples[0].level,0);assert.equal(centre.samples[48].level,0);assert.deepEqual(centre.samples.map(s=>s.color),a.samples.map(s=>s.color));
 assert.deepEqual(lightingPreview('shadow',0),lightingPreview('shadow',9));
});
test('shadow and dynamic have continuous partial-brightness edges rather than binary position jumps',()=>{
 for(const effect of ['shadow','dynamic']){
  const a=lightingPreview(effect,.731,'#FFFFFF',257),b=lightingPreview(effect,.739,'#FFFFFF',257);
  assert.ok(a.samples.some(s=>s.level>0&&s.level<1));
  assert.ok(a.samples.every((s,i)=>Math.abs(s.level-b.samples[i].level)<.2));
  assert.deepEqual(a.samples.map(s=>s.color),b.samples.map(s=>s.color));
 }
 const blackout=lightingPreview('shadow',3.5,'#FFFFFF',257);
 assert.ok(blackout.samples.every(s=>s.level===0));assert.ok(new Set(blackout.samples.map(s=>s.color)).size>20);
});
