
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {makeSocialHistory} from './server/social-history.mjs';

const base=fileURLToPath(new URL('./',import.meta.url));
const publicPreview=process.env.WRAPPED_STATIC_PREVIEW==='1';
const release=publicPreview?resolve(base,'.vercel','output','static'):resolve(base,'app','dist');
const baseline=resolve(base,'reference','Intuition-Wrapped-Collective-V47.html');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const port=Number(process.env.OVERNIGHT_PORT??4187);
const social=makeSocialHistory({env:publicPreview?{}:process.env,dbPath:resolve(base,'.social-history.sqlite')});
const localHosts=new Set([`127.0.0.1:${port}`,`localhost:${port}`]);
const sendJSON=(res,status,value)=>res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).end(JSON.stringify(value));
const csp=publicPreview?JSON.parse(await readFile(resolve(release,'..','config.json'),'utf8')).routes[0].headers['Content-Security-Policy']:process.env.WRAPPED_PREVIEW_CSP==='1'?(await readFile(resolve(release,'_headers'),'utf8')).match(/^  Content-Security-Policy: (.+)$/m)?.[1]:null;
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://127.0.0.1');
    const pathname=decodeURIComponent(url.pathname);
    if(pathname==='/api/social-history'){
      const host=req.headers.host;
      if(!localHosts.has(host)||req.headers.origin!==`http://${host}`)return sendJSON(res,403,{status:'invalid_origin'});
      if(req.method!=='POST'||req.headers['content-type']!=='application/json')return sendJSON(res,405,{status:'invalid_method'});
      let body='';
      req.setEncoding('utf8');
      for await(const chunk of req){body+=chunk;if(body.length>256)return sendJSON(res,413,{status:'invalid_request'});}
      let handle;
      try{({handle}=JSON.parse(body));}catch{return sendJSON(res,400,{status:'invalid_request'});}
      if(typeof handle!=='string'||!/^[a-z0-9_]{1,15}$/.test(handle))return sendJSON(res,400,{status:'invalid_request'});
      return sendJSON(res,200,await social.lookup(handle));
    }
    let target=pathname==='/baseline-v47'?baseline:resolve(release,'.'+(pathname==='/'?'/index.html':pathname));
    if(target!==baseline&&!target.startsWith(release+sep)){res.writeHead(403).end();return;}
    if((await stat(target)).isDirectory())target=resolve(target,'index.html');
    const bytes=await readFile(target);
    const primaryPage=['/','/index.html','/collective-preview.html'].includes(pathname);
    res.writeHead(200,{'Content-Type':types[extname(target)]??'application/octet-stream','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',...(csp&&primaryPage?{'Content-Security-Policy':csp}:{})});
    res.end(bytes);
  }catch{res.writeHead(404).end('Not found');}
});
server.listen(port,'127.0.0.1',()=>console.log('Intuition Wrapped local preview at http://127.0.0.1:'+port));
