// Extract only reviewed color tokens, never execute the supplied stylesheet.
import {readFile,writeFile} from 'node:fs/promises';
const source=JSON.parse(await readFile(process.argv[2],'utf8'));
const data={version:source.version,preferredMode:source.configuration.preferredMode,modes:{}};
for(const mode of ['light','dark']){
 const m=source.modes[mode];if(!m)throw new Error('Missing mode');
 const variables={};for(const [key,value] of Object.entries(m.tokens))if(['bg','paper','ink','muted','line','accent','soft'].includes(key)){if(!/^#[a-f0-9]{6}$/i.test(value))throw new Error('Invalid token');variables['--ui-'+key]=value;}
 const components={};for(const key of ['header','sidebar','card','primaryButton','secondaryButton','input','activeTab','dialog','notice','tag']){
 const c=m.components[key];components[key]={};for(const [p,suffix] of [['background-color','bg'],['color','ink'],['border-top-color','line']]){const value=c[p];if(!/^rgba?\([\d.,\s]+\)$/.test(value))throw new Error('Invalid color');variables['--ui-'+key+'-'+suffix]=value;components[key][p]=value;}
 }
 data.modes[mode]={tokens:m.tokens,components};
 data.modes[mode].variables=variables;
}
const out=new URL('../web/',import.meta.url);
await writeFile(new URL('theme-standard.json',out),JSON.stringify(data,null,2)+'\n');
await writeFile(new URL('theme-tokens.css',out),Object.entries(data.modes).map(([mode,m])=>`body#pixelbar-studio-theme[data-mode="${mode}"]{${Object.entries(m.variables).map(([k,v])=>k+':'+v).join(';')};color-scheme:${mode}}`).join('\n')+'\n');
