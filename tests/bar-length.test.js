import test from 'node:test';
import assert from 'node:assert/strict';
import {fitElement,renderFrame,measureElement,registerPlugin} from '../web/core/render.js';
import {manifest,render,measure} from '../web/plugins/codex-reset.js';
registerPlugin(manifest,render,measure);
test('All progress components keep an editable total length, including optional frame padding',()=>{
 for(const type of ['progress','codex-quota','codex-reset'])for(const frameEnabled of [false,true])for(const totalWidth of [80,140,200]){
  const e={id:'a',type,x:0,y:0,width:100,height:16,props:{totalWidth,frameEnabled,autoFit:true,showBar:true,value:70,showCountdown:false,showWindow:false,showLabel:false,label:'',barAnimation:'vertical'}};
  fitElement(e,{now:0});assert.equal(e.width,totalWidth);assert.equal(measureElement(e,{now:0}).width,totalWidth);
  const bytes=renderFrame({schemaVersion:1,elements:[e]},{now:0});for(let y=0;y<32;y++)for(let x=totalWidth;x<256;x++)assert.equal((bytes[(y>>3)*256+x]>>(y&7))&1,0);
 }
});
test('Legacy lengths remain unchanged and fixed lengths do not silently grow for long text',()=>{
 const old={id:'q',type:'codex-quota',x:0,y:0,width:174,height:24,props:{showLabel:false}};assert.equal(measureElement(old,{now:0}).width,174);
 const short={...old,props:{...old.props,totalWidth:64,primaryDate:true,primaryCountdown:true}};const size=measureElement(short,{quota:{primary:{resetsAt:2000000000}},now:0});assert.equal(size.width,64);assert.ok(size.warning);
});
