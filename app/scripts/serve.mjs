import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=resolve(fileURLToPath(new URL('../dist/',import.meta.url)));
const review=resolve(fileURLToPath(new URL('../review/',import.meta.url)));
const references=resolve(fileURLToPath(new URL('../creative/references/',import.meta.url)));
const types={'.html':'text/html; charset=utf-8','.mjs':'application/javascript; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8','.ttf':'font/ttf','.png':'image/png','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8'};
const port=Number(process.env.WRAPPED_PORT||4173);
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://127.0.0.1');
    let directory=root, relative=url.pathname==='/'?'/index.html':url.pathname;
    if(relative==='/review/'||relative==='/review/index.html'){directory=review;relative='/index.html';}
    else if(/^\/review\/references\/[a-z0-9-]+\.png$/.test(relative)){directory=references;relative='/'+relative.split('/').at(-1);}
    const path=resolve(directory,'.'+decodeURIComponent(relative));
    if(!path.startsWith(directory+sep)){res.writeHead(403).end();return;}
    const bytes=await readFile(path);
    res.writeHead(200,{'Content-Type':types[extname(path)]??'application/octet-stream','Cache-Control':'no-store','Referrer-Policy':'no-referrer'});
    res.end(bytes);
  }catch{res.writeHead(404).end('Not found');}
});
server.listen(port,'127.0.0.1',()=>console.log('Intuition Wrapped preview at http://127.0.0.1:'+port));
