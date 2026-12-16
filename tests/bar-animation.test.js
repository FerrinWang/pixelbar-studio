import test from 'node:test';
import assert from 'node:assert/strict';
import {renderPlayback,renderFrame,registerPlugin,PixelContext,compactPlayback} from '../web/core/render.js';
import {manifest,render,measure} from '../web/plugins/codex-reset.js';
import {flowBar,animationPlan,barCycleMs} from '../web/core/bar-animation.js';
registerPlugin(manifest,render,measure);
test('Lossless packing reduces repeated blocks and cycles without changing the displayed timeline',()=>{
 const a=Uint8Array.of(1),b=Uint8Array.of(2),input={frames:[a,a,b,b,a,a,b,b],delay:100},out=compactPlayback(input);
 assert.equal(out.frames.length,2);assert.equal(out.delay,200);
 for(let time=0;time<1600;time+=100)assert.deepEqual(input.frames[Math.floor(time/100)%8],out.frames[Math.floor(time/out.delay)%out.frames.length]);
 assert.deepEqual(compactPlayback({frames:[a,a,a],delay:100}),{frames:[a],delay:null});
 const unequal={frames:[a,a,b],delay:100};assert.deepEqual(compactPlayback(unequal),unequal);
});
test('Manual bright stripe width supports one through eight pixels',()=>{
 for(const width of [1,2,3,8]){const ctx=new PixelContext();ctx.fillRect(0,0,width+2,1);flowBar(ctx,0,0,width+2,1,{barAnimation:'horizontal',barWidth:width},{animationTime:0});assert.equal(ctx.pixels.slice(0,width+2).reduce((a,b)=>a+b,0),width);}
});
const bar=(speed='normal')=>({id:'bar',type:'progress',x:0,y:0,width:64,height:8,props:{value:80,barAnimation:'vertical',barSpeed:speed}});
test('Speed changes duration, never stripe spacing; slope and direction are independent',()=>{
 const draw=(speed,slope='slash',direction='left',time=0)=>{const ctx=new PixelContext();ctx.fillRect(0,0,24,6);flowBar(ctx,0,0,24,6,{barAnimation:'vertical',barSpeed:speed,barSlope:slope,barDirection:direction},{animationTime:time});return ctx.pack();};
 assert.deepEqual(draw('fast'),draw('slow'));assert.deepEqual(draw('normal'),draw(undefined));
 assert.notDeepEqual(draw('normal','slash'),draw('normal','backslash'));
 assert.deepEqual(draw('normal','slash','right',250),draw('normal','slash','left',750));
 for(const speed of ['fast','normal','slow'])assert.deepEqual(draw(speed),draw(speed,'slash','left',barCycleMs({barSpeed:speed})));
});
test('All animated bar components share a frozen snapshot and deterministic common grid',()=>{
 for(const type of ['progress','codex-quota','codex-reset'])for(const speed of ['fast','normal','slow']){
  const e={...bar(speed),type,width:200,height:24,props:{...bar(speed).props,label:'',showLabel:false,showBar:true,totalWidth:200,showCountdown:false}};
  const scene={schemaVersion:1,elements:[e]},data={now:100000,quota:{primary:{usedPercent:70,resetsAt:200000,windowDurationMins:5},secondary:{usedPercent:50}}};
  const result=renderPlayback(scene,data);assert.equal(result.delay,barCycleMs(e.props)/4);assert.equal(result.frames.length,4);
  assert.deepEqual(renderFrame(scene,{...data,animationTime:barCycleMs(e.props)}),result.frames[0]);
  assert.ok(result.frames.some(f=>!Buffer.from(f).equals(Buffer.from(result.frames[0]))));
  e.props.barAnimation='off';assert.equal(renderPlayback(scene,data).frames.length,1);
 }
});
test('Mixed speeds use LCM and clock stays on/off exactly 500ms without changing digits',()=>{
 const clock={id:'clock',type:'clock',x:100,y:0,width:30,height:5,props:{blinkColon:true}};
 const scene={schemaVersion:1,elements:[bar('fast'),{...bar('slow'),id:'slow',y:12},clock]};
 assert.deepEqual(animationPlan(scene),{delay:125,count:16,duration:2000});
 const result=renderPlayback(scene,{now:59999});
 const clockOnly=visible=>renderFrame({schemaVersion:1,elements:[clock]},{now:59999,clockColonVisible:visible});
 for(let i=0;i<16;i++)for(let x=100;x<130;x++)assert.equal(result.frames[i][x],clockOnly(Math.floor(i/4)%2===0)[x]);
 assert.equal(animationPlan({elements:[bar('fast'),clock]}).count,8);
 assert.deepEqual(animationPlan({elements:[bar('slow'),clock]}),{delay:500,count:4,duration:2000});
 assert.deepEqual(animationPlan({elements:[bar('normal'),clock]}),{delay:250,count:4,duration:1000});
 assert.equal(animationPlan({elements:[clock]}).delay,500);
});
