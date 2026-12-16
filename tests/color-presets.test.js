import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultColorPresets,validateColorPresets,addColorPreset} from '../web/core/color-presets.js';
import {copyScreenCalibrationToLighting} from '../web/core/calibration-chart.js';
test('default swatches remove pale pink and use full saturation/value hues',()=>{
 assert.equal(defaultColorPresets.length,8);assert.ok(!defaultColorPresets.includes('#FFCCCC'));
 for(const hex of defaultColorPresets.slice(1)){const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));assert.equal(Math.min(...rgb),0);assert.equal(Math.max(...rgb),255);}
});
test('custom presets isolate targets, deduplicate and preserve inputs',()=>{
 const original=validateColorPresets({version:1}),before=JSON.stringify(original),next=addColorPreset(original,'screen','#aabbcc');assert.deepEqual(next.screen,['#AABBCC']);assert.deepEqual(next.lighting,[]);assert.equal(JSON.stringify(original),before);assert.deepEqual(addColorPreset(next,'screen','#AABBCC'),next);assert.deepEqual(addColorPreset(original,'lighting','#FF0000'),original);assert.throws(()=>addColorPreset(original,'bad','#AABBCC'));assert.throws(()=>validateColorPresets({version:1,screen:Array(33).fill('#AABBCC')}));
});
test('screen calibration reuse fills only missing lighting samples without altering originals',()=>{
 const profile={version:1,enabled:true,samples:[{target:'screen',input:'#FF0000',observed:'#DD1122'},{target:'screen',input:'#00FF00',observed:'#22DD33'},{target:'lighting',input:'#FF0000',observed:'#CC2233'}]},before=JSON.stringify(profile),next=copyScreenCalibrationToLighting(profile);
 assert.equal(next.samples.length,4);assert.equal(next.samples.find(s=>s.target==='lighting'&&s.input==='#FF0000').observed,'#CC2233');assert.equal(next.samples.at(-1).observed,'#22DD33');assert.equal(JSON.stringify(profile),before);assert.deepEqual(copyScreenCalibrationToLighting(next),next);assert.throws(()=>copyScreenCalibrationToLighting({...profile,samples:[]}));
});
