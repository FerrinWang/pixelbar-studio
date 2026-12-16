import test from 'node:test';
import assert from 'node:assert/strict';
import {calibrationChart,saveCalibrationSample,validateChart,calibrationTestPayload} from '../web/core/calibration-chart.js';
import {createAppearanceEstimator,validateCalibration} from '../web/core/color-calibration.js';
const empty=()=>({version:1,enabled:true,samples:[]});
test('fixed chart has unique evenly spaced saturation and gray levels',()=>{
 for(const steps of [3,4,5]){const chart=calibrationChart(steps),cells=chart.rows.flatMap(r=>r.cells);assert.equal(cells.length,8*steps);assert.equal(new Set(cells.map(c=>c.input)).size,cells.length);}
 const chart=calibrationChart();assert.deepEqual(chart.levels,[25,50,75,100]);assert.equal(chart.rows[0].cells[0].input,'#FFBFBF');assert.equal(chart.rows[0].cells[3].input,'#FF0000');assert.equal(chart.rows[7].cells[0].input,'#404040');assert.throws(()=>calibrationChart(2));
});
test('sample upsert preserves other target and legacy profile without mutation',()=>{
 const original=saveCalibrationSample(empty(),'lighting','#ff0000','#AA0000'),before=JSON.stringify(original);
 const updated=saveCalibrationSample(original,'screen','#FF0000','#DD1020');assert.equal(updated.samples.length,2);assert.equal(JSON.stringify(original),before);
 assert.equal(saveCalibrationSample(updated,'screen','#ff0000','#CC2030').samples.length,2);
 assert.deepEqual(validateCalibration({...updated,chart:validateChart()}),updated);assert.throws(()=>validateChart({extras:Array(9).fill({input:'#FFFFFF'})}));
});
test('forward appearance uses exact samples, isolated targets and local influence',()=>{
 const profile=saveCalibrationSample(empty(),'screen','#FF0000','#D03020'),before=JSON.stringify(profile),estimate=createAppearanceEstimator(profile);
 assert.equal(estimate('#FF0000','screen'),'#D03020');assert.equal(estimate('#FF0000','lighting'),'#FF0000');assert.equal(estimate('#00FF00','screen'),'#00FF00');assert.equal(estimate('#000000','screen'),'#000000');assert.match(estimate('#FF1010','screen'),/^#[0-9A-F]{6}$/);assert.equal(JSON.stringify(profile),before);
 assert.equal(createAppearanceEstimator({...profile,enabled:false})('#FF0000','screen'),'#FF0000');
 for(const cell of calibrationChart().rows.flatMap(r=>r.cells)){assert.equal(createAppearanceEstimator(saveCalibrationSample(empty(),'screen',cell.input,'#AABBCC'))(cell.input,'screen'),'#AABBCC');}
});
test('explicit test payload never changes unrelated target or brightness',()=>{
 const settings={screen:{supported:true,color:'#FFFFFF'},lighting:{supported:true,color:'#FFFFFF',effect:'solid',enabled:true,brightness:42}},before=JSON.stringify(settings);
 assert.deepEqual(calibrationTestPayload(settings,'screen','#FF0000'),{screen:{color:'#FF0000'}});
 assert.deepEqual(calibrationTestPayload(settings,'lighting','#FF0000'),{lighting:{color:'#FF0000',effect:'solid',enabled:true,brightness:42}});
 assert.equal(JSON.stringify(settings),before);assert.throws(()=>calibrationTestPayload({...settings,lighting:{...settings.lighting,effect:'tide'}},'lighting','#FF0000'));assert.throws(()=>calibrationTestPayload({},'screen','#FF0000'));
});
