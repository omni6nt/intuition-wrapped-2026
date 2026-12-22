import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const base=process.env.PRODUCTION_QA_URL??'http://127.0.0.1:4196';
const live=process.argv.includes('--live');
const gl=process.argv.includes('--webgl');
const {chromium}=createRequire(import.meta.url)(process.env.PRODUCTION_PLAYWRIGHT??join(tmpdir(),'intuition-overnight-deps/node_modules/playwright-core'));
const args=gl?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-webgl'];
const browser=await chromium.launch({executablePath:process.env.PRODUCTION_CHROME??'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args});
const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',acceptDownloads:true});
const result={base,live,softwareWebGL:gl,browser:browser.version(),checks:[],errors:[],providers:[]};
const out=new URL('screenshots/',import.meta.url);
await mkdir(out,{recursive:true});
const shot=name=>page.screenshot({path:fileURLToPath(new URL(name+'.png',out)),timeout:30000});
page.on('pageerror',e=>result.errors.push(e.message));
page.on('request',r=>{if(/apify|twexapi|insightsocial/i.test(new URL(r.url()).hostname))result.providers.push(new URL(r.url()).hostname);});
page.on('response',r=>{if(r.url().startsWith('https://mainnet.intuition.sh'))(result.indexerStatuses??=[]).push(r.status());});
await page.addInitScript(()=>{window.policyErrors=[];document.addEventListener('securitypolicyviolation',e=>window.policyErrors.push([e.effectiveDirective,e.blockedURI]));});
const wallet=live?process.env.PRODUCTION_QA_PUBLIC_WALLET:'0x'+'1'.repeat(40);
if(!live){
 await page.route('https://mainnet.intuition.sh/**',async route=>{
  const query=route.request().postDataJSON()?.query??'', key=query.match(/^\{\s*(\w+)/)?.[1];
  const records=key==='atoms'&&query.includes(wallet)&&!query.includes(':{_gt:')?Array.from({length:12},(_,i)=>({
   term_id:'0x'+(i+1).toString(16).padStart(64,'0'),creator_id:wallet,created_at:'2026-05-'+String(i+1).padStart(2,'0')+'T11:00:00Z',transaction_hash:'0x'+(i+100).toString(16).padStart(64,'0'),
  })):[];
  if(key)await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:{[key]:records}})});else await route.abort();
 });
 await page.route('https://explorer.intuition.systems/api*',r=>r.fulfill({status:200,contentType:'application/json',body:'{"status":"0","result":[]}'}));
}
const click=selector=>page.locator(selector).evaluate(el=>el.click());
const frames=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
const check=async(name,fn)=>{try{await fn();result.checks.push({name,result:'PASS'});console.log('PASS',name);}catch(e){result.checks.push({name,result:'FAIL',reason:e.message});console.log('FAIL',name,e.message.slice(0,400));}};
const widths=[[320,568],[375,667],[390,844],[430,932],[768,1024],[1366,768],[1920,1080]];
try {
 const response=await page.goto(base+'/?review=1',{waitUntil:'domcontentloaded',timeout:40000});
 await page.waitForFunction(()=>window.makeV47FilmTransport&&typeof window.paintWrappedPersonalCard==='function'&&typeof document.querySelector('#my').onclick==='function');
 await page.evaluate(()=>document.fonts.ready);
 if(await page.locator('#skip').isVisible())await click('#skip');
 await check('theme, metadata, source policy, and no public identity selector',async()=>{
  assert.ok(response.headers()['content-security-policy']);
  assert.equal(await page.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(7, 8, 13)');
  assert.equal(await page.locator('#identity-preview').count(),0);
  assert.equal(await page.title(),'Intuition Wrapped 2026');
  assert.equal(await page.locator('[rel=canonical]').getAttribute('href'),'https://intuition-wrapped-2026.vercel.app/');
  assert.equal((await page.request.get(base+'/methodology.html')).status(),200);
  assert.equal((await page.request.get(base+'/social-preview.png')).status(),200);
 });
 await click('#my');
 if(!live)await check('valid X-only fallback and malformed public identifiers',async()=>{
  await page.locator('#wallet-input').fill('private');assert.ok(await page.locator('#gateway .reveal').isDisabled());
  await page.locator('#wallet-input').fill('');await page.locator('#social-input').fill('bad handle');assert.ok(await page.locator('#gateway .reveal').isDisabled());
  await page.locator('#social-input').fill('@EmREBEL');await click('#gateway .reveal');assert.match(await page.locator('#gateway .error').innerText(),/X history is unavailable/);
 });
 await page.locator('#wallet-input').fill(wallet);
 await page.locator('#gateway .reveal').click();
 await page.waitForFunction(()=>!document.querySelector('#journey').hidden||!!document.querySelector('#gateway .error').textContent,undefined,{timeout:75000});
 assert.ok(await page.locator('#journey').isVisible(),await page.locator('#gateway .error').innerText());
 await check(live?'genuine wallet indexed results':'combined input preserves wallet result and source limits',async()=>{
  const scope=await page.locator('#jcontext').innerText();assert.match(scope,/2026/);
  result.scope=scope;
  if(!live)assert.match(scope,/X activity unavailable/);
  else assert.ok(result.indexerStatuses?.includes(200));
 });
 if(!live){
  for(const [width,height] of (gl?[[390,844]]:widths))await check(`personal seven chapters at ${width}×${height}`,async()=>{
   await page.setViewportSize({width,height});
   for(let i=0;i<7;i++){
    await frames();
    const d=await page.evaluate(()=>{const nav=document.querySelector('#jnav button:not([hidden]):last-child')??document.querySelector('#jnext');const n=nav.getBoundingClientRect();return [document.documentElement.scrollWidth,n.bottom,innerWidth,innerHeight];});
    assert.ok(d[0]<=d[2]+1&&d[1]<=d[3]+1,JSON.stringify(d));
    if(i===5){
     assert.match(await page.locator('#jtitle').innerText(),/Architect|Eternal/);
     if(gl){
      for(const name of ['architect','weaver','believer','oracle','connector','signal','explorer','eternal']){
       await page.evaluate(name=>{window.identityPreview=name;window.switchIdentity();},name);
       await frames();
       assert.ok(await page.locator('#architect-lab canvas').evaluate(c=>c.width>0));
       await shot('identity-'+name+'-webgl');
      }
      await page.evaluate(()=>{window.identityPreview=window.legacyProfile.identity;window.switchIdentity();});
     }
    }
    if(i<6)await click('#jnext');
   }
   if(width!==(gl?390:1920))for(let i=0;i<6;i++)await click('#jprev');
  });
  await check('stable 2160×2700 card, four palettes and matching PNG download',async()=>{
   await click('#legacy-create');
   const preview=page.locator('#wrapped-card-preview');await page.waitForFunction(()=>document.querySelector('#wrapped-card-preview').src.startsWith('data:image/png'));await preview.evaluate(im=>im.decode());
   const values=new Set();
   for(const value of ['0','1','2','3']){
    await page.locator('#personal-palette').selectOption(value);await preview.evaluate(im=>im.decode());
    assert.deepEqual(await preview.evaluate(e=>[e.naturalWidth,e.naturalHeight]),[2160,2700]);
    values.add(await preview.getAttribute('src'));
    if(gl)await shot('personal-card-palette-'+value);
   }
   assert.equal(values.size,4);
   await page.locator('#personal-palette').selectOption('0');
   assert.ok((await preview.getAttribute('src'))===values.values().next().value,'Changing back to the initial palette changed its PNG');
   const [download]=await Promise.all([page.waitForEvent('download'),click('#download')]);assert.match(download.suggestedFilename(),/\.png$/i);
   await click('#studio-close');
  });
  if(!gl){
   await click('#jexit');await click('#our');
   const film=await page.evaluate(()=>wrappedReview.scenes);
   for(const [width,height] of widths)await check(`collective seven chapters at ${width}×${height}`,async()=>{
    await page.setViewportSize({width,height});
    for(let i=0;i<7;i++){
     await page.evaluate(i=>wrappedReview.chapter(i),i);await frames();
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
   });
   for(const [width,height] of [[390,844],[1366,768]])await check(`all 23 film scenes at ${width}`,async()=>{
    await page.setViewportSize({width,height});
    for(const scene of film){
     await page.evaluate(i=>wrappedReview.film(i,.95),scene.index);
     await page.waitForFunction(id=>document.querySelector('#collective').dataset.scene===id,scene.id);
     await shot(`film-${width}-${String(scene.index+1).padStart(2,'0')}-${scene.id}`);
    }
   });
   await check('collective Fragments remain stable and export at 2160×2700',async()=>{
    await page.evaluate(()=>wrappedReview.chapter(6));await click('#cy-next');
    const im=page.locator('#cy-preview');await im.evaluate(e=>e.decode());
    assert.deepEqual(await im.evaluate(e=>[e.naturalWidth,e.naturalHeight]),[2160,2700]);
    const first=await im.getAttribute('src');await click('#cy-close-share');await click('#cy-next');assert.equal(await im.getAttribute('src'),first);
    const editionNames=new Set();
    await page.evaluate(()=>{window.originalRandomForQA=Math.random;Math.random=()=>0;});
    try{
     for(let i=0;i<7;i++){
      await page.getByRole('button',{name:'Another fragment'}).evaluate(el=>el.click());
      await im.evaluate(e=>e.decode());
      const uri=await im.getAttribute('src');
      editionNames.add(uri);
      if(i===0)assert.notEqual(uri,first);
     }
    }finally{await page.evaluate(()=>{Math.random=window.originalRandomForQA;});}
    assert.equal(editionNames.size,7);
    await shot('collective-fragment');
   });
  }
 }
 await check('no social provider requests, JavaScript exceptions or policy violations',async()=>{
  result.policy=await page.evaluate(()=>window.policyErrors);
  assert.deepEqual(result.providers,[]);assert.deepEqual(result.errors,[]);assert.deepEqual(result.policy,[]);
 });
}catch(e){result.fatal=e.stack;process.exitCode=1;}
finally{
 await browser.close();
 await writeFile(new URL(live?'live-wallet.json':gl?'software-webgl.json':'browser-results.json',import.meta.url),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result,null,2));
 if(result.checks.some(c=>c.result==='FAIL'))process.exitCode=1;
}
