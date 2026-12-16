export const clockFaceOptions=[{value:'classic',label:'经典紧凑'},{value:'segments',label:'七段数码'},{value:'matrix',label:'点阵大字'},{value:'calendar',label:'日期信息牌'},{value:'analog',label:'模拟表盘＋数字'}];
export function clockSize(p={}){const scale=Math.max(1,Math.min(4,Math.floor(Number(p.scale)||1))),[w,h]=({segments:[49,13],matrix:[43,9],calendar:[65,17],analog:[49,25]})[p.clockFace]||[19,5];return {width:w*scale,height:h*scale};}
const digits=['111101101101111','010110010010010','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'];
export function drawClock(ctx,e,data={}){
 const p=e.props,s=Math.max(1,Math.min(4,Math.floor(Number(p.scale)||1))),d=new Date(data.now??Date.now()),hour=p.hour12?(d.getHours()%12||12):d.getHours(),hh=String(hour).padStart(2,'0'),mm=String(d.getMinutes()).padStart(2,'0'),blink=p.blinkColon??p.seconds??false,colon=!blink||(data.clockColonVisible??Math.floor((data.now??Date.now())/500)%2===0),time=hh+(colon?':':' ')+mm,x=e.x,y=e.y;
 const box=(a,b,w,h,on=1)=>ctx.fillRect(x+a*s,y+b*s,w*s,h*s,on),text=(t,a,b)=>ctx.text(t,x+a*s,y+b*s,s);
 if(p.clockFace==='segments'){
  const parts=[[1,0,5,1],[6,1,1,5],[6,7,1,5],[1,12,5,1],[0,7,1,5],[0,1,1,5],[1,6,5,1]],sets=['012345','12','01643','01263','5612','05623','056234','012','0123456','012356'];
  [...hh+mm].forEach((v,i)=>{const ox=i*11+(i>1?5:0);for(const n of sets[Number(v)]){const [a,b,w,h]=parts[Number(n)];box(ox+a,b,w,h);}});if(colon){box(23,3,1,2);box(23,8,1,2);}return;
 }
 if(p.clockFace==='matrix'){[...hh+mm].forEach((v,i)=>{const ox=i*10+(i>1?5:0),bits=digits[Number(v)];for(let yy=0;yy<5;yy++)for(let xx=0;xx<3;xx++)if(bits[yy*3+xx]==='1')box(ox+xx*3,yy*2,2,1);});if(colon){box(21,2,2,1);box(21,6,2,1);}return;}
 if(p.clockFace==='calendar'){ctx.strokeRect(x,y,65*s,17*s);text(time,3,3);text(p.hour12?(d.getHours()<12?'AM':'PM'):'24H',28,3);text(`${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${['SUN','MON','TUE','WED','THU','FRI','SAT'][d.getDay()]}`,3,10);return;}
 if(p.clockFace==='analog'){const cx=12,cy=12,r=11;for(let i=0;i<60;i++){const a=i*Math.PI/30;box(Math.round(cx+Math.sin(a)*r),Math.round(cy-Math.cos(a)*r),1,1);}for(let i=0;i<12;i++){const a=i*Math.PI/6;box(Math.round(cx+Math.sin(a)*9),Math.round(cy-Math.cos(a)*9),1,1);}for(const [a,len] of [[(d.getHours()%12+d.getMinutes()/60)*Math.PI/6,6],[d.getMinutes()*Math.PI/30,9]])ctx.line(x+cx*s,y+cy*s,x+(cx+Math.sin(a)*len)*s,y+(cy-Math.cos(a)*len)*s);text(time,29,10);return;}
 text(time,0,0);
}
