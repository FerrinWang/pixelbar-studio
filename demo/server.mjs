import http from 'node:http';
import {randomBytes} from 'node:crypto';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {demoFrame,demoAnimation} from './art.js';
import {direct,ensureIndependent} from './transport.mjs';
const port=4189,root=import.meta.dirname,dir=await mkdtemp(join(tmpdir(),'pixelbar-film-')),token=randomBytes(24).toString('hex');
let busy=false,progress=null,lastResult=null;
const json=(res,code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
async function body(req){let size=0,parts=[];for await(const b of req){size+=b.length;if(size>16384)throw new Error('请求过大');parts.push(b);}return JSON.parse(Buffer.concat(parts).toString()||'{}');}
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'");
 if(!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host)||req.headers.origin&&!['http://127.0.0.1:'+port,'http://localhost:'+port].includes(req.headers.origin)||req.headers['sec-fetch-site']==='cross-site')return json(res,403,{error:'仅允许本机同站访问'});
 const path=new URL(req.url,'http://127.0.0.1:'+port).pathname;
 try{
  if(path.startsWith('/api/')){
   if(!(req.headers.cookie||'').split(';').some(s=>s.trim()==='film_session='+token))return json(res,403,{error:'请先打开演示页'});
   if(req.method==='GET'&&path==='/api/status')return json(res,200,{busy,progress,lastResult});
   if(req.method!=='POST'||path!=='/api/send')return json(res,404,{error:'未知接口'});
   const data=await body(req);if(busy)throw new Error('正在上传，请等待');await ensureIndependent();
   if(busy)throw new Error('正在上传，请等待');
   let args,file=join(dir,'frame.bin');
   if(data.kind==='news'){if(typeof data.text!=='string'||!data.text.trim()||/[\p{Cc}]/u.test(data.text)||Buffer.byteLength(data.text)>240)throw new Error('请输入单行新闻文字，最多240字节');args=['demo-news',data.text];}
   else if(data.kind==='image'){let frame=demoFrame();if(data.pixels!==undefined){if(typeof data.pixels!=='string'||data.pixels.length!==1368||!/^[A-Za-z0-9+/]+={0,2}$/.test(data.pixels))throw new Error('图片帧无效');frame=Buffer.from(data.pixels,'base64');if(frame.length!==1024)throw new Error('图片帧无效');}args=['demo-image',file];data.frame=frame;}
   else if(data.kind==='animation'&&[30,40].includes(data.frames)){data.frame=demoAnimation(data.frames);args=['demo-animation',file,'200'];}
   else throw new Error('请选择图片、30帧、40帧或新闻');
   busy=true;progress=null;lastResult=null;
   try{if(data.frame)await writeFile(file,data.frame,{mode:0o600});const result=await direct(args,p=>progress=p);lastResult={ok:true,at:Date.now(),kind:data.kind,result};json(res,200,lastResult);}catch(e){lastResult={ok:false,error:e.message,at:Date.now()};throw e;}finally{busy=false;}
   return;
  }
  if(req.method!=='GET')return json(res,405,{error:'Method not allowed'});
  if(path==='/preset.bin'){res.writeHead(200,{'Content-Type':'application/octet-stream'});res.end(demoFrame());return;}
  const files={'/':['index.html','text/html; charset=utf-8'],'/app.js':['app.js','text/javascript; charset=utf-8'],'/style.css':['style.css','text/css; charset=utf-8']};
  if(!files[path])return json(res,404,{error:'Not found'});
  const [name,type]=files[path];if(path==='/')res.setHeader('Set-Cookie',`film_session=${token}; HttpOnly; SameSite=Strict; Path=/`);res.writeHead(200,{'Content-Type':type});res.end(await readFile(join(root,name)));
 }catch(e){json(res,400,{error:e.message});}
});
server.requestTimeout=200000;
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,'127.0.0.1',ok);});
console.log('独立拍摄演示：http://127.0.0.1:4189/');
if(process.argv.includes('--open'))spawn('open',['http://127.0.0.1:4189/'],{stdio:'ignore'});
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>{server.close(async()=>{await rm(dir,{recursive:true,force:true});process.exit(0);});});
