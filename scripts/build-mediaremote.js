import {spawnSync} from 'node:child_process';
import {mkdir,cp,copyFile,rm} from 'node:fs/promises';
import {resolve,join} from 'node:path';
const root=resolve(import.meta.dirname,'..'),source=join(root,'vendor/mediaremote-adapter'),build=join(root,'.build-cache/mediaremote'),output=join(root,'companion/mediaremote');
for(const args of [['-S',source,'-B',build],['--build',build,'--target','MediaRemoteAdapter','-j','4']]){const result=spawnSync('cmake',args,{stdio:'inherit'});if(result.status!==0)throw new Error('MediaRemote 编译失败，需要 Xcode 命令行工具与 CMake');}
await mkdir(output,{recursive:true});await rm(join(output,'MediaRemoteAdapter.framework'),{recursive:true,force:true});await cp(join(build,'MediaRemoteAdapter.framework'),join(output,'MediaRemoteAdapter.framework'),{recursive:true,verbatimSymlinks:true});
await copyFile(join(source,'bin/mediaremote-adapter.pl'),join(output,'mediaremote-adapter.pl'));await copyFile(join(source,'LICENSE'),join(output,'LICENSE'));
console.log('Built read-only music metadata adapter.');
