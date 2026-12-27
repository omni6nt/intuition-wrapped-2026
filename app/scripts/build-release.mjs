
import assert from 'node:assert/strict';
import {cp,mkdir,readFile,writeFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {deriveNigeria} from '../app/release-artwork.mjs';
import {patchWallet,patchWalletMarkup,patchPersonalSharing} from './patch-wallet.mjs';
import {patchCollective} from './patch-collective.mjs';
import {approvedReference} from './approved-reference.mjs';
import {removeFaces,removedFaces} from './removed-faces.mjs';
import {finalFigures,markDraft,patchFinalFigures} from './final-edition.mjs';
import {edition} from '../app/edition.mjs';
import {patchMobile} from './patch-mobile.mjs';
import {patchCosmic} from './production-theme.mjs';
import {patchIntroScript,patchLandingMarkup,removeSkipInertReferences} from './patch-landing.mjs';

const repo=new URL('../',import.meta.url);
const delivery=new URL('../',repo);
const dist=new URL('dist/',repo);
const digest=b=>createHash('sha256').update(b).digest('hex');
const write=async(path,body)=>{const u=new URL(path,dist);await mkdir(new URL('./',u),{recursive:true});await writeFile(u,body);};
const require=createRequire(import.meta.url);
const sharp=require('sharp');
const tooling=fileURLToPath(new URL('node_modules/',repo));
const three=join(tooling,'three'), font=join(tooling,'@fontsource-variable','space-grotesk');
const publicUrl=process.env.WRAPPED_PUBLIC_URL??'https://intuition-wrapped-2026.vercel.app/';
assert.ok(!process.env.SOCIAL_ENABLED||process.env.SOCIAL_ENABLED==='false','No social provider is certified for zero expenditure');
if(publicUrl){const u=new URL(publicUrl);assert.ok(u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash,'Use a public HTTPS share URL');}
const figures=finalFigures({draft:process.env.WRAPPED_DRAFT==='1',cutoff:edition.cutoff,
 saved:await readFile(new URL('data/final-2026.json',repo),'utf8').then(JSON.parse,e=>e.code==='ENOENT'?null:Promise.reject(e))});
const b=await readFile(new URL('backup/Intuition-Wrapped-Collective-V47.html',delivery));
assert.equal(digest(b),'215ee0357aa37565040fbf63c654655450ab2d5e6b9a2887d42dcde45da404f8');
const original=b.toString('utf8');
const approved=await approvedReference(delivery,original);
const input=await readFile(new URL('assets/original/nigeria-natural-earth.geojson',delivery),'utf8');
const nigeria=deriveNigeria(JSON.parse(input)).map(([x,y,z,border,edge])=>[+x.toFixed(4),+y.toFixed(4),+z.toFixed(4),border,edge]);
function optional(file){return readFile(new URL(file,delivery)).catch(e=>e.code==='ENOENT'?null:Promise.reject(e));}
const campaign=await readFile(new URL('assets/original/8004scan-partner-art.jpg',delivery));
const beta=await readFile(new URL('assets/original/flagship-nov27-art.webp',delivery));
const audit=await optional('assets/original/consensys-logo.svg');
async function pixels(b,extract,test,maxWidth=430){
 let img=sharp(b);
 if(extract)img=img.extract(extract);
 const {data,info}=await img.resize({width:maxWidth,withoutEnlargement:true}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const normal=Math.max(info.width,info.height)/2, points=[];
 for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
   const i=(y*info.width+x)*4;
   if(test(data[i],data[i+1],data[i+2],data[i+3]))points.push([+((x-info.width/2)/normal).toFixed(4),+((y-info.height/2)/normal).toFixed(4)]);
 }
 return points;
}
const brandLeft=await pixels(campaign,{left:62,top:295,width:92,height:92},(r,g,b)=>Math.min(r,g,b)>173);
const brandRight=await pixels(campaign,{left:785,top:301,width:83,height:81},(r,g,b)=>b>90&&b>g+26&&r>65);
assert.ok(brandLeft.length>650&&brandRight.length>1400,'Insufficient authentic mark pixels');
const auditMark=audit?await pixels(audit,null,(r,g,b,a)=>a>150,250):[];
const assetData={nigeria,brandLeft,brandRight,auditMark,betaPreview:'data:image/webp;base64,'+beta.toString('base64')};
await mkdir(new URL('vendor/',dist),{recursive:true});
await cp(join(three,'build','three.module.js'),new URL('vendor/three.module.js',dist));
await cp(join(three,'examples','jsm'),new URL('vendor/three-addons/',dist),{recursive:true});
await cp(join(three,'LICENSE'),new URL('vendor/THREE-LICENSE.txt',dist));
await cp(join(font,'files','space-grotesk-latin-wght-normal.woff2'),new URL('vendor/space-grotesk-latin.woff2',dist));
await cp(join(font,'files','space-grotesk-latin-ext-wght-normal.woff2'),new URL('vendor/space-grotesk-latin-ext.woff2',dist));
const fontLicense=['LICENSE','OFL.txt'].map(n=>join(font,n));
let license;
for(const f of fontLicense){try{license=await readFile(f);break;}catch(e){if(e.code!=='ENOENT')throw e;}}
assert.ok(license,'Missing Fontsource license');
await write('vendor/SPACE-GROTESK-LICENSE.txt',license);
const rawScripts=[...original.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
assert.equal(rawScripts.length,15);
const scripts=rawScripts.map(s=>s[2]);
scripts[0]=JSON.stringify({imports:{three:'./vendor/three.module.js','three/addons/':'./vendor/three-addons/'}});
patchWallet(scripts,publicUrl);
scripts[1]=patchIntroScript(scripts[1]);
scripts[5]=removeSkipInertReferences(scripts[5]);
scripts[13]=scripts[13].replace("if(!gl){throw Error('WebGL unavailable')}","if(!gl){panel.dataset.graphics='unavailable';return;}");
for(const i of [6,7]){
 const src=scripts[i], imports=src.match(/^(?:\s*import\s+[^;]+;)+/)?.[0];
 assert.ok(imports,'Cannot identify V47 geometry imports');
 const body=src.slice(imports.length);
 scripts[i]=imports+"\nif(document.querySelector('#journey').dataset.graphics!=='unavailable'){try{\n"+body+"\n}catch(error){document.querySelector('#journey').dataset.graphics='unavailable';console.warn('Personal WebGL artwork unavailable',error.message);}}";
}
patchCosmic(scripts);
const faces=removeFaces(approved.humanity);
assert.ok(faces.names===removedFaces.size&&faces.pictures===removedFaces.size,'A removed community face was not found');
approved.humanity=faces.source;
const collective=patchCollective(scripts[14],assetData,publicUrl,approved);
scripts[14]=removeSkipInertReferences(patchFinalFigures(collective.script,figures))
 .replaceAll("$('skip').inert=true;",'')
 .replaceAll("$('skip').inert=false;",'')
 .replaceAll("document.querySelector('#skip').inert=true;",'')
 .replaceAll("document.querySelector('#skip').inert=false;",'');
const sharingMarkup=patchPersonalSharing(scripts,patchWalletMarkup(original));
let index=0;
let html=patchLandingMarkup(sharingMarkup).replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi,(_,attr)=>{
 const script=scripts[index++];
 return '<script'+attr+'>'+script+'</script>';
});
assert.equal(index,15);
assert.ok(!html.includes('id="skip"')&&!html.includes('class="skip"')&&!html.includes('Skip intro'),'Skip intro control remains in production output');
assert.ok(!html.includes('Network data not connected')&&!html.includes('<b>—</b>Contributions')&&!html.includes('<b>—</b>Entities')&&!html.includes('<b>—</b>Curators'),'Unverified landing placeholders remain in production output');
assert.ok(!html.includes('id="social-input"')&&html.includes('id="personal-palette"'),'Missing production form controls');
assert.ok(html.includes('id="sound-toggle"'),'Missing user soundtrack control');
html=patchMobile(html);
html=html.replace('<section id="collective"','<section role="dialog" aria-modal="true" id="collective"');
html=html.replace(/<link\b[^>]*\b(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/gi,'');
html=html.replace(/@import\s+url\(\s*(['"]?)https:\/\/fonts\.googleapis\.com\/[^)'"\r\n]+\1\s*\)\s*;/gi,'');
const releaseHead=[
 '<style>@font-face{font-family:"Space Grotesk";src:url("./vendor/space-grotesk-latin.woff2") format("woff2");font-weight:300 700;font-style:normal;font-display:swap}',
 '@font-face{font-family:"Space Grotesk";src:url("./vendor/space-grotesk-latin-ext.woff2") format("woff2");font-weight:300 700;font-style:normal;font-display:swap;unicode-range:U+0100-02FF,U+1E00-1EFF}',
 '.release-source-note{color:#b9b6cf;font-size:.86rem;margin:.35rem 0 1rem}',
 '#journey.unclassified[data-chapter="5"] #architect-lab,#journey.unclassified[data-chapter="6"] #architect-lab{opacity:0}',
 '@media(max-height:660px){#collective.chronicle #cy-body{min-height:0}.jbody{max-height:calc(100dvh - 112px)}}',
 '@media(max-width:700px){#journey{overflow:hidden}#journey .jtop,#journey .jbottom{flex:0 0 auto}#journey .jbody{flex:1 1 auto;min-height:0;max-height:none;overflow-y:auto;overscroll-behavior:contain;margin:clamp(24px,calc(38dvh - 64px),260px) 0 4px;padding-inline-end:4px}#journey .jbottom{margin-top:0;padding-bottom:env(safe-area-inset-bottom,0px);grid-template-columns:1fr auto 1fr}#journey .jbottom>div:first-child{grid-column:2;grid-row:1;justify-self:center}#journey .jsteps{gap:4px}#journey .jsteps i{width:12px;height:3px}#jprev{grid-column:1;grid-row:1;justify-self:start}#jnext{grid-column:3;grid-row:1;justify-self:end}#journey[data-chapter="6"] .jbottom>div:first-child{grid-column:1/-1;margin-bottom:8px}#journey[data-chapter="6"] #jprev,#journey[data-chapter="6"] #jnext{grid-row:2}}',
 '@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;transition-duration:.001ms!important}}',
 '</style><link rel="stylesheet" href="./app/production-theme.css"><script type="module" src="./app/release-runtime.mjs"></script>'
] .join('\n');
html=html.replace(/<script type="importmap">[\s\S]*?<\/script>/i,m=>m+releaseHead);
html=html.replace(/<\/main>/i,'<footer class="release-links"><span>Built by the community, for the community.</span><a href="./methodology.html">Methodology &amp; privacy</a><a href="https://x.com/omni6nt">Independent community project · @omni6nt</a></footer></main>');
const metadata=[
 '<title>Intuition Wrapped 2026</title>',
 `<link rel="canonical" href="${publicUrl}">`,
 '<link rel="icon" href="./app/favicon.svg" type="image/svg+xml">',
 '<meta property="og:title" content="Intuition Wrapped 2026">',
 '<meta property="og:description" content="A year of Intuition through its knowledge graph and the people who shaped it.">',
 `<meta property="og:url" content="${publicUrl}">`,
 `<meta property="og:image" content="${new URL('social-preview-2026.jpg',publicUrl).href}">`,
 `<meta property="og:image:secure_url" content="${new URL('social-preview-2026.jpg',publicUrl).href}">`,
 '<meta property="og:image:type" content="image/jpeg">',
 '<meta property="og:image:width" content="1200">',
 '<meta property="og:image:height" content="675">',
 '<meta property="og:image:alt" content="Intuition Wrapped 2026 — A Year of Intuition">',
 '<meta name="twitter:card" content="summary_large_image">',
 `<meta name="twitter:image" content="${new URL('social-preview-2026.jpg',publicUrl).href}">`,
 '<meta name="twitter:image:alt" content="Intuition Wrapped 2026 — A Year of Intuition">',
 '<meta name="twitter:creator" content="@omni6nt">',
].join('\n');
html=html.replace(/<title>[^<]*<\/title>/i,metadata);
const finalControlsStyle='<style id="final-entry-controls">'+[
 '#gateway .wallet-input-wrap{position:relative;display:flex;align-items:center;width:100%}#gateway .wallet-input-wrap input{box-sizing:border-box;width:100%;padding-right:52px}#gateway #wallet-clear{position:absolute;right:2px;top:50%;transform:translateY(-50%);display:grid;place-items:center;box-sizing:border-box;width:42px;height:42px;padding:0;border:1px solid transparent;border-radius:50%;background:transparent;color:#f4f1ff;font:500 28px/1 "Space Grotesk",Arial,sans-serif;cursor:pointer;transition:background .16s,border-color .16s}#gateway #wallet-clear[hidden]{display:none}#gateway #wallet-clear:hover,#gateway #wallet-clear:focus-visible{background:#302a48;border-color:#c5b5ff;outline:none}',
 '#sound-toggle{position:fixed;top:calc(5vh + env(safe-area-inset-top,0px));right:calc(5vw + 52px);z-index:25;display:grid;place-items:center;box-sizing:border-box;width:46px;height:46px;min-width:46px;min-height:46px;padding:0;border:1px solid transparent;border-radius:50%;background:transparent;color:#f4f1ff;cursor:pointer;transition:background .16s,border-color .16s}#sound-toggle svg{display:block;width:23px;height:23px}#sound-toggle .sound-waves{display:none}#sound-toggle .sound-slash{display:block}#sound-toggle[data-playing="true"] .sound-waves{display:block}#sound-toggle[data-playing="true"] .sound-slash{display:none}#sound-toggle[data-pending="true"]{opacity:.72}#sound-toggle:hover,#sound-toggle:focus-visible{background:#302a48;border-color:#c5b5ff;outline:none}@media(max-width:700px){#sound-toggle{top:calc(3vh + env(safe-area-inset-top,0px));right:calc(6vw + 52px)}}',
 '#gateway .dismiss,#gathering .dismiss,#cy-exit,#cy-close-share,#studio #studio-close,#jexit{display:grid;place-items:center;box-sizing:border-box;width:46px;height:46px;min-width:46px;min-height:46px;padding:0;border:1px solid transparent;border-radius:50%;background:transparent;color:#f4f1ff;font:500 32px/1 "Space Grotesk",Arial,sans-serif;cursor:pointer;opacity:1;transition:background .16s,border-color .16s}#gateway .dismiss,#gathering .dismiss{right:12px;top:10px;z-index:2}#cy-exit{font-size:32px}#cy-close-share,#studio #studio-close{right:12px;top:10px}#gateway .dismiss:hover,#gateway .dismiss:focus-visible,#gathering .dismiss:hover,#gathering .dismiss:focus-visible,#cy-exit:hover,#cy-exit:focus-visible,#cy-close-share:hover,#cy-close-share:focus-visible,#studio #studio-close:hover,#studio #studio-close:focus-visible,#jexit:hover,#jexit:focus-visible{background:#302a48;border-color:#c5b5ff;outline:none}',
].join('')+'</style>';
html+=finalControlsStyle;
// The rules above sit at the very end of a large page. Repeat the sound button's
// beside the button, and start its script early, so it shows and works while
// the rest is still downloading.
const soundRules=finalControlsStyle.slice(finalControlsStyle.indexOf('#sound-toggle{'),finalControlsStyle.indexOf('#gateway .dismiss,'));
const soundAt=html.indexOf('<button id="sound-toggle"'), soundEnd=html.indexOf('</button>',soundAt)+9;
assert.ok(soundAt>0&&soundRules.startsWith('#sound-toggle{'),'Missing early sound control');
html=html.slice(0,soundEnd)+'<style>'+soundRules+'@media(hover:none){#sound-toggle:hover,#sound-toggle:focus-visible{background:transparent!important;border-color:transparent!important}}</style><script type="module" async src="./app/soundtrack.mjs"></script>'+html.slice(soundEnd);
assert.ok(html.includes('<script type="module" src="./app/release-runtime.mjs">'),'Missing release module in implicit HTML head');
// The approved Integrated V5 renderer retains this illustrative timeline
// scaffold, but production replaces its gateway inputs with observed wallet
// activity. Guard against the former visible renderer key instead.
assert.ok(!html.includes('m[1]===\u0027Nine teams. One graph.\u0027'),'Visible text remains a renderer key');
for(const file of ['wallet-journey.mjs','personal-narrative.mjs','behavioral-identity.mjs','identity.mjs','social.mjs','personal-card.mjs','production-theme.css','particle-transition.mjs','collective-transition.mjs','release-artwork.mjs','release-runtime.mjs','personal-particles.mjs','soundtrack.mjs']){
 await write('app/'+file,await readFile(new URL('app/'+file,repo)));
}
if(figures.draft)html=markDraft(html);
await write('index.html',html);
await write('collective-preview.html',html);
await write('methodology.html',await readFile(new URL('production/methodology.html',repo)));
await write('methodology.css',await readFile(new URL('production/methodology.css',repo)));
await write('social-preview.png',await readFile(new URL('production/social-preview-approved-2026.png',repo)));
await write('social-preview-2026.jpg',await sharp(await readFile(new URL('production/social-preview-approved-2026.png',repo))).jpeg({quality:82,mozjpeg:true,chromaSubsampling:'4:2:0'}).toBuffer());
await write('audio/intuition_soundtrack.mp3',await readFile(new URL('assets/audio/intuition_soundtrack.mp3',delivery)));
const hashes=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(([,attrs])=>!/(?:^|\s)src\s*=/i.test(attrs))
  .map(([,attrs,body])=>"'sha256-"+createHash('sha256').update(body.replace(/\r\n?/g,'\n')).digest('base64')+"'");
const csp=["default-src 'self'","script-src 'self' "+hashes.join(' '),"style-src 'self' 'unsafe-inline'","img-src 'self' data: blob:","font-src 'self'","connect-src 'self' https://mainnet.intuition.sh","frame-ancestors 'none'","base-uri 'self'","form-action 'self'","object-src 'none'"].join('; ');
await write('_headers',['/*','  X-Content-Type-Options: nosniff','  Referrer-Policy: no-referrer','  Permissions-Policy: geolocation=(), microphone=(), camera=()',...['/','/index.html','/collective-preview.html'].flatMap(route=>[route,'  Content-Security-Policy: '+csp]),''].join('\n'));
const manifest={source:{filename:'Intuition-Wrapped-Collective-V47.html',sha256:digest(b),bytes:b.length},approvedReferences:approved.files,scripts:rawScripts.map((s,i)=>({index:i,length:Buffer.byteLength(s[2]),sha256:digest(s[2]),module:/type="module"/.test(s[1])})),chapters:['Genesis','Knowledge','Conviction','The Year in Motion','Expansion','Humanity','Legacy'],personal:['Journey','Imprint','Resonance','Conviction','Connections','Identity','Legacy'],identitySculptures:['Architect','Weaver','Believer','Oracle','Connector','Signal','Explorer','Eternal'],film:collective.baseline,filmDurationSeconds:collective.baseline.reduce((n,m)=>n+m.duration,0),assets:{nigeria:{points:nigeria.length,sha256:digest(input)},sourceCampaign:{sha256:digest(campaign),leftSamples:brandLeft.length,rightSamples:brandRight.length},auditLogo:{available:!!audit,sha256:audit?digest(audit):null,samples:auditMark.length},betaGraphic:digest(beta),emrebel:approved.avatarSHA256},originalFunctionality:['Opening replay and skip','My Wrapped demonstrating illustrative gateway in baseline','Seven collective chapters and cinematic montage','Fixed Expansion orbits','Humanity focal eye and central portrait','Fragments modal and PNG export']};
await writeFile(new URL('evidence/baseline-manifest.json',delivery),JSON.stringify(manifest,null,2)+'\n');
if(figures.draft)console.log('DRAFT build. Preview it, but do not deploy it with --prod.');
console.log('Built V47 release preview. '+collective.film.length+' scenes in '+manifest.filmDurationSeconds.toFixed(2)+' seconds.');

