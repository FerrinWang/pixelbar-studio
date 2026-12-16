// Original wireframe geometry; shared by browser preview and headless playback.
export const manifest={apiVersion:1,id:'geometry',name:'旋转几何体',category:'shape',description:'斜俯视立方体 / 三棱锥 · 可调尺寸与旋转',width:30,height:30,schema:[
 {name:'shape',label:'几何形状',type:'segmented',default:'cube',options:[{value:'cube',label:'立方体'},{value:'tetrahedron',label:'三棱锥'}]},
 {name:'rotationAxis',label:'旋转轴',type:'segmented',default:'upright',options:[{value:'upright',label:'固定竖轴'},{value:'tilted',label:'固定斜轴'},{value:'wobble',label:'摇摆旋转（原版）'}]},
 {name:'size',label:'几何体尺寸（像素）',type:'number',default:28,min:6,max:32},
 {name:'rotate',label:'启用旋转动画',type:'boolean',default:true},
 {name:'rotationSpeed',label:'旋转速度与姿态',type:'segmented',default:'normal',visibleWhen:{name:'rotate',not:false},options:[{value:'normal',label:'标准 · 20帧 / 2秒'},{value:'fast',label:'快 · 10帧 / 1秒'}]},
 {name:'rotationDirection',label:'旋转方向',type:'segmented',default:'right',visibleWhen:{name:'rotate',not:false},options:[{value:'right',label:'向右'},{value:'left',label:'向左'}]},
 {name:'backEdges',label:'显示背面虚线',type:'boolean',default:false}
]};
export function measure(e){const size=Math.max(6,Math.min(32,Math.round(Number(e.props.size)||28)));return {width:size,height:size};}
export function render(ctx,e,data={}){
 const p=e.props,cycle=p.rotationSpeed==='fast'?1000:2000,time=data.animationTime??data.now??0;
 const count=p.rotationSpeed==='fast'?10:20,phase=p.rotate===false?0:Math.floor(((time%cycle+cycle)%cycle)*count/cycle);
 const angle=.55+phase*Math.PI*2/count*(p.rotationDirection==='left'?-1:1);
 const tetra=p.shape==='tetrahedron';
 const vertices=tetra?[[0,1.25,0],[-1,-.65,-.7],[1,-.65,-.7],[0,-.65,1.1]]:[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]];
 const faces=tetra?[[0,2,1],[0,3,2],[0,1,3],[1,2,3]]:[[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]];
 const points=vertices.map(v=>{const [x,y,z]=rotateVertex(v,angle,p.rotationAxis??'wobble');return [x,-y*.866+z*.5,y*.5+z*.866];});
 const extent=2.15,side=Math.min(measure(e).width,e.width,e.height),scale=Math.max(1,(side-3)/(extent*2)),cx=e.x+(e.width-1)/2,cy=e.y+(e.height-1)/2;
 const projected=points.map(([x,y])=>[Math.round(cx+x*scale),Math.round(cy+y*scale)]),edges=new Map();
 for(const face of faces){const a=points[face[0]],b=points[face[1]],d=points[face[2]],visible=(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])<0;
  for(let i=0;i<face.length;i++){const v=face[i],w=face[(i+1)%face.length],key=[v,w].sort((a,b)=>a-b).join(':');const edge=edges.get(key)||{v,w,visible:false};edge.visible||=visible;edges.set(key,edge);}
 }
 for(const {v,w,visible} of edges.values()){const [x,y]=projected[v],[xx,yy]=projected[w];if(visible)ctx.line(x,y,xx,yy);else if(p.backEdges){const steps=Math.max(Math.abs(xx-x),Math.abs(yy-y));for(let i=0;i<=steps;i+=2)ctx.pixel(Math.round(x+(xx-x)*i/(steps||1)),Math.round(y+(yy-y)*i/(steps||1)));}}
}
// Fixed-axis modes rotate first, then apply an unchanging world-axis tilt.
// Legacy mode tilts the object first: its own axis precesses as it spins.
export function rotateVertex([x,y,z],angle,mode='upright'){
 const tilt=([a,b,c])=>[a*Math.cos(Math.PI/12)-b*Math.sin(Math.PI/12),a*Math.sin(Math.PI/12)+b*Math.cos(Math.PI/12),c];
 const spin=([a,b,c])=>[a*Math.cos(angle)+c*Math.sin(angle),b,-a*Math.sin(angle)+c*Math.cos(angle)];
 return mode==='wobble'?spin(tilt([x,y,z])):mode==='tilted'?tilt(spin([x,y,z])):spin([x,y,z]);
}
export default {manifest,render,measure};
