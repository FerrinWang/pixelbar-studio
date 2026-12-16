import {componentSchema} from './component-schema.js';
export function validatePluginModule(mod,existingIds=[]){
 const manifest=mod?.manifest||mod?.default?.manifest,render=mod?.render||mod?.default?.render,measure=mod?.measure||mod?.default?.measure;
 if(!manifest||!/^[a-z][a-z0-9-]{0,63}$/.test(manifest.id)||typeof render!=='function')throw new Error('插件需要唯一的小写 id、manifest 和 render 函数');
 if(existingIds.includes(manifest.id))throw new Error('插件 id 已存在：'+manifest.id);
 if(manifest.apiVersion!==undefined&&manifest.apiVersion!==1)throw new Error('不支持此插件 API 版本');
 if(measure!==undefined&&typeof measure!=='function')throw new Error('measure 必须是函数');
 if(manifest.category!==undefined&&!['text','data','shape'].includes(manifest.category))throw new Error('插件分类需要 text / data / shape');
 const names=new Set();for(const p of componentSchema(manifest)){
  if(!p.name||names.has(p.name)||!['text','textarea','number','boolean','select','segmented'].includes(p.type))throw new Error('插件属性名称重复或控件类型不支持');
  names.add(p.name);if(['select','segmented'].includes(p.type)&&(!Array.isArray(p.options)||!p.options.length))throw new Error('选项控件需要 options');
 }
 return {manifest,render,measure};
}
