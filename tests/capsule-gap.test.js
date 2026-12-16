import test from 'node:test';
import assert from 'node:assert/strict';
import {PixelContext} from '../web/core/render.js';
import {capsuleGeometry,drawBar} from '../web/core/bar-appearance.js';
function render(w,h,gap,ratio=1,extra={},now=0){const c=new PixelContext();drawBar(c,0,0,w,h,ratio,{barStyle:'capsule',barGap:String(gap),...extra},{animationTime:now});return c;}
test('full capsule uses the complete inset contour, with symmetric gaps at both rounded ends',()=>{
 for(const w of [5,8,15,40,77,256])for(const h of [5,6,7,8,9,12,15,24])for(const gap of [0,1,2]){
  const g=capsuleGeometry(w,h,gap+1),c=render(w,h,gap),at=(x,y)=>x<0||y<0||x>=w||y>=h?0:g.depth[(y+1)*g.stride+x+1];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const d=at(x,y),pixel=c.pixels[y*256+x];assert.equal(pixel,Number(d===1||d>=g.cutoff),`${w}x${h} gap ${gap}: ${x},${y}`);assert.equal(pixel,c.pixels[y*256+w-1-x]);assert.equal(pixel,c.pixels[(h-1-y)*256+x]);
   if(d>=g.cutoff&&gap>0&&g.gap===gap){for(let offset=1;offset<=gap;offset++)for(const [dx,dy] of [[offset,0],[-offset,0],[0,offset],[0,-offset]])assert.ok(at(x+dx,y+dy)>1,'concentric fill must have a continuous blank ring, without shared edges');}
  }
 }
});
test('capsule rings follow concentric circles rather than square erosion and pointed endcaps',()=>{
 for(const gap of [0,1,2]){const g=capsuleGeometry(64,12,gap+1),r=6,inset=gap+1;for(let y=0;y<12;y++)for(let x=0;x<64;x++){const cx=Math.max(5.5,Math.min(57.5,x)),distance=Math.hypot(x-cx,y-5.5),d=g.depth[(y+1)*g.stride+x+1];assert.equal(d>0,distance<=r);assert.equal(d>=g.cutoff,distance<=r-inset);}}
 const g=capsuleGeometry(64,12,2);let top=12,bottom=-1;for(let y=0;y<12;y++)if(g.depth[(y+1)*g.stride+3]>=g.cutoff){top=Math.min(top,y);bottom=y;}assert.equal(bottom-top+1,4,'inset cap must end in a rounded four-pixel face, not a two-pixel point');
});
test('touching mode fills every inside pixel at 100 percent, no stranded endcap holes',()=>{
 for(const h of [5,6,9,12,24]){const g=capsuleGeometry(60,h,1),c=render(60,h,0);for(let y=0;y<h;y++)for(let x=0;x<60;x++)assert.equal(c.pixels[y*256+x],Number(g.depth[(y+1)*g.stride+x+1]>0));}
});
test('progress is monotonic and animations cannot paint border gaps or damage outlines',()=>{
 for(const gap of [0,1,2]){const g=capsuleGeometry(80,12,gap+1);let previous=new PixelContext();for(const value of [0,.01,.25,.5,.99,1]){const c=render(80,12,gap,value);for(let i=0;i<c.pixels.length;i++)assert.ok(c.pixels[i]>=previous.pixels[i]);previous=c;}
  for(const animation of ['horizontal','vertical'])for(const time of [0,250,500]){const c=render(80,12,gap,1,{barAnimation:animation,barWidth:3},time);for(let y=0;y<12;y++)for(let x=0;x<80;x++){const d=g.depth[(y+1)*g.stride+x+1],on=c.pixels[y*256+x];if(d===1)assert.equal(on,1);else if(d<g.cutoff)assert.equal(on,0);}}
 }
});
