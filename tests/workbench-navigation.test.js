import test from 'node:test';
import assert from 'node:assert/strict';
import {setupWorkbench} from '../web/workbench.js';

// DOM fixture models node ownership, including removal from the old parent.
// It tests initialization and tab handlers, not browser layout/painting.
class Element {
 constructor(tag='div',className='',id=''){Object.assign(this,{tag,className,id,children:[],parentNode:null,dataset:{},attrs:{},hidden:false,textContent:''});this.classList={add:value=>this.className+=' '+value};}
 detach(node){if(node.parentNode)node.parentNode.children.splice(node.parentNode.children.indexOf(node),1);node.parentNode=this;return node;}
 append(...nodes){for(const node of nodes)if(node instanceof Element)this.children.push(this.detach(node));else this.textContent+=String(node);}
 prepend(node){this.children.unshift(this.detach(node));}
 before(node){const parent=this.parentNode;parent.detach(node);parent.children.splice(parent.children.indexOf(this),0,node);}
 after(node){const parent=this.parentNode;parent.detach(node);parent.children.splice(parent.children.indexOf(this)+1,0,node);}
 setAttribute(key,value){this.attrs[key]=String(value);}
 matches(selector){return selector[0]==='.'?this.className.split(/\s+/).includes(selector.slice(1)):selector[0]==='#'?this.id===selector.slice(1):this.tag===selector;}
 querySelectorAll(selector){const parts=selector.split(' ');let found=[];for(const child of this.children){if(child.matches(parts[0]))found.push(...(parts.length>1?child.querySelectorAll(parts.slice(1).join(' ')):[child]));found.push(...child.querySelectorAll(selector));}return found;}
 querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
 set innerHTML(value){this.children=[];for(const m of value.matchAll(/<button data-tab="([^"]+)" aria-pressed="([^"]+)">([^<]+)<\/button>/g)){const button=new Element('button');button.dataset.tab=m[1];button.attrs['aria-pressed']=m[2];button.textContent=m[3];this.append(button);}}
}
function fixture(){const body=new Element('body'),head=new Element('head'),main=new Element('main'),workspace=new Element('section','workspace'),palette=new Element('aside','palette'),inspector=new Element('aside','inspector'),brand=new Element('div','brand'),panel=new Element('section','settings-panel'),lyrics=new Element('section','lyrics-panel','netease-lyrics');body.append(brand,main);brand.append(new Element('small'));main.append(palette,workspace,inspector);palette.append(new Element('div','','plugins'));inspector.append(new Element('h2'));for(const name of ['workspace-top','canvas-toolbar','layers-panel','animation-panel','quota-cards','device-panel'])workspace.append(new Element('div',name));workspace.append(new Element('div','','viewport'),panel);panel.append(lyrics);return {head,main,body,lyrics,workspace,querySelector:s=>body.querySelector(s),querySelectorAll:s=>body.querySelectorAll(s),createElement:tag=>new Element(tag)};}
test('Lyrics panel moves out of detached device settings, and fourth tab displays that same panel',()=>{
 const previous=globalThis.document,dom=fixture();globalThis.document=dom;
 try{
  setupWorkbench({selected:()=>null,change:()=>{},message:()=>{}});
  const area=dom.querySelector('.lyrics-area'),device=dom.querySelector('.device-area'),navigation=dom.querySelector('.workbench-tabs');
  assert.equal(dom.lyrics.parentNode,area,'Move the original node, not a missing lookup or duplicate');
  assert.equal(device.querySelector('#netease-lyrics'),null);assert.equal(area.textContent.includes('null'),false);
  const tabs=navigation.querySelectorAll('button');assert.equal(tabs.length,4);const lyricsTab=tabs.find(b=>b.dataset.tab==='lyrics');lyricsTab.onclick();assert.equal(dom.main.dataset.workspace,'lyrics');assert.equal(area.hidden,false);assert.equal(device.hidden,true);assert.equal(lyricsTab.attrs['aria-pressed'],'true');
  tabs.find(b=>b.dataset.tab==='device').onclick();assert.equal(area.hidden,true);assert.equal(device.hidden,false);assert.equal(dom.lyrics.parentNode,area);
 }finally{globalThis.document=previous;}
});
