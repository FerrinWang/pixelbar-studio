import test from 'node:test';
import assert from 'node:assert/strict';
import {renderFrame,renderPlayback,contentUpdateTags,builtins} from '../web/core/render.js';
import {animationPlan} from '../web/core/bar-animation.js';
test('Text blink renders exact independent on/off frame counts and does not erase other layers',()=>{
 for(const type of ['text','unicode-text']){
 const e={id:'t',type,x:0,y:0,width:8,height:5,props:{text:'A',pixels:Array(40).fill(1),sourceWidth:8,sourceHeight:5,textBlink:true,blinkOnFrames:3,blinkOffFrames:2}},scene={schemaVersion:1,elements:[e]};
 for(let i=0;i<10;i++)assert.equal(renderFrame(scene,{animationTime:i*100}).some(Boolean),i%5<3);
 assert.equal(renderPlayback(scene,{now:0}).frames.length,5);
 assert.deepEqual(contentUpdateTags(scene,{now:0}),contentUpdateTags(scene,{now:900}));
 e.props.textBlink=false;assert.equal(renderPlayback(scene,{now:0}).delay,null);
 assert.ok(builtins.find(x=>x.id===type).schema.some(x=>x.name==='blinkOffFrames'));
 }
});
test('Blink composes with clock and preserves timing; incompatible cycles fail clearly',()=>{
 const t={id:'t',type:'text',x:0,y:0,width:8,height:5,props:{text:'A',textBlink:true,blinkOnFrames:5,blinkOffFrames:5}},c={id:'c',type:'clock',x:50,y:0,width:50,height:10,props:{blinkColon:true}};
 assert.deepEqual(animationPlan({elements:[t,c]}),{delay:100,count:10,duration:1000});
 t.props.blinkOffFrames=2;assert.throws(()=>animationPlan({elements:[t,c]}),/超过20帧/);
});
