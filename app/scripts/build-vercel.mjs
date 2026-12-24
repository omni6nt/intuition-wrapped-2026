import assert from 'node:assert/strict';
import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const dist=new URL('../dist/',import.meta.url);
const output=new URL('../../.vercel/output/',import.meta.url);
const staticRoot=new URL('static/',output);
await mkdir(staticRoot,{recursive:true});
const files=[
 'index.html','collective-preview.html','methodology.html','methodology.css','social-preview.png','vendor/',
 ...['favicon.svg','release-runtime.mjs','wallet-journey.mjs','personal-narrative.mjs','behavioral-identity.mjs','engine.mjs','edition.mjs','bonding.mjs','identity.mjs','social.mjs','personal-card.mjs','production-theme.css','particle-transition.mjs','collective-transition.mjs','release-artwork.mjs','personal-particles.mjs'].map(name=>'app/'+name),
 'prototypes/blockchain/wallet-engine.mjs','prototypes/blockchain/connections.mjs','prototypes/metrics/metrics.mjs','prototypes/metrics/personality.mjs',
];
function publicFootball(html){
 // Keep the approved trophy in the preview and source. Publish a generic
 // football while the independent use of the official likeness is uncleared.
 const start=html.indexOf("if(m[4]==='trophy'){"), end=html.indexOf("if(m[4]==='shield'){",start);
 assert.ok(start>=0&&end>start,'The football scene renderer could not be isolated');
 const render=`if(m[7]==='football-onchain'){
 const r=Math.min(box.width,box.height)*.30,n=W<701?5000:9000,rot=reduce?0:phase*.4;
 const inks=['#5b452b','#c58b42','#ffeac4'];
 for(let band=0;band<3;band++){
  ctx.fillStyle=inks[band];ctx.globalAlpha=vis*.90;ctx.beginPath();
  for(let j=0;j<n;j++){
   const p=P[j], y=2*p[1]-1, az=p[0]*TAU+rot, radial=Math.sqrt(1-y*y);
   const x=radial*Math.cos(az),z=radial*Math.sin(az);
   if(z<0)continue;
   const panel=Math.cos(5*(az-rot)+y*2)*Math.cos(y*8), light=z*.55-x*.35+y*.12;
   const group=Math.abs(panel)<.12?0:light>.53?2:1;
   if(group!==band)continue;
   const dot=.55+p[7]*1.1;
   ctx.rect(cx+x*r,cy+y*r,dot,dot);
  }
  ctx.fill();
 }
 ctx.globalAlpha=1;return;
}
`;
 return html.slice(0,start)+render+html.slice(end);
}
let publishedHTML;
for(const name of files){
 const target=new URL(name,staticRoot);
 await mkdir(new URL(name.endsWith('/')?'./..':'./',target),{recursive:true});
 if(name==='index.html'||name==='collective-preview.html'){
  publishedHTML=publicFootball(await readFile(new URL(name,dist),'utf8'));
  await writeFile(target,publishedHTML);
 }else await cp(new URL(name,dist),target,{recursive:true});
}
const baseline=(await readFile(new URL('_headers',dist),'utf8')).match(/^  Content-Security-Policy: (.+)$/m)?.[1];
const hashes=[...publishedHTML.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
 .filter(([,attrs])=>!/(?:^|\s)src\s*=/i.test(attrs))
 .map(([,attrs,body])=>"'sha256-"+createHash('sha256').update(body.replace(/\r\n?/g,'\n')).digest('base64')+"'");
const header=baseline?.replace(/script-src [^;]+/,"script-src 'self' "+hashes.join(' '));
assert.ok(header?.includes("'sha256-"),'Production policy missing script hashes');
const common={'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()'};
const config={version:3,routes:[
 {src:'^/(?:index\\.html|collective-preview\\.html)?$',headers:{...common,'Content-Security-Policy':header},continue:true},
 {src:'^/methodology\\.html$',headers:{...common,'Content-Security-Policy':"default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'"},continue:true},
 {src:'^/.*$',headers:common,continue:true},
 {handle:'filesystem'},
 {src:'^/$',dest:'/index.html'},
]};
await writeFile(new URL('config.json',output),JSON.stringify(config,null,2)+'\n');
console.log('Staged integrated Vercel Build Output API v3 files.');

// Package the hosted social-history serverless function.
const functionRoot = new URL(
  'functions/api/social-history.func/',
  output
);

await mkdir(new URL('server/', functionRoot), {
  recursive: true
});

await mkdir(new URL('app/app/', functionRoot), {
  recursive: true
});

for (const file of [
  'hosted-social-api.mjs',
  'hosted-social-history.mjs',
  'hosted-quota.mjs',
  'social-providers.mjs'
]) {
  await cp(
    new URL(`../../server/${file}`, import.meta.url),
    new URL(`server/${file}`, functionRoot)
  );
}

for (const file of ['edition.mjs', 'social.mjs']) {
  await cp(
    new URL(`../app/${file}`, import.meta.url),
    new URL(`app/app/${file}`, functionRoot)
  );
}

await writeFile(
  new URL('index.mjs', functionRoot),
  "export { default } from './server/hosted-social-api.mjs';\n"
);

await writeFile(
  new URL('.vc-config.json', functionRoot),
  JSON.stringify({
    runtime: 'nodejs22.x',
    handler: 'index.mjs',
    launcherType: 'Nodejs',
    maxDuration: 60
  }, null, 2) + '\n'
);

console.log('Staged hosted social-history API.');