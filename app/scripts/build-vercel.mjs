import assert from 'node:assert/strict';
import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';

const dist=new URL('../dist/',import.meta.url);
const output=new URL('../../.vercel/output/',import.meta.url);
const staticRoot=new URL('static/',output);
await mkdir(staticRoot,{recursive:true});
const files=[
 'index.html','collective-preview.html','methodology.html','methodology.css','social-preview.png','vendor/',
 ...['favicon.svg','release-runtime.mjs','wallet-journey.mjs','engine.mjs','edition.mjs','bonding.mjs','identity.mjs','social.mjs','personal-card.mjs','production-theme.css','particle-transition.mjs','collective-transition.mjs','release-artwork.mjs','personal-particles.mjs'].map(name=>'app/'+name),
 'prototypes/blockchain/wallet-engine.mjs','prototypes/blockchain/connections.mjs','prototypes/metrics/metrics.mjs','prototypes/metrics/personality.mjs',
];
for(const name of files){
 const target=new URL(name,staticRoot);
 await mkdir(new URL(name.endsWith('/')?'./..':'./',target),{recursive:true});
 await cp(new URL(name,dist),target,{recursive:true});
}
const header=(await readFile(new URL('_headers',dist),'utf8')).match(/^  Content-Security-Policy: (.+)$/m)?.[1];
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
