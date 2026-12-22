
import assert from 'node:assert/strict';

function replace(input,find,value){
  assert.ok(input.includes(find),'Missing wallet source binding '+find.slice(0,90));
  return input.replace(find,value);
}
function between(input,from,to,value){
  const a=input.indexOf(from),b=input.indexOf(to,a+from.length);
  assert.ok(a>=0&&b>a,'Missing wallet source range '+from);
  return input.slice(0,a)+value+input.slice(b);
}

export function patchWallet(scripts,publicUrl){
  let gateway=scripts[4];
  gateway=between(gateway,'function valid(){','function draw(now)',"window.walletLoadingPoints=pts;\n");
  gateway=between(gateway,'if(t>=6){','raf=requestAnimationFrame(draw)',"if(l.hidden)return;");
  gateway=between(gateway,'function close(){','})();',[
    'window.beginWalletLoading=(clock)=>{cancelAnimationFrame(raf);start=clock;draw(clock);};',
    "import('./app/wallet-journey.mjs').then(m=>m.installWalletGateway()).catch(()=>{q('#my').onclick=()=>{g.showModal();err.textContent='Wallet lookup is unavailable. Open the local site over HTTP and retry.';};});",
    ''
  ].join('\n'));
  scripts[4]=gateway.replace(",u=q('#social-input')",'');
  let personal=scripts[5];
  personal=between(personal,'function dates(','function render(){',[
    "let identityAvailable=false;",
    "window.openJourney=(state,p,t)=>{",
    " points=p.slice(0,innerWidth<700?9500:18500);angle=t*.32;monthsReset(state);slides=state.slides;",
    " identityAvailable=!!state.persona;window.identityPreview=state.persona?.toLowerCase()||'architect';",
    " window.legacyProfile=state.profile;window.switchIdentity?.();",
    " q('#jcontext').textContent=state.scope+(j.dataset.graphics==='unavailable'?' · WebGL artwork unavailable in this browser':'');idx=0;j.hidden=false;start=change=performance.now();render();",
    " window.wrappedMorph?.(-1,0,p,t);q('#jexit').focus();frame=requestAnimationFrame(draw);",
    "};",
    "function monthsReset(state){monthCounts=state.months;days=[];bestStart=0;bestLength=0;}",
    "window.identityPreview='architect';",
    ""
  ].join('\n'));
  personal=replace(personal,"identitySelect.parentElement.hidden=idx!==5;identitySelect.value=window.identityPreview;","j.classList.toggle('unclassified',!identityAvailable);");
  personal=replace(personal,"...(idx===5?[identitySelect]:[]),","");
  personal=replace(personal,"if(idx===5&&document.activeElement===identitySelect&&!e.shiftKey){e.preventDefault();q('#jprev').focus();return;}","");
  personal=personal.replaceAll("if(old!==6&&idx!==6)window.wrappedMorph?.","window.wrappedMorph?.");
  personal=replace(personal,"q('#jfacts').replaceChildren(...facts.map","q('#jfacts').replaceChildren(...(facts.length?facts:[['Unavailable','Source coverage']]).map");
  personal=replace(personal,"q('#jdesc');detail.hidden=idx!==0&&idx!==5&&idx!==6", "q('#jdesc');detail.hidden=idx!==0&&idx!==3&&idx!==5&&idx!==6");
  personal=replace(personal,"body.classList.remove('enter');", "body.scrollTop=0;body.classList.remove('enter');");
  scripts[5]=personal;
  let card=scripts[8];
  card=replace(card,"const productionURL='';",'const productionURL='+JSON.stringify(publicUrl)+';');
  card=replace(card,"text('The '+names[current]+'.',64,248,86,'#ffffff',700);","text(current<0?'Identity unavailable':'The '+names[current]+'.',64,248,current<0?62:86,'#ffffff',700);");
  card=replace(card,"if(!snapshot){try{capture()}","if(!snapshot&&profile()?.identity){try{capture()}");
  card=replace(card,"function capture(){let source","function capture(){if(!profile()?.identity)return false;let source");
  card=replace(card,"text('DEMO DATA',850,1300,23,'#b6aaff',700)","text('OBSERVED DATA',812,1300,23,'#b6aaff',700)");
  card=between(card,'function caption(){','function openStudio()',[
    "function caption(){const p=profile();const labels=p.metrics.map(([value,name])=>name+': '+value);",
    "return [current<0?'My Intuition Wrapped 2026':'My Intuition Wrapped 2026 identity is The '+names[current]+'.',...labels,p.scope,productionURL].filter(Boolean).join('\\n');}",
    ""
  ].join('\n'));
  card=replace(card,'names[current].toLowerCase()',"(names[current]??'wrapped').toLowerCase()");
  card=replace(card,"'https://twitter.com/intent/tweet?text='","'https://x.com/intent/tweet?text='");
  card=between(card,'function mark(','function edgeMark(', '');
  card=between(card,'function graph(','let current=', '');
  card=between(card,'const card=document.createElement','const productionURL=',[
    "const card=document.createElement('canvas'), rendered=new Map();let palette=0,ready=false,studioRevision=0;",
    "function drawCard(){if(!ready)return;if(!rendered.has(palette)){window.paintWrappedPersonalCard(card,profile(),snapshot,palette,edgeMark);rendered.set(palette,card.toDataURL('image/png'));}$('wrapped-card-preview').src=rendered.get(palette);}",
    "$('personal-palette').addEventListener('change',e=>{palette=Number(e.target.value);if($('studio').open)drawCard();});",
    ''
  ].join('\n'));
  card=between(card,'function openStudio()',"$('legacy-create').onclick",[
    "async function openStudio(){const revision=++studioRevision;ready=false;rendered.clear();snapshot=null;palette=0;",
    "$('personal-palette').value='0';$('caption').value=caption();$('wrapped-card-preview').removeAttribute('src');$('status').textContent='Preparing your card.';$('download').disabled=$('post').disabled=true;$('studio').showModal();",
    "await document.fonts.ready;",
    "if(profile()?.identity){for(let attempt=0;attempt<7;attempt++){if(revision!==studioRevision||!$('studio').open)return;try{if(capture())break;}catch{}await new Promise(resolve=>setTimeout(resolve,150));}}",
    "if(revision!==studioRevision||!$('studio').open)return;ready=true;drawCard();$('download').disabled=$('post').disabled=false;",
    "$('status').textContent=profile()?.identity&&!snapshot?'The verified statistics are available. This browser could not capture the sculpture.':'';}",
    ''
  ].join('\n'));
  card=between(card,"$('download').onclick=","$('copy').onclick=",[
    "$('download').onclick=()=>{const href=rendered.get(palette);if(!href)return;const link=document.createElement('a');link.href=href;link.download=`intuition-${profile().identity??'wrapped'}.png`;link.click();$('status').textContent='PNG prepared. Attach it manually if you are sharing on X.';};",
    ''
  ].join('\n'));
  card=replace(card,"$('post').onclick=()=>{window.open(","$('post').onclick=()=>{$('download').click();window.open(");
  scripts[8]=card;
  scripts[9]="import('./app/personal-particles.mjs').then(m=>m.installPersonalTransport()).catch(console.error);";
}

