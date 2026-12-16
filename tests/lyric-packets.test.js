import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const engine=fileURLToPath(new URL('../companion/pixelbar-engine',import.meta.url));
test('Actual Swift lyric packets each decode as UTF-8 and concatenate without losing Chinese', {skip:process.platform!=='darwin'||!existsSync(engine)?'Build the native engine on macOS first':false},()=>{
 for(const packetSize of [50,55])for(const text of ['中文常用字符测试'.repeat(15),'12345678901234567'+'汉字分包边界测试'.repeat(8),'中文 mixed 👨‍👩‍👦 é 测试'.repeat(12)]){
  const result=JSON.parse(execFileSync(engine,['lyric-plan',text,String(packetSize),'240'],{encoding:'utf8'}));const packets=result.packets.map(p=>Buffer.from(p));
  for(const packet of packets){assert.ok(packet.length<=packetSize);new TextDecoder('utf-8',{fatal:true}).decode(packet);}
  assert.equal(Buffer.concat(packets).toString('utf8'),result.text);assert.ok(Buffer.byteLength(result.text)<=240);
 }
});
