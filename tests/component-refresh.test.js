import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {imageRaster,imageSize} from '../web/core/image-raster.js';
import {PixelContext,builtins,renderFrame,measureElement} from '../web/core/render.js';
import {drawBar,barAppearanceSchema} from '../web/core/bar-appearance.js';
import {clockFaceOptions,clockSize} from '../web/core/clock-faces.js';
import {render as renderNotification} from '../web/plugins/notification.js';
import {receiveNotification,notificationNotice} from '../server/notifications.js';
import {createStudio} from '../server/server.js';
import {loadServerFonts} from '../server/fonts.js';
test('image independent output sizes retain aspect, crop, stretch and regenerate threshold',()=>{
 const props={imageWidth:8,imageHeight:4,imageSource:{width:2,height:2,luma:[255,100,100,-1]},threshold:128};assert.deepEqual(imageSize(props),{width:8,height:4});const before=JSON.stringify(props),contain=imageRaster(props),stretch=imageRaster({...props,imageFit:'stretch'}),cover=imageRaster({...props,imageFit:'cover'});assert.equal(contain.pixels[0],0);assert.equal(contain.pixels[2],1);assert.notDeepEqual(contain,stretch);assert.notDeepEqual(contain,cover);assert.ok(imageRaster({...props,threshold:0}).pixels.reduce((a,b)=>a+b,0)>contain.pixels.reduce((a,b)=>a+b,0));assert.equal(JSON.stringify(props),before);
 const e={id:'i',type:'image',x:0,y:0,width:8,height:4,props};assert.deepEqual(measureElement(e),{width:8,height:4});
});
test('all bar manifests expose consistent gap and styles while legacy inset remains unchanged',()=>{
 assert.ok(barAppearanceSchema().some(p=>p.name==='barGap'));for(const id of ['progress','codex-quota'])assert.ok(builtins.find(p=>p.id===id).schema.some(p=>p.name==='barGap'));
 const tight=new PixelContext(),gap=new PixelContext(),legacy=new PixelContext(),double=new PixelContext();drawBar(tight,0,0,40,12,1,{barGap:'0'});drawBar(gap,0,0,40,12,1,{barGap:'1'});drawBar(legacy,0,0,40,12,1,{});drawBar(double,0,0,40,12,1,{barStyle:'double'});assert.deepEqual(legacy.pack(),gap.pack());assert.notDeepEqual(gap.pack(),tight.pack());assert.notDeepEqual(gap.pack(),double.pack());assert.equal(gap.pixels[256+1],0);assert.equal(tight.pixels[256+1],1);
});
test('five clock faces are distinct, bounded, minute-only and retain old classic output',()=>{
 const now=new Date(2026,9,18,18,24,0).getTime(),frames=[];for(const option of clockFaceOptions){const props={clockFace:option.value},size=clockSize(props),scene={schemaVersion:1,elements:[{id:'c',type:'clock',x:0,y:0,...size,props}]},a=renderFrame(scene,{now});assert.ok(a.some(Boolean));assert.deepEqual(a,renderFrame(scene,{now:now+1000}));frames.push(Buffer.from(a).toString('base64'));assert.ok(size.width<=256&&size.height<=32);}assert.equal(new Set(frames).size,5);
 const c=new PixelContext();c.text('18:24',0,0);assert.deepEqual(renderFrame({schemaVersion:1,elements:[{id:'c',type:'clock',x:0,y:0,width:19,height:5,props:{}}]},{now}),c.pack());
});
test('notifications are blank without data and optionally retain last real message after expiry',async()=>{
 await loadServerFonts();const e={x:0,y:0,width:128,height:32,props:{channel:'general',idleText:'等待消息'}},blank=new PixelContext();renderNotification(blank,e,{now:100});assert.ok(blank.pack().every(v=>v===0));const received=receiveNotification(null,{text:'收到消息',ttlSeconds:5},100),next=receiveNotification(received,{text:'another',channel:'other'},10000),data={now:10000,providers:{notifications:{value:next}}},retained=new PixelContext(),expired=new PixelContext();renderNotification(retained,e,data);renderNotification(expired,{...e,props:{...e.props,retainLatest:false}},data);assert.ok(retained.pack().some(Boolean));assert.deepEqual(expired.pack(),blank.pack());assert.equal([...notificationNotice('中'.repeat(60))].length,15);assert.equal(notificationNotice('A'.repeat(60)).length,32);
});
test('real notification input uses native silent summary before returning to saved scene',async()=>{
 const calls=[],stateDir=await mkdtemp(join(tmpdir(),'pixelbar-notify-test-')),app=await createStudio({port:0,stateDir,engineCall:async args=>{calls.push(args);if(args[0]==='quota')return {primary:{usedPercent:1}};if(args[0]==='status')return {connected:true};return {ok:true};}});
 try{const base='http://127.0.0.1:'+app.port,first=await fetch(base),headers={cookie:first.headers.get('set-cookie').split(';')[0],'Content-Type':'application/json'},put=(path,value,method='POST')=>fetch(base+path,{method,headers,body:JSON.stringify(value)}),scene={schemaVersion:1,width:256,height:32,elements:[{id:'n',type:'notification',x:0,y:0,width:128,height:32,props:{channel:'general',retainLatest:true}}]};await put('/api/scene',scene,'PUT');await put('/api/auto',{enabled:true});await app.tick();calls.length=0;await put('/api/notifications',{text:'新消息',ttlSeconds:60});await app.tick();const pushed=calls.filter(a=>['push','animation'].includes(a[0]));assert.equal(pushed.length,1);assert.equal(pushed[0].at(-1),'新消息');assert.equal(app.status().providers.notifications.value.latest.general.text,'新消息');await app.tick();assert.equal(calls.filter(a=>['push','animation'].includes(a[0])).length,1);
 }finally{await app.close();}
});
