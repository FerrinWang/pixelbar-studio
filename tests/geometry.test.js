import test from 'node:test';
import assert from 'node:assert/strict';
import {manifest,render,measure,rotateVertex} from '../web/plugins/geometry.js';
import {registerPlugin,renderPlayback,contentUpdateTags,PixelContext} from '../web/core/render.js';
registerPlugin(manifest,render,measure);
test('Geometry has distinct bounded rotating poses and retains static content tags',()=>{
 for(const shape of ['cube','tetrahedron']){
 const e={id:'g',type:'geometry',x:100,y:0,width:32,height:32,props:{shape,size:30,rotate:true}},scene={schemaVersion:1,elements:[e]};
 const playback=renderPlayback(scene,{now:0});assert.equal(playback.delay,100);assert.equal(playback.frames.length,20);assert.ok(new Set(playback.frames.map(f=>Buffer.from(f).toString('hex'))).size>=6);
 assert.deepEqual(contentUpdateTags(scene,{now:0}),contentUpdateTags(scene,{now:1250}));
 for(const f of playback.frames){assert.ok(f.some(Boolean));for(let y=0;y<32;y++)for(let x=0;x<256;x++)if(x<100||x>=132)assert.equal((f[(y>>3)*256+x]>>(y&7))&1,0);}
 e.props.rotate=false;assert.equal(renderPlayback(scene,{now:0}).frames.length,1);
 }
});
test('Upright and tilted axes stay fixed throughout the full turn; legacy wobble remains selectable',()=>{
 for(const mode of ['upright','tilted']){const axis=rotateVertex([0,1,0],0,mode);for(let i=0;i<20;i++)assert.ok(rotateVertex([0,1,0],i*Math.PI/10,mode).every((v,j)=>Math.abs(v-axis[j])<1e-12));}
 assert.notDeepEqual(rotateVertex([0,1,0],0,'wobble'),rotateVertex([0,1,0],Math.PI,'wobble'));
});
test('Geometry fits content and shares a bounded timeline with clock and stripes',()=>{
 assert.deepEqual(measure({props:{size:12}}),{width:12,height:12});
 const scene={schemaVersion:1,elements:[{id:'g',type:'geometry',x:0,y:0,width:30,height:30,props:{rotate:true,rotationSpeed:'fast'}},{id:'c',type:'clock',x:40,y:0,width:50,height:10,props:{blinkColon:true}},{id:'b',type:'progress',x:100,y:0,width:50,height:8,props:{barAnimation:'horizontal',barSpeed:'slow'}}]};
 const p=renderPlayback(scene,{now:0});assert.ok(p.frames.length<=20);assert.ok(p.delay>=100);assert.ok(p.frames.length*p.delay<=2000);
});
