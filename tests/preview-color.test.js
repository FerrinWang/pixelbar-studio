import test from 'node:test';
import assert from 'node:assert/strict';
import {previewColorResolver} from '../web/preview-color.js';
test('animation color resolver reads settings once and invalidates cached appearance on calibration change',()=>{
 const original=globalThis.localStorage;let reads=0,mode='estimated',observed='#0000FF';
 globalThis.localStorage={getItem:key=>{reads++;return key==='pixelbar-preview-color-mode'?mode:JSON.stringify({version:1,enabled:true,samples:[{target:'lighting',input:'#FF0000',observed}]});}};
 try{
  const color=previewColorResolver();for(let i=0;i<300;i++)assert.equal(color('#FF0000','lighting'),'#0000FF');assert.equal(reads,2);
  observed='#00FF00';assert.equal(previewColorResolver()('#FF0000','lighting'),'#00FF00');
  mode='raw';assert.equal(previewColorResolver()('#FF0000','lighting'),'#FF0000');
 }finally{if(original===undefined)delete globalThis.localStorage;else globalThis.localStorage=original;}
});
