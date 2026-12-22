import { mkdir, cp, readFile, writeFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const root=new URL('../',import.meta.url);
const dist=new URL('../dist/',import.meta.url);
const assetManifest=(await readFile(new URL('creative/ASSET_SHA256.txt',root),'utf8')).trim().split(/\r?\n/);
for(const row of assetManifest){
  const [expected,path]=row.trim().split(/\s+/);
  const bytes=await readFile(new URL(path,root));
  if(createHash('sha256').update(bytes).digest('hex')!==expected)throw Error('Approved asset changed: '+path);
}
await mkdir(dist,{recursive:true});
for(const path of ['index.html','app','data','prototypes/blockchain/wallet-engine.mjs','prototypes/blockchain/connections.mjs',
  'prototypes/metrics/metrics.mjs','prototypes/metrics/personality.mjs','prototypes/sharing/share.mjs',
  'creative/references/01-canonical-emblem.png','creative/references/04-my-wrapped-journey.png',
  'creative/references/05-a-year-of-intuition.png','creative/references/06-twelve-archetypes.png','creative/motion-reference/fonts/BebasNeue.ttf',
  'creative/motion-reference/fonts/OFL.txt']){
  const to=new URL(path,dist);
  await mkdir(new URL('./',to),{recursive:true});
  await cp(new URL(path,root),to,{recursive:true});
}
const domain=process.env.WRAPPED_PUBLIC_URL;
if(domain){
  const url=new URL(domain);
  if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw Error('Set WRAPPED_PUBLIC_URL to a public HTTPS base URL.');
  const path=new URL('app/edition.mjs',dist);
  const input=await readFile(path,'utf8');
  await writeFile(path,input.replace("publicUrl: ''",'publicUrl: '+JSON.stringify(url.href)),'utf8');
}
await writeFile(new URL('_headers',dist),
  '/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Permissions-Policy: geolocation=(), microphone=(), camera=()\n  Content-Security-Policy: default-src \'self\'; img-src \'self\' data: blob:; style-src \'self\' \'unsafe-inline\'; script-src \'self\'; font-src \'self\'; connect-src \'self\' https://mainnet.intuition.sh https://explorer.intuition.systems; frame-ancestors \'none\'; base-uri \'self\'; form-action \'self\'\n');
console.log('Static build complete. Approved assets match SHA-256 manifest. Top-level files: '+(await readdir(dist)).join(', '));
