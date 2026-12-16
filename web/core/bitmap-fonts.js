export const bitmapFonts=[
 {id:'fusion12',label:'Fusion 12 · 中文 / English',height:12,scope:'cjk',style:'通用黑体',license:'OFL-1.1'},
 {id:'fusion10',label:'Fusion 10 · 紧凑中文 / English',height:10,scope:'cjk',style:'紧凑黑体',license:'OFL-1.1'},
 {id:'ark12',label:'Ark 12 · 中文 / English',height:12,scope:'cjk',style:'方舟黑体 · 缺字回退Fusion12',license:'OFL-1.1'},
 {id:'ark10',label:'Ark 10 · 紧凑黑体 / English',height:10,scope:'cjk',style:'方舟小字 · 缺字回退Fusion10',license:'OFL-1.1'},
 {id:'unifont16',label:'GNU Unifont 16 · 中文 / 8×16 English',height:16,scope:'cjk',style:'复古终端',license:'OFL-1.1'},
 {id:'pbmini11',label:'PB 趣味点阵 · 中英 · 11px行高',height:11,scope:'cjk',style:'9×9字面 · 原作BoutiqueBitmap9x9',license:'OFL-1.1'},
 {id:'pbminibold11',label:'PB 趣味粗体 · 中英 · 11px行高',height:11,scope:'cjk',style:'作者粗体字形 · 原作BoutiqueBitmap9x9 Bold',license:'OFL-1.1'},
 {id:'pbgrid14',label:'PB 方格点阵 · 中英 · 14px行高',height:14,scope:'cjk',style:'11×11字面 · 原作俐方體11號/Cubic 11',license:'OFL-1.1'},
 {id:'spleen8',label:'Spleen 5×8 · 仅英文',height:8,scope:'latin',style:'迷你终端',license:'BSD-2-Clause'},
 {id:'tamzen12',label:'Tamzen 6×12 · 英文优先',height:12,scope:'latin',style:'经典终端窄体',license:'Tamsyn/Tamzen permissive'},
 {id:'cozette13',label:'Cozette 13 · 仅英文',height:13,scope:'latin',style:'圆润编程点阵',license:'MIT'}
];
const fallbackId=id=>id==='ark12'?'fusion12':id==='ark10'?'fusion10':null;
const fonts=new Map();
export function registerBitmapFont(font){if(!font||!bitmapFonts.some(f=>f.id===font.id)||!Number.isInteger(font.height)||!font.glyphs)throw new Error('无效字体数据');fonts.set(font.id,font);}
export async function loadBitmapFonts(fetcher=fetch){await Promise.all(bitmapFonts.map(async font=>{const r=await fetcher('/fonts/'+font.id+'.json');if(!r.ok)throw new Error('字体加载失败：'+font.label);registerBitmapFont(await r.json());}));}
export function wrapBitmapText(text,id,width,maxLines=3){
 const font=fonts.get(id);if(!font)throw new Error('像素字体尚未加载');
 const advance=char=>(font.glyphs[char.codePointAt(0)]||fonts.get(fallbackId(id))?.glyphs[char.codePointAt(0)]||font.glyphs[65534]||[font.height])[0];
 const lines=[''];let x=0;
 for(const char of String(text).slice(0,256)){if(char==='\r')continue;if(char==='\n'){lines.push('');x=0;continue;}const w=advance(char);if(x&&x+w>width){lines.push('');x=0;}lines[lines.length-1]+=char;x+=w;}
 if(lines.length>maxLines){const ellipsis=font.glyphs[8230]?'…':'...';let last=[...lines[maxLines-1]],length=last.reduce((n,c)=>n+advance(c),0),extra=[...ellipsis].reduce((n,c)=>n+advance(c),0);while(last.length&&length+extra>width)length-=advance(last.pop());lines[maxLines-1]=last.join('')+ellipsis;lines.length=maxLines;}
 return lines.join('\n');
}
export function rasterizeText(text,id,width,height,scale=1,lineGap=1){
 const font=fonts.get(id);if(!font)throw new Error('像素字体尚未加载，请稍后重试');
 scale=Math.max(1,Math.min(3,Math.floor(Number(scale)||1)));lineGap=Math.max(0,Math.min(8,Math.floor(Number(lineGap)||0)));
 const pixels=new Uint8Array(width*height);let x=0,y=0,maxWidth=0,lines=1,clipped=false;const missing=[];
 for(const char of String(text).slice(0,256)){
  if(char==='\r')continue;if(char==='\n'){maxWidth=Math.max(maxWidth,x);x=0;y+=(font.height+lineGap)*scale;lines++;continue;}
  const code=char.codePointAt(0);let glyph=font.glyphs[code];
  if(!glyph)glyph=fonts.get(fallbackId(id))?.glyphs[code];
  if(!glyph){missing.push(char);glyph=font.glyphs[65534]||font.glyphs[63];}
  if(!glyph){x+=font.height*scale;continue;}
  const [advance,w,h,offsetX,offsetY,...rows]=glyph,top=font.ascent-offsetY-h;
  for(let gy=0;gy<h;gy++)for(let gx=0;gx<w;gx++)if((rows[gy]>>>(w-1-gx))&1){for(let sy=0;sy<scale;sy++)for(let sx=0;sx<scale;sx++){const px=x+(offsetX+gx)*scale+sx,py=y+(top+gy)*scale+sy;if(px>=0&&py>=0&&px<width&&py<height)pixels[py*width+px]=1;else clipped=true;}}
  x+=advance*scale;
 }
 maxWidth=Math.max(maxWidth,x);const requiredHeight=lines*font.height*scale+(lines-1)*lineGap*scale;
 return {pixels:Array.from(pixels),width:maxWidth,height:requiredHeight,clipped:clipped||maxWidth>width||requiredHeight>height,missing:[...new Set(missing)],fontHeight:font.height,version:font.version};
}
