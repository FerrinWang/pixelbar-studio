// Shared browser/backend wrapping: preview and transmitted lines stay identical.
export function promptPages(text){
  if(typeof text!=='string'||new TextEncoder().encode(text).length>512000)throw new Error('提词文本最多 500 KB');
  const pages=[],segmenter=new Intl.Segmenter('zh',{granularity:'grapheme'});
  for(const paragraph of text.replace(/^\uFEFF/,'').split(/\r?\n/)){
    let line='',units=0;
    for(const {segment} of segmenter.segment(paragraph.replace(/[\u0000-\u001f\u007f]/g,' ').trim())){
      const cost=/^[\x20-\x7e]+$/.test(segment)?15:32;
      if(units+cost>480&&line){pages.push(line.trim());line='';units=0;}
      line+=segment;units+=cost;
    }
    if(line.trim())pages.push(line.trim());
  }
  const result=pages.filter(Boolean);
  if(!result.length||result.length>2000)throw new Error('请提供非空文本，分行后最多 2000 行');
  return result;
}