export function patchWalletMarkup(markup){
  return markup
    .replace('Illustrative preview','Observed activity')
    .replace(/<div id="identity-preview-control"[^>]*>[\s\S]*?<\/div>/i,'')
    .replace(/<label\b[^>]*>[^<]*<input\b[^>]*id=["']social-input["'][^>]*>[\s\S]*?<\/label>/i,'')
    .replace(/<input\b[^>]*\bid=["']social-input["'][^>]*>/i,'')
    .replace(/<label\b[^>]*\bfor=["']social-input["'][^>]*>[\s\S]*?<\/label>/i,'')
    .replace(/Enter (?:a|your) wallet address(?:,? an X username,? or both| or X username)/gi,'Enter a public Intuition wallet address')
    .replace(/Wallet address \(optional\)/gi,'Public Intuition wallet address')
    .replace(/X username \(optional\)/gi,'X lookup is unavailable in this edition')
    .replace(/<form id="identity-form"(?: novalidate)?>/,'<form id="identity-form"><p class="release-source-note">Use a public wallet address or X username. X coverage depends on provider availability.</p>')
    .replace(/(<input\b[^>]*\bid=["']wallet-input["'][^>]*>)(\s*<\/label>)?/i,(_,input,close)=>input+(close??'')+'<label class="production-social-field" for="social-input">X username (optional)<input id="social-input" maxlength="16" autocomplete="off" spellcheck="false" placeholder="@username"></label>')
    .replace('<label for="caption">','<label class="production-card-palette">Palette <select id="personal-palette"><option value="0">Cosmic Violet</option><option value="1">Azure</option><option value="2">Magenta</option><option value="3">Silver &amp; Amber</option></select></label><label for="caption">')
    .replace('width="1080" height="1350"></div><div class="fields"','width="2160" height="2700"></div><div class="fields"')
    .replace('Attach the downloaded PNG in X. This preview uses illustrative data.','Attach the downloaded PNG manually in X.');
}
