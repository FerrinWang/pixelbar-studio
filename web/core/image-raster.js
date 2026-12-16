const bounded=(n,min,max,fallback)=>Math.max(min,Math.min(max,Math.round(n==null||!Number.isFinite(Number(n))?fallback:Number(n))));
export function imageSize(p={},fallback={width:32,height:32}){return {width:bounded(p.imageWidth??p.sourceWidth,1,256,fallback.width),height:bounded(p.imageHeight??p.sourceHeight,1,32,fallback.height)};}
export function imageRaster(p={},fallback){
 const {width,height}=imageSize(p,fallback),source=p.imageSource,sw=source?.width||p.sourceWidth||width,sh=source?.height||p.sourceHeight||height,raw=source?.luma,old=p.pixels||[],pixels=Array(width*height).fill(0),mode=p.imageFit||'contain';
 const factor=mode==='cover'?Math.max(width/sw,height/sh):Math.min(width/sw,height/sh),dw=mode==='stretch'?width:sw*factor,dh=mode==='stretch'?height:sh*factor,ox=(width-dw)/2,oy=(height-dh)/2;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const sx=Math.floor((x+.5-ox)*sw/dw),sy=Math.floor((y+.5-oy)*sh/dh);if(sx<0||sx>=sw||sy<0||sy>=sh)continue;const index=sy*sw+sx,luma=raw?.[index];if(luma===-1)continue;const on=raw?luma>=bounded(p.threshold,0,255,128):!!old[index];pixels[y*width+x]=Number(p.imageInvert?!on:on);}
 return {width,height,pixels};
}
