import test from 'node:test';
import assert from 'node:assert/strict';
import {manifest,render,measure} from '../web/plugins/decorative-bar.js';
import {registerPlugin,renderPlayback,contentUpdateTags,renderFrame} from '../web/core/render.js';
registerPlugin(manifest,render,measure);
test('Decorative progress is manual, editable and loops without content updates',()=>{
 const e={id:'d',type:'decorative-bar',x:0,y:0,width:80,height:8,props:{value:100,totalWidth:80,barAnimation:'vertical',barWidth:3}},scene={schemaVersion:1,elements:[e]};
 assert.equal(manifest.category,'shape');assert.deepEqual(measure(e),{width:80,height:8});
 assert.ok(renderPlayback(scene,{now:0}).frames.length>1);
 assert.deepEqual(contentUpdateTags(scene,{now:0}),contentUpdateTags(scene,{now:700}));
 const full=renderFrame(scene,{animationTime:0});e.props.value=0;assert.notDeepEqual(renderFrame(scene,{animationTime:0}),full);
 e.props.barAnimation='off';assert.equal(renderPlayback(scene).delay,null);
});
