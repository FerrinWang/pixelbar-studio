import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createAutoPushHistory,normalizeHistory} from '../server/auto-push-history.js';
test('Automatic history keeps the newest ten completion times durably across restart',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'pixelbar-history-')),history=await createAutoPushHistory(dir);
 assert.deepEqual(history.items,[]);await Promise.all(Array.from({length:12},(_,i)=>history.record(1000+i)));
 assert.deepEqual(history.items,Array.from({length:10},(_,i)=>1011-i));
 assert.deepEqual(JSON.parse(await readFile(join(dir,'auto-push-history.json'))),history.items);
 assert.deepEqual((await createAutoPushHistory(dir)).items,history.items);
 const copy=history.items;copy.length=0;assert.equal(history.items.length,10);
 assert.deepEqual(normalizeHistory([null,'123',NaN,10,20,-1]),[20,10]);
});
