import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const [hexFile,archive]=process.argv.slice(2);if(!hexFile||!archive)throw new Error('Provide official unifont-17.0.05.hex.gz and source archive');
const raw=await readFile(hexFile),glyphs={};
if(createHash('sha256').update(raw).digest('hex')!=='2ae5311c8e123e9e85f5331cd012aa99757071df23243f1487fdbf8f3acd86be'||createHash('sha256').update(await readFile(archive)).digest('hex')!=='f287cffb26e22723aa36e6684869b0f3ff3bfb822c4b01008bd847911ec1b631')throw new Error('Official Unifont 17.0.05 checksum mismatch');
for(const line of gunzipSync(raw).toString('utf8').trim().split('\n')){const [code,bits]=line.split(':');if(!bits||!/^([0-9A-F]{32}|[0-9A-F]{64})$/i.test(bits))continue;const w=bits.length/4,rows=bits.match(new RegExp('.{'+w/4+'}','g')).map(row=>parseInt(row,16));glyphs[parseInt(code,16)]=[w,w,16,0,0,...rows];}
const directory=new URL('../web/fonts/',import.meta.url);await writeFile(new URL('unifont16.json',directory),JSON.stringify({id:'unifont16',height:16,ascent:16,version:'17.0.05',glyphs}));
const names=spawnSync('tar',['-tzf',archive],{encoding:'utf8'}).stdout.split('\n').filter(n=>/\/(OFL|COPYING|AUTHORS|LICENSE)/.test(n)&&!n.endsWith('/'));
await mkdir(new URL('licenses/unifont16/',directory),{recursive:true});for(const name of names){const result=spawnSync('tar',['-xOzf',archive,name],{maxBuffer:2e6});if(result.status!==0)throw new Error('License extraction failed');await writeFile(new URL('licenses/unifont16/'+name.split('/').at(-1),directory),result.stdout);}
console.log({glyphs:Object.keys(glyphs).length,hexSHA256:createHash('sha256').update(raw).digest('hex'),licenses:names});
