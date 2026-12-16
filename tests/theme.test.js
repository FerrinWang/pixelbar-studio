import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {rememberedMode,THEME_KEY} from '../web/theme.js';
test('Theme memory is separate from scene and safely defaults to specified light mode',()=>{
 assert.equal(rememberedMode({getItem:key=>{assert.equal(key,THEME_KEY);return 'dark';}}),'dark');
 for(const value of [null,'light','broken'])assert.equal(rememberedMode({getItem:()=>value}),'light');
 assert.equal(rememberedMode({getItem(){throw new Error('blocked');}}),'light');
});
test('Dual theme tokens retain provided exact light and dark colors',async()=>{
 const source=JSON.parse(await readFile(new URL('../web/theme-standard.json',import.meta.url),'utf8'));
 assert.equal(source.version,'0.6');assert.equal(source.modes.light.tokens.bg,'#ededeb');assert.equal(source.modes.dark.tokens.bg,'#181818');assert.equal(source.modes.dark.tokens.accent,'#e14554');
 for(const m of Object.values(source.modes))for(const key of ['sidebar','card','primaryButton','secondaryButton','input','dialog'])assert.ok(m.variables['--ui-'+key+'-bg']);
 const css=await readFile(new URL('../web/theme.css',import.meta.url),'utf8');assert.ok(css.includes('dialog'));assert.ok(css.includes('textarea'));assert.ok(!css.includes('filter:invert'));
});
