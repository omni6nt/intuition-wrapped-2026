import { createMotion, drawIdentity, artworkReady } from './motion.mjs';
import { edition } from './edition.mjs';
import { generateWrapped, walletChapters, walletPattern } from './engine.mjs';
import { loadYear, safeLink, yearChapters } from './editorial.mjs';
import { openShare } from './share.mjs';
import { archetypes } from '../prototypes/metrics/personality.mjs';

const main=document.querySelector('#main'), stage=document.querySelector('#stage');
const opening=document.querySelector('#opening'), motionButton=document.querySelector('#motion');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const motion=createMotion(document.querySelector('#sky'),stage);
const storage={
  get(key){try{return sessionStorage.getItem(key);}catch{return null;}},
  set(key,value){try{sessionStorage.setItem(key,value);}catch{}},
};
let enabled=storage.get('wrapped-motion')===null?!reduced.matches:storage.get('wrapped-motion')==='on';
let introTimer, controller, result=null, personal=[], primary=null, lastWallet='', statusMessage='', requestId=0;
let year=null, yearError=false;
let touch=null;
const titleCase=text=>text.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
const el=(tag,text,cls)=>{
  const node=document.createElement(tag);
  if(text!==undefined&&text!==null)node.textContent=text;
  if(cls)node.className=cls;
  return node;
};
function button(text,action,{primary=false,quiet=false}={}){
  const b=el('button',text,quiet?'quiet':primary?'button primary':'button');
  b.type='button';b.onclick=action;return b;
}
function link(text,href,cls){
  const a=el('a',text,cls);
  if(href.startsWith('#')) a.href=href;
  else if(safeLink(href)){a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.referrerPolicy='no-referrer';}
  return a;
}
const route=()=>location.hash.replace(/^#\/?/,'').split('/').filter(Boolean);
function go(path){if(location.hash==='#'+path)render();else location.hash=path;}
function replace(path){history.replaceState(null,'','#'+path);render();}
function startIntro(){
  if(!enabled){go('/');return;}
  if(route().length)replace('/');
  clearTimeout(introTimer);stage.classList.add('intro');opening.hidden=false;
  storage.set('wrapped-intro','played');
  motion.opening(performance.now());
  introTimer=setTimeout(()=>finishIntro(false),6000);
}
function finishIntro(focus=false){
  if(opening.hidden)return;
  clearTimeout(introTimer);opening.hidden=true;stage.classList.remove('intro');motion.opening(null);
  if(focus)main.focus();
}
function setMotion(){
  document.body.classList.toggle('motion-off',!enabled);
  motionButton.textContent='Motion: '+(enabled?'On':'Off');
  motionButton.setAttribute('aria-pressed',String(enabled));
  motion.enable(enabled);
  if(!enabled)finishIntro(false);
}
motionButton.onclick=()=>{enabled=!enabled;storage.set('wrapped-motion',enabled?'on':'off');setMotion();};
reduced.addEventListener('change',()=>{if(storage.get('wrapped-motion')===null){enabled=!reduced.matches;setMotion();}});
document.querySelector('#replay').onclick=startIntro;
document.querySelector('#skipIntro').onclick=()=>finishIntro(true);
setMotion();

function mount({title,copy,kicker,mode='eye',warm=false,wide=false}){
  const q=el('section',null,'screen'+(warm?' warm':'')+(wide?' wide':''));
  if(kicker)q.append(el('p',kicker,'kicker'));
  if(title)q.append(el('h1',title,warm?'accent':undefined));
  if(copy)q.append(el('p',copy,'lede'));
  main.replaceChildren(q);
  stage.dataset.scene=mode;motion.scene({mode,warm,name:primary??''});
  document.title=(title?title+' · ':'')+'Intuition Wrapped 2026';
  return q;
}
function actions(root,...nodes){const row=el('div',null,'actions');row.append(...nodes);root.append(row);return row;}
function home(){
  const root=mount({});root.classList.add('hero');
  const heading=el('h1');
  heading.append(el('span','Intuition'),el('span','Wrapped','wrapped'),el('span','2026','year'));
  root.append(heading,el('p','Every atom. Every conviction. Every voice.','lede'));
  actions(root,link('My Wrapped','#/my','button primary'),link('A Year of Intuition','#/year/intro','button'));
}
function renderCards(records){
  const grid=el('ul',null,'cards');
  for(const record of records){
    const card=el('li',null,'card');
    if(record.value!==undefined)card.append(el('span',String(record.value),'value'),el('h3',record.label));
    else card.append(el('h3',record.title));
    if(record.qualifier)card.append(el('p',record.qualifier,'note'));
    if(record.date)card.append(el('p',record.date,'date'));
    if(record.description)card.append(el('p',record.description));
    if(record.href)card.append(link('View source',record.href));
    for(const [index,url] of (record.urls||[]).entries())card.append(link('Source '+(index+1),url));
    if(record.action)card.append(button(record.action.label,record.action.run,{quiet:true}));
    grid.append(card);
  }
  return grid;
}
function personalForm(){
  const root=mount({title:'Discover your 2026',copy:'Enter a public Intuition wallet address to follow your activity through the knowledge graph.',kicker:'My Wrapped'});
  const form=el('form');
  const label=el('label',null,'field');label.append(el('span','Wallet address'));
  const input=el('input');Object.assign(input,{id:'wallet',name:'wallet',placeholder:'0x…',value:lastWallet,spellcheck:false,autocomplete:'off'});
  input.setAttribute('aria-describedby','wallet-help wallet-status');label.append(input);
  const submit=button('Generate My Wrapped',null,{primary:true});submit.type='submit';
  const report=Object.assign(el('p',statusMessage,'note'),{id:'wallet-status'});report.setAttribute('role','status');
  const hint=Object.assign(el('p','The search is read-only. X activity is deferred. '+edition.label+'.','note'),{id:'wallet-help'});
  form.append(label,submit,report,hint);root.append(form);
  form.onsubmit=event=>{
    event.preventDefault();const value=input.value.trim();
    if(!walletPattern.test(value)){
      input.setAttribute('aria-invalid','true');report.textContent='Enter a public 0x address with 40 hexadecimal characters.';
      report.classList.add('error');input.focus();return;
    }
    statusMessage='';lastWallet=value;startLookup(value);
  };
  input.oninput=()=>{input.removeAttribute('aria-invalid');report.classList.remove('error');report.textContent='';};
}
function pending(){
  const root=mount({title:'Tracing your connections',mode:'network',kicker:'My Wrapped'});
  const progress=el('progress',null,'progress-line');progress.setAttribute('aria-label','Retrieving wallet activity');
  const report=Object.assign(el('p','Reading indexed graph activity…','note'),{id:'lookup-progress'});report.setAttribute('role','status');
  root.append(progress,report,button('Cancel',()=>{
    controller?.abort();requestId++;controller=null;statusMessage='Search cancelled.';render();
  }));
}
async function startLookup(value,{retry=false}={}){
  controller?.abort();
  const request=new AbortController(), id=++requestId;
  controller=request;result=null;primary=null;pending();main.focus();
  try{
    const next=await generateWrapped(value,{signal:request.signal,useCache:!retry,onProgress:({stream,observed})=>{
      const line=document.querySelector('#lookup-progress');
      if(line&&id===requestId)line.textContent=stream==='connections'?'Resolving direct term relationships…':
        'Reading '+stream+'…'+(observed?' '+observed+' indexed rows found.':'');
    }});
    if(id!==requestId||request.signal.aborted)return;
    controller=null;result=next;personal=walletChapters(next);
    const start=next.status==='observed'?personal[0]?.id:'coverage';
    go('/my/'+(start??'coverage'));
  }catch(error){
    if(id!==requestId||request.signal.aborted)return;
    controller=null;statusMessage=error.message||'The source could not be reached. Try again.';render();
  }
}
function coveragePage(){
  const empty=result.status==='empty_in_scope';
  const root=mount({title:empty?'No indexed activity found':result.status==='unavailable'?'Wallet data unavailable':'Your reporting window',
    kicker:'My Wrapped',mode:'atom',copy:empty?'This address had no matching rows in the searched V1 GraphQL streams. TrustBonding and other activity may exist outside this lookup.':
    result.status==='unavailable'?'The public index could not supply usable wallet activity. Try again or explore the collective story.':
      'This edition uses observed Intuition V1 index records through December 16, 2026 UTC. Some activity may be outside that scope.'});
  actions(root,button('Try again',()=>startLookup(lastWallet,{retry:true}),{primary:true}),link('Change wallet','#/my','button'),link('A Year of Intuition','#/year/intro','button'));
}
function nav(root,collection,index,prefix){
  const row=el('nav',null,'chapter-nav');row.setAttribute('aria-label','Chapter navigation');
  if(index>0)row.append(link('Previous','#/'+prefix+'/'+collection[index-1].id,'button'));
  row.append(el('span',(index+1)+' / '+collection.length,'step'),el('span',null,'spacer'));
  if(index<collection.length-1)row.append(link(prefix==='year'&&index===0?'Explore the year':'Next','#/'+prefix+'/'+collection[index+1].id,'button primary'));
  else row.append(link('Home','#/','button'));
  root.append(row);
}
function graph(root,edges){
  const canvas=el('canvas',null,'graph');canvas.width=640;canvas.height=300;
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Bipartite preview of observed term and wallet relationships.');
  root.append(canvas);
  const list=el('details');
  list.append(el('summary','View relationship evidence'));
  const lines=el('ul');
  const strongEdges=[...new Map(edges.map(e=>[e.kind+':'+e.termId+':'+e.wallet,e])).values()].slice(0,16);
  for(const e of strongEdges){
    const li=el('li',(e.kind==='received_deposit'?'Depositor · ':'Creator · ')+e.wallet.slice(0,10)+'… ');
    li.append(link('Wallet record','https://explorer.intuition.systems/address/'+e.wallet));
    if(e.eventId)li.append(document.createTextNode(' · '),link('Deposit transaction','https://explorer.intuition.systems/tx/'+e.eventId.split('-')[0]));
    lines.append(li);
  }
  list.append(lines);root.append(list);
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const term=[...new Set(strongEdges.map(e=>e.termId))], wallets=[...new Set(strongEdges.map(e=>e.wallet))];
  const left=id=>30+240*(term.indexOf(id)+.5)/term.length;
  const right=id=>30+240*(wallets.indexOf(id)+.5)/wallets.length;
  ctx.font='20px system-ui';ctx.fillStyle='#e8ecfa';ctx.fillText('Terms',40,28);ctx.fillText('Wallets',515,28);
  for(const e of strongEdges){
    ctx.strokeStyle=e.kind==='received_deposit'?'#dfb9ff':'#badbff';ctx.globalAlpha=.7;
    ctx.beginPath();ctx.moveTo(120,left(e.termId));ctx.bezierCurveTo(250,left(e.termId),382,right(e.wallet),505,right(e.wallet));ctx.stroke();
  }
  ctx.globalAlpha=1;
  for(const [items,getY,x] of [[term,left,120],[wallets,right,505]])for(const id of items){
    ctx.fillStyle='#e6f2ff';ctx.beginPath();ctx.arc(x,getY(id),4,0,Math.PI*2);ctx.fill();
  }
  root.append(el('p','The graph shows up to 16 distinct indexed edges. The scene behind it is decorative.','note'));
}
function identity(root){
  const p=result.personality;
  if(!p.unlocked.length){root.append(el('p','The available activity has yet to confirm an identity.','notice'));return;}
  const grid=el('ul',null,'cards');
  for(const name of p.unlocked){
    const card=el('li',null,'card'),art=el('canvas',null,'identity-mark');art.width=350;art.height=210;art.setAttribute('aria-hidden','true');
    artworkReady().then(()=>{const ctx=art.getContext('2d');if(ctx)drawIdentity(ctx,name,0,0,350,210);});
    card.append(art,el('h3','The '+name),el('p',archetypes[name].description));
    for(const reason of p.evidence[name])card.append(el('p',titleCase(reason.key)+' · '+reason.value+' observed','note'));
    const pick=button(primary===name?'Primary selected':'Select primary',()=>{primary=name;render();document.querySelector('[data-selected-primary]')?.focus();});
    pick.setAttribute('aria-pressed',String(primary===name));if(primary===name)pick.dataset.selectedPrimary='yes';
    card.append(pick);grid.append(card);
  }
  root.append(grid);
  const earned=Object.entries(p.achievements).filter(([,state])=>state==='unlocked').map(([label])=>label);
  if(earned.length){const list=el('ul',null,'chips');list.append(...earned.map(name=>el('li',name)));root.append(el('h2','Achievements'),list);}
}
function myShare(){
  const m=result.wallet.metrics,p=result.personality;
  const rows=[['Atoms created',m.atomsCreated],['Triples created',m.triplesCreated],['Indexed transactions',m.uniqueIndexedTransactions]].filter(([,value])=>value>0);
  const detail=rows.map(([label,value])=>value+' '+label.toLowerCase()).join(' · ')||(result.bondClaims?'Observed TrustBonding rewards':'Observed Intuition activity');
  const base={address:result.wallet.wallet,note:'Observed V1 activity · through December 16, 2026 UTC'};
  const templates=[
    {...base,label:'My 2026 Wrapped',title:'My 2026 Wrapped',detail,mode:'network'},
    {...base,label:'My On-chain Wrapped',title:'My On-chain Wrapped',detail,mode:'build'},
  ];
  const names=[...p.unlocked];
  if(primary)names.sort((a,b)=>a===primary?-1:b===primary?1:0);
  for(const name of names)templates.push({...base,label:'My Identity · '+name,title:'The '+name,detail:archetypes[name].description,identity:name,mode:'identity'});
  for(const [name,state] of Object.entries(p.achievements))if(state==='unlocked')
    templates.push({...base,label:'Achievement · '+name,title:name,detail:'Achievement unlocked in my Intuition Wrapped 2026.',mode:'bond'});
  openShare(templates);
}
function personalChapter(id){
  if(!result){personalForm();return;}
  if(id==='coverage'||result.status!=='observed'){coveragePage();return;}
  const index=personal.findIndex(item=>item.id===id);
  if(index<0){replace('/my/'+personal[0].id);return;}
  const chapter=personal[index];
  const root=mount({...chapter,kicker:'My Wrapped · 2026',wide:chapter.id==='identity'});
  if(chapter.cards.length)root.append(renderCards(chapter.cards));
  if(chapter.months){
    const d=el('details');d.append(el('summary','Monthly distribution'));
    const months=el('ul',null,'chips');
    for(const [month,total] of Object.entries(chapter.months))months.append(el('li',month+' · '+total));
    d.append(months);root.append(d);
  }
  if(chapter.edges)graph(root,chapter.edges);
  if(chapter.id==='identity')identity(root);
  if(chapter.id==='legacy')actions(root,button('Download or share',myShare,{primary:true}),
    link('Replay My Wrapped','#/my/'+personal[0].id,'button'),link('Change wallet','#/my','button'));
  root.append(el('p','Intuition V1 index · '+edition.label+(result.issues.length?' · Some query streams were incomplete.':'') ,'note'));
  if(result.issues.length)root.append(button('Retry lookup',()=>startLookup(lastWallet,{retry:true}),{quiet:true}));
  nav(root,personal,index,'my');
}
function yearShare(record){
  openShare(record?[{label:'Contributor highlight',title:record.title,detail:record.description,warm:true,mode:'network'}]:
    [{label:'A Year of Intuition',title:'A Year of Intuition',detail:'Every atom. Every conviction. Every voice.',warm:true,mode:'eye'}]);
}
function withLinks(record){return {...record,urls:(record.sourceIds||[]).map(id=>year?.links.get(id)).filter(Boolean)};}
function dateSort(a,b){return (a.date||'').localeCompare(b.date||'')||a.title.localeCompare(b.title);}
function chapterCards(root,records){if(records.length)root.append(renderCards(records.map(withLinks)));}
function directory(root){
  const records=(year?.contributors??[]).filter(record=>record.selectionStatus==='verified_recurring').sort((a,b)=>a.title.localeCompare(b.title,'en'));
  const entries=el('div');entries.id='voice-results';
  if(!records.length){root.append(el('p','Profiles are being reviewed for recurring public evidence.','notice'));return;}
  const controls=el('div',null,'list-label');
  const search=el('input');search.type='search';search.placeholder='Find a contributor';
  const filter=el('select');
  const field=(label,node)=>{const l=el('label',null,'field');l.append(el('span',label),node);return l;};
  const options=['All categories',...new Set(records.map(record=>record.category).filter(Boolean))];
  for(const label of options)filter.append(Object.assign(el('option',label),{value:label}));
  controls.append(field('Contributor',search),field('Category',filter));root.append(controls,entries);
  const draw=()=>{
    const match=search.value.toLowerCase().trim();
    const filtered=records.filter(r=>(filter.value===options[0]||r.category===filter.value)&&
      [r.title,r.handle,r.description].some(v=>v?.toLowerCase().includes(match)));
    entries.replaceChildren(filtered.length?renderCards(filtered.map(record=>({...withLinks(record),action:{
      label:'View contribution',run:()=>go('/year/voices/'+record.id),
    }}))):el('p','No profiles match your search.','notice'));
  };
  search.oninput=filter.onchange=draw;draw();
}
function yearView(id,person){
  const index=yearChapters.findIndex(chapter=>chapter.id===id);
  if(index<0){replace('/year/intro');return;}
  const chapter=yearChapters[index];
  const root=mount({...chapter,kicker:'A Year of Intuition · 2026',warm:true,wide:['voices','timeline'].includes(id)});
  if(!year&&id!=='intro')root.append(el('p',yearError?'Editorial records unavailable.':'Loading the editorial record…','note'));
  const p=person&&year?.contributors.find(record=>record.id===person&&record.selectionStatus==='verified_recurring');
  if(id==='voices'){
    if(p){
      root.replaceChildren(el('p','Voices of Intuition','kicker'),el('h1',p.title,'accent'),el('p',p.description,'lede'));
      chapterCards(root,[p]);actions(root,button('Share contributor',()=>yearShare(p),{primary:true}),link('Back to Voices','#/year/voices','button'));
    }else directory(root);
  }
  const milestones=year?.['milestones-2026']??[];
  if(id==='genesis')chapterCards(root,milestones.filter(r=>r.date<'2026-03-01').slice(0,3));
  if(id==='building'){
    chapterCards(root,milestones.filter(r=>['core-v110','dual','immunefi'].includes(r.id)));
    const stats=(year?.['network-statistics']??[]).filter(row=>row.verification==='scoped_observed'&&row.endExclusive===edition.cutoff);
    if(stats.length){root.append(el('h2','Indexed graph activity'));root.append(renderCards(stats.map(r=>({
      ...withLinks(r),label:r.title,value:r.value.toLocaleString('en-US'),qualifier:r.description,
    }))));}
  }
  if(id==='beyond'){
    chapterCards(root,(year?.['ecosystem-projects']??[]).filter(r=>r.annualActivityVerified).slice(0,6));
    const details=el('details');details.append(el('summary','Governance and partnerships'));
    chapterCards(details,[...(year?.governance??[]),...(year?.partnerships??[])]);root.append(details);
  }
  if(id==='language')chapterCards(root,year?.['cultural-moments']??[]);
  if(id==='timeline'){
    const stack=el('div',null,'timeline');stack.tabIndex=0;stack.setAttribute('aria-label','Timeline records');
    chapterCards(stack,[...milestones].sort(dateSort));root.append(stack);
  }
  if(id==='next')actions(root,button('Share the year',()=>yearShare(),{primary:true}),link('Replay the year','#/year/intro','button'));
  if(!p)nav(root,yearChapters,index,'year');
}
function methodology(){
  const root=mount({title:'Methodology',copy:'Intuition Wrapped 2026 is an independent community retrospective.',kicker:'Sources & credits',mode:'network',wide:true});
  const descriptions=[
    {title:'Reporting window',description:edition.label+'. Activity timestamps are UTC. The edition uses a fixed cutoff to keep comparisons reproducible.'},
    {title:'My Wrapped',description:'GraphQL reads cover creator records and sender vault flows in the hosted V1 index. Distinct transaction hashes drive the activity calendar. Deposit amounts are after fees. Current balances, claim sides, protocol-wide completeness and annual TrustBonding participation are outside the verified scope.'},
    {title:'A Year of Intuition',description:'The story uses reviewed public records. The people directory requires recurring published evidence or documented ongoing contributions.'},
    {title:'Privacy and sharing',description:'The public wallet address goes to Intuition’s public graph endpoint. Results remain in memory. You can add your address to an exported image manually. X activity is deferred.'},
    {title:'Artwork and type',description:'Cosmic art and visual references supplied for this project. The public font is Bebas Neue under the SIL Open Font License.'},
  ];
  root.append(renderCards(descriptions));
  const refs=el('details');refs.append(el('summary','Editorial source catalog'));
  const list=el('ul');
  for(const [name,url] of year?.links??[]){const li=el('li');li.append(link(name,url));list.append(li);}
  refs.append(list);root.append(refs);
  actions(root,link('Home','#/','button'));
}
function render(){
  const [page,id,person]=route();
  if(page)finishIntro(false);
  if(page!=='my'&&controller){controller.abort();controller=null;requestId++;}
  if(!page)home();
  else if(page==='my'&&id)personalChapter(id);
  else if(page==='my'&&controller)pending();
  else if(page==='my')personalForm();
  else if(page==='year')yearView(id??'intro',person);
  else if(page==='methodology')methodology();
  else home();
}
function nextBy(delta){
  const [page,id,person]=route();
  if(person||!id||!['year','my'].includes(page))return;
  const chapters=page==='year'?yearChapters:personal;
  const index=chapters.findIndex(c=>c.id===id), next=chapters[index+delta];
  if(index>=0&&next)go('/'+page+'/'+next.id);
}
function isControl(node){return !!node?.closest('button,a,input,select,textarea,summary,dialog,.timeline');}
addEventListener('hashchange',()=>{render();scrollTo(0,0);main.focus({preventScroll:true});});
document.addEventListener('keydown',event=>{
  if(event.defaultPrevented||document.querySelector('dialog[open]'))return;
  if(event.key==='Escape'&&!opening.hidden){finishIntro(true);return;}
  if(isControl(event.target)||event.altKey||event.ctrlKey||event.metaKey)return;
  if(event.key==='ArrowRight')nextBy(1);
  if(event.key==='ArrowLeft')nextBy(-1);
  if(event.key==='Escape'&&route().length)go('/');
});
main.addEventListener('touchstart',event=>{
  if(event.touches.length===1&&!isControl(event.target)){
    const finger=event.touches[0];touch=[finger.clientX,finger.clientY];
  }
},{passive:true});
main.addEventListener('touchend',event=>{
  if(!touch)return;
  const finger=event.changedTouches[0];const [x,y]=touch;touch=null;
  const dx=finger.clientX-x,dy=finger.clientY-y;
  if(Math.abs(dx)>85&&Math.abs(dx)>Math.abs(dy)*1.8)nextBy(dx<0?1:-1);
},{passive:true});
main.addEventListener('touchcancel',()=>{touch=null;},{passive:true});
document.querySelector('.skip-link').addEventListener('click',event=>{event.preventDefault();main.focus();});
render();
if(!route().length&&enabled&&!storage.get('wrapped-intro'))startIntro();
loadYear().then(value=>{year=value;if(['year','methodology'].includes(route()[0]))render();})
  .catch(()=>{yearError=true;if(route()[0]==='year')render();});
