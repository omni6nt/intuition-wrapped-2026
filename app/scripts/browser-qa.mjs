import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { access, mkdtemp, mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const port=Number(process.env.WRAPPED_PORT||4173);
const base='http://127.0.0.1:'+port;
const profile=await mkdtemp(join(tmpdir(),'wrapped-chrome-'));
const output=process.env.WRAPPED_QA_OUTPUT||'evidence/browser';
await mkdir(output,{recursive:true});
const chromeCandidates=[process.env.WRAPPED_CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium','/usr/bin/google-chrome'].filter(Boolean);
let chromeExe;
for(const candidate of chromeCandidates){try{await access(candidate);chromeExe=candidate;break;}catch{}}
if(!chromeExe)throw Error('Set WRAPPED_CHROME to a Chromium browser executable.');
const cli=['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking','--no-default-browser-check',
  '--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'];
const chrome=spawn(chromeExe,cli,{stdio:'ignore',windowsHide:true});
const server=spawn(process.execPath,['scripts/serve.mjs'],{stdio:'ignore',windowsHide:true});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function waitFor(read,description,ms=12000){
  const stop=Date.now()+ms;
  while(Date.now()<stop){try{const value=await read();if(value)return value;}catch{}await sleep(90);}
  throw Error('Timed out: '+description);
}
let socket, counter=0;
const pending=new Map(),errors=[],networkProblems=[],requests=new Map();
const expanded=process.env.WRAPPED_VISUAL_AUDIT==='1';
function send(method,params={}){
  return new Promise((resolve,reject)=>{
    const id=++counter;pending.set(id,{resolve,reject,method});socket.send(JSON.stringify({id,method,params}));
  });
}
async function evaluate(expression){
  const value=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});
  if(value.exceptionDetails)throw Error(value.exceptionDetails.exception?.description??value.exceptionDetails.text);
  return value.result.value;
}
const check=(condition,description)=>{assert.ok(condition,description);console.log('PASS '+description);};
const query=selector=>'document.querySelector('+JSON.stringify(selector)+')';
const text=()=>evaluate('document.body.innerText');
const contains=(expected,ms)=>waitFor(async()=> (await text())?.includes(expected),expected,ms);
const click=selector=>evaluate(query(selector)+'.click()');
const clickText=caption=>evaluate('[...document.querySelectorAll("button,a")].find(n=>!n.hidden&&n.textContent.trim()==='+JSON.stringify(caption)+').click()');
async function open(path){await send('Page.navigate',{url:base+'/?qa='+counter+'#'+path});await waitFor(()=>evaluate('document.readyState==="complete"&&!!document.querySelector(".screen")'),'app mounted');}
async function size(width,height,reduced=false){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]});
}
async function shot(path){
  const {data}=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
  await writeFile(output+'/'+path+'.png',Buffer.from(data,'base64'));
}
function fixture(){
  window.__mode='live';
  window.__open=null;
  window.open=(url)=>{window.__open=url;return null;};
  const normal=window.fetch.bind(window);
  window.fetch=async(url,options)=>{
    if(String(url).startsWith('https://explorer.intuition.systems/api')){
      if(window.__mode==='live')return normal(url,options);
      return new Response(JSON.stringify({status:'0',result:[]}),{status:200});
    }
    if(!String(url).startsWith('https://mainnet.intuition.sh')||window.__mode==='live')return normal(url,options);
    if(window.__mode==='fail')return new Response('',{status:429});
    if(window.__mode==='hang')return new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(options.signal.reason),{once:true}));
    const q=JSON.parse(options.body).query, key=q.match(/^\{(\w+)\(/)[1];
    const addr=q.match(/_ilike:"(0x[0-9a-f]+)"/)?.[1];
    const cursor=q.includes(':{_gt:');
    const tx='0x'+'c'.repeat(64),id='0x'+'a'.repeat(64),t='2026-03-10T00:00:00Z';
    let body;
    if(key==='atoms'&&!addr)body={atoms:[],triples:[]};
    else if(key==='deposits'&&!addr)body={deposits:[]};
    else if(!cursor&&key==='atoms'&&window.__mode!=='empty')body={atoms:[{term_id:id,creator_id:addr,created_at:t,transaction_hash:tx}]};
    else if(!cursor&&key==='deposits'&&window.__mode!=='empty')body={deposits:[{id:tx+'-1',term_id:id,created_at:t,transaction_hash:tx,sender_id:addr,receiver_id:addr,curve_id:'1',assets_after_fees:'1000000000000000000'}]};
    else body={[key]:[]};
    return new Response(JSON.stringify({data:body}),{status:200,headers:{'Content-Type':'application/json'}});
  };
}
async function captureStoryboard(){
  for(const phase of [0,1,2.2,3.5,4.7,6]){
    const frame=await evaluate(`(async()=>{
      const {artworkReady,paintScene}=await import('/app/motion.mjs');
      await artworkReady();
      const canvas=document.createElement('canvas');canvas.width=840;canvas.height=530;
      const settle=Math.min(1,Math.max(0,(PHASE-4.65)/1.35));
      paintScene(canvas.getContext('2d'),840,530,{phase:PHASE,time:PHASE*.45,centerX:420+settle*168,centerY:228,r:230+settle*22});
      return canvas.toDataURL('image/png').split(',')[1];
    })()`.replaceAll('PHASE',JSON.stringify(phase)));
    await writeFile(output+'/storyboard-'+String(phase).replace('.','_')+'.png',Buffer.from(frame,'base64'));
  }
}
async function auditCollectiveRoutes(){
  const chapters=[['intro','A Year of Intuition'],['genesis','Genesis'],['building','Building Intuition'],['beyond','Beyond the Protocol'],
    ['language','The Language of Trust'],['voices','Voices of Intuition'],['timeline','A Year to Remember'],['next','Beyond 2026']];
  for(const [width,height] of [[1440,900],[390,844]]){
    await size(width,height,true);
    for(const [route,title] of chapters){
      await open('/year/'+route);
      await waitFor(()=>evaluate('document.querySelector("#main h1")?.textContent==='+JSON.stringify(title)),title);
      if(route==='voices')await contains('View contribution');
      if(route==='timeline')await contains('The first grants cohort');
      const box=await evaluate('({width:document.documentElement.scrollWidth, viewport:innerWidth, headings:document.querySelectorAll("h1").length})');
      assert.equal(box.headings,1);assert.ok(box.width<=box.viewport,title+' overflows at '+width);
      if(width===1440||['intro','building','voices','timeline'].includes(route))await shot('collective-'+route+'-'+width);
    }
  }
  await size(1200,900,true);
}
async function enterWallet(address,mode){
  await evaluate('window.__mode='+JSON.stringify(mode)+';document.querySelector("#wallet").value='+JSON.stringify(address));
  await clickText('Generate My Wrapped');
}
try{
  const info=await waitFor(()=>readFile(join(profile,'DevToolsActivePort'),'utf8'),'Chromium DevTools');
  const dev=info.split(/\r?\n/)[0];
  await waitFor(()=>fetch(base).then(r=>r.ok),'local web server');
  const targets=await fetch('http://127.0.0.1:'+dev+'/json').then(r=>r.json());
  socket=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
  socket.onmessage=event=>{
    const entry=JSON.parse(event.data);
    if(entry.id){
      const item=pending.get(entry.id);pending.delete(entry.id);
      if(entry.error)item?.reject(Error(item.method+': '+entry.error.message));else item?.resolve(entry.result);
    }
    if(entry.method==='Runtime.exceptionThrown')errors.push(entry.params.exceptionDetails.exception?.description??entry.params.exceptionDetails.text);
    if(entry.method==='Network.requestWillBeSent')requests.set(entry.params.requestId,entry.params.request.url);
    if(entry.method==='Network.responseReceived'&&entry.params.response.status>=400){
      networkProblems.push({url:entry.params.response.url,status:entry.params.response.status});
    }
    if(entry.method==='Network.loadingFailed'&&!entry.params.canceled){
      networkProblems.push({url:requests.get(entry.params.requestId),error:entry.params.errorText,
        cors:entry.params.corsErrorStatus?.corsError,blocked:entry.params.blockedReason});
    }
  };
  await send('Runtime.enable');await send('Page.enable');await send('Network.enable');
  await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+fixture.toString()+')();'});
  await size(1440,900);
  await open('/');
  await contains('Skip intro');
  await shot('intro-desktop');
  await click('#skipIntro');await contains('Every atom.');
  await sleep(850);await shot('landing-desktop');
  check(await evaluate('document.querySelector("h1").textContent.includes("2026")'),'opening can be skipped');
  await clickText('Replay intro');await contains('Skip intro');
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await waitFor(()=>evaluate('document.querySelector("#opening").hidden'),'escape skips replay');
  await clickText('A Year of Intuition');await contains('Explore the year');
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39});
  await contains('Genesis');
  await open('/year/building');await contains('Indexed graph activity');
  await shot('year-building-desktop');
  await open('/year/voices');await contains('View contribution');
  await evaluate('const x=document.querySelector("input[type=search]"); x.value="Samson";x.dispatchEvent(new Event("input"));');
  check((await text()).includes('Oriola Samson')&&!(await text()).includes('Billy Luedtke'),'Voices search narrows the verified directory');
  await clickText('View contribution');await contains('Share contributor');
  await clickText('Share contributor');await contains('Download or share');
  const dimensions=await waitFor(()=>evaluate('(()=>{const i=document.querySelector(".preview"); return i?.naturalWidth?[i.naturalWidth,i.naturalHeight]:null;})()'),'contributor PNG');
  assert.deepEqual(dimensions,[1080,1080]);await shot('contributor-share-desktop');
  await evaluate('(()=>{const f=document.querySelectorAll("#shareDialog select")[1]; f.value="portrait"; f.dispatchEvent(new Event("change"));})()');
  await waitFor(()=>evaluate('document.querySelector(".preview")?.naturalHeight===1920'),'portrait format');
  await evaluate('(()=>{const f=document.querySelectorAll("#shareDialog select")[1];f.value="landscape";f.dispatchEvent(new Event("change"));})()');
  await waitFor(()=>evaluate('document.querySelector(".preview")?.naturalWidth===1600'),'landscape format');
  const signature=await evaluate('(async()=>Array.from(new Uint8Array(await (await fetch(document.querySelector(".preview").src)).arrayBuffer()).slice(0,8)))()');
  assert.deepEqual(signature,[137,80,78,71,13,10,26,10]);
  check(true,'all three PNG dimensions and PNG signature');
  await send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:profile});
  await clickText('Download PNG');
  const download=join(profile,'intuition-wrapped-2026-landscape.png');
  const downloaded=await waitFor(async()=>{const data=await readFile(download);return data.length>24?data:null;},'actual PNG download');
  assert.equal(downloaded.readUInt32BE(16),1600);
  assert.equal(downloaded.readUInt32BE(20),900);
  check(true,'actual PNG downloaded at the selected dimensions');
  await evaluate('Object.defineProperty(navigator,"canShare",{configurable:true,value:()=>false});');
  await clickText('Share image');await contains('File sharing is unavailable');
  await clickText('Share to X');
  check(await evaluate('window.__open?.startsWith("https://twitter.com/intent/tweet?")'),'X composer preview uses prepared link');
  await clickText('Close');
  await open('/year/next');await clickText('Share the year');await contains('Download PNG');
  await waitFor(()=>evaluate('document.querySelector(".preview")?.naturalWidth===1080'),'collective card');
  await clickText('Close');
  const layout=[];
  for(const [w,h] of [[1440,900],[1024,768],[768,1024],[390,844],[360,640],[320,600]]){
    await size(w,h,true);await open('/');await sleep(250);
    const actual=await evaluate('({width:document.documentElement.scrollWidth,viewport:innerWidth,motion:document.querySelector("#motion").textContent,view:document.querySelector("h1").getBoundingClientRect().toJSON()})');
    assert.ok(actual.width<=actual.viewport,'Horizontal overflow at '+w);
    assert.ok(actual.view.width>0,'Hidden h1 at '+w);
    layout.push({width:w,height:h,...actual});
    if(w===390||w===320||w===768)await shot('landing-'+w);
  }
  check(true,'layout widths 1440, 1024, 768, 390, 360 and 320 under reduced motion');
  await size(390,844,true);await open('/my');await contains('Discover your 2026');
  if(expanded)await shot('wallet-entry-390');
  await enterWallet('invalid','empty');await contains('40 hexadecimal');
  assert.equal(await evaluate('document.querySelector("#wallet").getAttribute("aria-invalid")'),'true');
  const fake='0x'+'8'.repeat(40);
  await enterWallet(fake,'empty');await contains('No indexed activity found');
  await open('/my');await enterWallet(fake,'fail');await contains('Wallet data unavailable');
  await open('/my');await enterWallet(fake,'hang');await contains('Cancel');await clickText('Cancel');await contains('Search cancelled.');
  await enterWallet(fake,'fixture');await contains('Genesis');
  if(expanded)await shot('wallet-genesis-390-synthetic');
  await clickText('Next');await contains('Rhythm');
  if(expanded)await shot('wallet-rhythm-390-synthetic');
  await clickText('Next');await contains('Conviction');
  if(expanded)await shot('wallet-conviction-390-synthetic');
  await clickText('Next');await contains('Footprints');
  if(expanded)await shot('wallet-footprints-390-synthetic');
  await clickText('Next');await contains('Identity');
  await clickText('Select primary');await contains('Primary selected');
  await shot('wallet-identity-mobile-synthetic');
  await clickText('Next');await contains('Legacy');
  if(expanded)await shot('wallet-legacy-390-synthetic');
  await clickText('Download or share');
  await waitFor(()=>evaluate('document.querySelector(".preview")?.naturalWidth===1080'),'personal card');
  check(await evaluate('!document.querySelector("#shareDialog input").checked'),'address share opt-in defaults off');
  check(await evaluate('[...document.querySelector("#shareDialog select").options].some(o=>o.text.includes("Achievement"))'),'achievement card is available');
  for(const pattern of ['On-chain','Identity','Achievement']){
    await evaluate('(()=>{const s=document.querySelector("#shareDialog select");s.value=[...s.options].find(o=>o.text.includes('+JSON.stringify(pattern)+')).value;s.dispatchEvent(new Event("change"));})()');
    await waitFor(()=>evaluate('!([...document.querySelectorAll("#shareDialog button")].find(e=>e.textContent==="Download PNG")).disabled'),'render '+pattern);
  }
  check(true,'on-chain, identity and achievement cards render from eligible activity');
  await clickText('Close');
  check(true,'wallet invalid, scoped empty, outage, cancel, and positive interactions (synthetic browser exercise)');
  if(process.env.WRAPPED_LIVE_QA==='1'){
    await open('/my');
    await enterWallet('0xf7eda0baa33b4aa8c2f6cb4e87a95274a487905d','live');
    await contains('First observed',38000);await shot('wallet-genesis-browser-live');
    check(true,'real public wallet loaded from GraphQL in Chromium');
    if(expanded){
      await open('/my');
      await enterWallet('0xd12c687edd2ad1fc02389447d57d8487beeeed29','live');
      await contains('First observed',38000);
      await clickText('Next');await contains('Rhythm');
      await clickText('Next');await contains('Conviction');
      const reward=(await text()).includes('Observed TrustBonding rewards paid');
      if(reward)await shot('wallet-rewards-browser-live');
      console.log(reward?'PASS browser verified a positive public reward-log case':'OBSERVATION explorer rewards unavailable in the browser; the remaining graph flow worked');
    }
  }
  if(expanded){
    await captureStoryboard();
    await size(390,844,true);
    await open('/year/intro');await contains('Explore the year');
    await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:310,y:204}]});
    await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:232,y:207}]});
    await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:105,y:208}]});
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await contains('Genesis');
    await send('Emulation.setTouchEmulationEnabled',{enabled:false});
    check(true,'a phone-width touch swipe advances the collective chapter');
    await auditCollectiveRoutes();
    await send('Page.navigate',{url:base+'/review/index.html'});
    await contains('Approved reference');
    assert.equal(await evaluate('document.querySelector("iframe").clientWidth'),390);
    await waitFor(()=>evaluate('document.querySelector("#art").complete&&document.querySelector("#art").naturalWidth===1536'),'full reference');
    await shot('mobile-reference-review');
    check(true,'mobile comparison displays the approved landing board');
    check(true,'all eight collective chapters mounted at desktop and phone widths; six timed render checkpoints captured');
  }
  const localProblems=networkProblems.filter(problem=>problem.url?.startsWith(base));
  assert.deepEqual(errors,[]);
  assert.deepEqual(localProblems,[]);
  await writeFile(output+'/layout.json',JSON.stringify({layout,consoleExceptions:errors,localResourceFailures:localProblems,networkProblems},null,2));
  console.log('Browser acceptance checks completed.');
}catch(error){
  if(socket?.readyState===WebSocket.OPEN){
    await shot('failure').catch(()=>{});
    await writeFile(output+'/failure.txt',String(error.stack)+'\n'+JSON.stringify(errors)).catch(()=>{});
  }
  throw error;
}finally{
  socket?.close();server.kill();chrome.kill();
}
