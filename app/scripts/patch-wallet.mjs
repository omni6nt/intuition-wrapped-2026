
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
    "window.identityPreview='architect';const identitySelect=q('#identity-preview');",
    ""
  ].join('\n'));
  personal=replace(personal,"identitySelect.parentElement.hidden=idx!==5;","identitySelect.parentElement.hidden=true;j.classList.toggle('unclassified',!identityAvailable);");
  personal=replace(personal,"...(idx===5?[identitySelect]:[]),","");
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
  scripts[8]=card;
  scripts[9]="import('./app/personal-particles.mjs').then(m=>m.installPersonalTransport()).catch(console.error);";
}

export function patchWalletMarkup(markup){
  return markup
    .replace('Illustrative preview','Observed activity')
    .replace(/<label\b[^>]*>[^<]*<input\b[^>]*id=["']social-input["'][^>]*>[\s\S]*?<\/label>/i,'')
    .replace(/<input\b[^>]*\bid=["']social-input["'][^>]*>/i,'')
    .replace(/<label\b[^>]*\bfor=["']social-input["'][^>]*>[\s\S]*?<\/label>/i,'')
    .replace(/Enter (?:a|your) wallet address(?:,? an X username,? or both| or X username)/gi,'Enter a public Intuition wallet address')
    .replace(/Wallet address \(optional\)/gi,'Public Intuition wallet address')
    .replace(/X username \(optional\)/gi,'X lookup is unavailable in this edition')
    .replace(/<form id="identity-form"(?: novalidate)?>/,'<form id="identity-form"><p class="release-source-note">Enter a public Intuition wallet address.</p>');
}
