import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {readFile,writeFile} from 'node:fs/promises';

const {chromium}=createRequire(import.meta.url)(process.env.PRODUCTION_PLAYWRIGHT??join(tmpdir(),'intuition-overnight-deps/node_modules/playwright-core'));
const live=process.env.LOCAL_SOCIAL_URL??'http://127.0.0.1:4198';
const staging=process.env.STATIC_OR_HOSTED_URL??'http://127.0.0.1:4199';
const browser=await chromium.launch({executablePath:process.env.PRODUCTION_CHROME??'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-webgl']});
const report={checks:[],live,staging,browser:browser.version()};
const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{window.policy=[];document.addEventListener('securitypolicyviolation',e=>policy.push(e.effectiveDirective));});
const click=sel=>page.locator(sel).evaluate(e=>e.click());
async function landing(url){
 const r=await page.goto(url+'/?review=1',{waitUntil:'domcontentloaded'});
 assert.equal(r.status(),200);assert.ok(r.headers()['content-security-policy']);
 await page.waitForFunction(()=>typeof document.querySelector('#my').onclick==='function'&&!!window.renderV47ReleaseArtwork);
 if(await page.locator('#skip').isVisible())await click('#skip');
 return r;
}
try{
 await landing(live);
 await click('#my');await page.locator('#social-input').fill('intuition_box');await click('#gateway .reveal');
 await page.locator('#journey').waitFor({state:'visible',timeout:24000});
 assert.match(await page.locator('#jcontext').innerText(),/partial Apify coverage/);
 report.checks.push('Genuine cached Apify result opens the social-only journey');
 const publicResponse=await landing(staging);
 const html=await publicResponse.text();
 assert.ok(!html.includes('filmGlyphs.worldTrophy')&&html.includes("if(m[7]==='football-onchain')"));
 assert.match(html,/<meta property="og:image"/);
 for(const path of ['/collective-preview.html','/methodology.html','/social-preview.png'])assert.equal((await page.request.get(staging+path)).status(),200);
 const style=await page.evaluate(()=>({body:getComputedStyle(document.body).backgroundColor,theme:getComputedStyle(document.documentElement).getPropertyValue('--cosmic-violet').trim()}));
 assert.deepEqual(style,{body:'rgb(7, 8, 13)',theme:'#6948ff'});
 if(staging.includes('127.0.0.1')){
  await page.evaluate(()=>wrappedReview.film(10,1.05));
  await page.waitForFunction(()=>document.querySelector('#collective').dataset.scene==='agent-reputation');
  await page.screenshot({path:new URL('screenshots/resume-approved-robot.png',import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1').replaceAll('%20',' ')});
  await page.evaluate(()=>wrappedReview.film(9,1.05));
  await page.waitForFunction(()=>document.querySelector('#collective').dataset.scene==='football-onchain');
  await page.screenshot({path:new URL('screenshots/resume-public-football.png',import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1').replaceAll('%20',' ')});
 }else{
  const index=JSON.parse((await readFile(new URL('../app/evidence/indexer-probe.json',import.meta.url),'utf8')).replace(/^\uFEFF/,''));
  await click('#my');await page.locator('#wallet-input').fill(index.wallet);
  await click('#gateway .reveal');
  await page.locator('#journey').waitFor({state:'visible',timeout:55000});
  assert.match(await page.locator('#jcontext').innerText(),/Observed 2026 activity/);
  for(let i=0;i<6;i++)await click('#jnext');
  await click('#legacy-create');
  await page.waitForFunction(()=>document.querySelector('#wrapped-card-preview').src.startsWith('data:image/png'));
  await page.locator('#wrapped-card-preview').evaluate(e=>e.decode());
  assert.deepEqual(await page.locator('#wrapped-card-preview').evaluate(e=>[e.naturalWidth,e.naturalHeight]),[2160,2700]);
  assert.match(await page.locator('#caption').inputValue(),new RegExp(staging.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
  await click('#studio-close');await click('#jexit');
  await click('#our');for(let i=0;i<6;i++)await click('#cy-next');await click('#cy-next');
  await page.locator('#cy-preview').evaluate(img=>img.decode());
  assert.deepEqual(await page.locator('#cy-preview').evaluate(e=>[e.naturalWidth,e.naturalHeight]),[2160,2700]);
  await page.evaluate(()=>{window.open=url=>{window.capturedShareURL=url;return null;};});
  await click('#cy-x');
  const shared=new URL(await page.evaluate(()=>window.capturedShareURL));
  assert.equal(shared.origin,'https://x.com');assert.equal(shared.searchParams.get('url')?.replace(/\/$/,''),staging.replace(/\/$/,''));
  report.checks.push('Hosted genuine wallet, both PNG exports and collective X composer target');
 }
 assert.deepEqual(await page.evaluate(()=>window.policy),[]);assert.deepEqual(errors,[]);
 report.checks.push('Public build serves the approved robot, publication-safe football and Cosmic Violet with correct metadata and CSP');
}catch(error){report.failure=error.message;process.exitCode=1;}
finally{await browser.close();await writeFile(new URL('resume-smoke.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));}
