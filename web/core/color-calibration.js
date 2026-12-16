export const hexRGB=hex=>{
 if(typeof hex!=='string'||!/^#[0-9a-f]{6}$/i.test(hex))throw new Error('颜色需要 #RRGGBB 格式');
 return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
};
export const rgbHex=rgb=>'#'+rgb.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('').toUpperCase();
const linear=v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4;
const encoded=v=>v<=0.0031308?12.92*v:1.055*v**(1/2.4)-0.055;
export function validateCalibration(value){
 if(value?.version!==1||typeof value.enabled!=='boolean'||!Array.isArray(value.samples)||value.samples.length>256)throw new Error('校准文件格式错误（v1，最多256个样本）');
 return {version:1,enabled:value.enabled,samples:value.samples.map(s=>{
  if(!['screen','lighting'].includes(s.target))throw new Error('请选择屏幕或机身灯光');
  hexRGB(s.input);hexRGB(s.observed);
  return {target:s.target,input:s.input.toUpperCase(),observed:s.observed.toUpperCase()};
 })};
}
// Forward appearance estimate only: never an inverse/device-RGB correction.
// Local perceptual neighbours interpolate residuals in linear RGB.
// Unmeasured, distant colours fade toward identity rather than inherit a global tint.
export function estimateColor(input,target,profile){
 return createAppearanceEstimator(profile)(input,target);
}
export function createAppearanceEstimator(profile){
 const byTarget=new Map();for(const s of profile?.enabled?profile.samples:[]){const b=hexRGB(s.input).map(v=>linear(v/255)),c=hexRGB(s.observed).map(v=>linear(v/255)),sample={...s,lab:labColor(s.input),delta:c.map((v,i)=>v-b[i])};if(!byTarget.has(s.target))byTarget.set(s.target,[]);byTarget.get(s.target).push(sample);}
 return (input,target)=>{
  const original=hexRGB(input),samples=byTarget.get(target)||[];if(!samples.length)return rgbHex(original);
  const exact=samples.find(s=>s.input.toUpperCase()===input.toUpperCase());if(exact)return exact.observed.toUpperCase();
  if(original.every(v=>v===0))return '#000000';
  const lab=labColor(input),nearest=samples.map(s=>({s,d:Math.sqrt(s.lab.reduce((sum,v,i)=>sum+(v-lab[i])**2,0))})).sort((a,b)=>a.d-b.d).slice(0,6);
  const d=nearest[0].d,fade=Math.max(0,Math.min(1,(65-d)/55)),confidence=fade*fade*(3-2*fade)*Math.min(1,Math.max(...original)/32);
  let total=0,delta=[0,0,0];for(const {s,d} of nearest){const weight=1/(d**4+.01);total+=weight;delta=delta.map((v,i)=>v+s.delta[i]*weight);}
  return rgbHex(original.map((v,i)=>encoded(Math.max(0,Math.min(1,linear(v/255)+delta[i]/total*confidence)))*255));
 };
}
export function labColor(hex){
 const [r,g,b]=hexRGB(hex).map(v=>linear(v/255));const f=v=>v>216/24389?Math.cbrt(v):(24389/27*v+16)/116;
 const x=f((.4124564*r+.3575761*g+.1804375*b)/.95047),y=f(.2126729*r+.7151522*g+.072175*b),z=f((.0193339*r+.119192*g+.9503041*b)/1.08883);
 return [116*y-16,500*(x-y),200*(y-z)];
}
export function deltaE76(a,b){const x=labColor(a),y=labColor(b);return Math.sqrt(x.reduce((sum,v,i)=>sum+(v-y[i])**2,0));}
