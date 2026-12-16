export function captureImage(image){
 const ratio=Math.min(1,256/image.width,256/image.height),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,canvas.width,canvas.height);const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
 return {width:canvas.width,height:canvas.height,luma:Array.from({length:canvas.width*canvas.height},(_,i)=>rgba[i*4+3]<128?-1:Math.round(.2126*rgba[i*4]+.7152*rgba[i*4+1]+.0722*rgba[i*4+2]))};
}
