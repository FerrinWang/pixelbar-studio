import test from 'node:test';
import assert from 'node:assert/strict';
import {calibrationChart,validateChart,saveCalibrationSample,copyScreenCalibrationToLighting} from '../web/core/calibration-chart.js';
import {validateCalibration,createAppearanceEstimator} from '../web/core/color-calibration.js';
test('brightness chart has seven pure hues plus gray at five fixed HSV values',()=>{
 const chart=calibrationChart(3,'brightness');assert.equal(chart.steps,5);assert.deepEqual(chart.levels,[20,40,60,80,100]);assert.equal(chart.rows.length,8);assert.equal(new Set(chart.rows.flatMap(r=>r.cells.map(c=>c.input))).size,40);
 assert.deepEqual(chart.rows[0].cells.map(c=>c.input),['#330000','#660000','#990000','#CC0000','#FF0000']);assert.equal(chart.rows[7].cells[0].input,'#333333');
 for(const row of chart.rows.slice(0,7)){assert.equal(row.kind,'brightness');for(const cell of row.cells){const rgb=[1,3,5].map(i=>parseInt(cell.input.slice(i,i+2),16));assert.equal(Math.max(...rgb),Math.round(cell.level*255/100));assert.equal(Math.min(...rgb),0);}}
});
test('old chart settings and saturation samples survive switching brightness mode',()=>{
 const old=validateChart({steps:3,extras:[]});assert.equal(old.mode,'saturation');const changed=validateChart({...old,mode:'brightness'});assert.equal(changed.steps,3);assert.equal(calibrationChart(changed.steps,changed.mode).steps,5);assert.equal(validateChart({...changed,mode:'saturation'}).steps,3);
 let profile={version:1,enabled:true,samples:[]};for(const chart of [calibrationChart(),calibrationChart(5,'brightness')])for(const cell of chart.rows.flatMap(r=>r.cells))profile=saveCalibrationSample(profile,'screen',cell.input,cell.input);
 assert.equal(profile.samples.length,64);const both=copyScreenCalibrationToLighting(profile);assert.equal(both.samples.length,128);assert.deepEqual(validateCalibration(both),both);assert.throws(()=>validateCalibration({...both,samples:Array(257).fill(both.samples[0])}));
});
test('dark measured nodes participate in interpolation while target and raw samples stay intact',()=>{
 const profile={version:1,enabled:true,samples:[{target:'screen',input:'#660000',observed:'#503020'},{target:'screen',input:'#990000',observed:'#803020'}]},before=JSON.stringify(profile),estimate=createAppearanceEstimator(profile);
 assert.equal(estimate('#660000','screen'),'#503020');assert.equal(estimate('#990000','screen'),'#803020');assert.notEqual(estimate('#800000','screen'),'#800000');assert.equal(estimate('#800000','lighting'),'#800000');assert.equal(estimate('#000000','screen'),'#000000');assert.equal(JSON.stringify(profile),before);
});
