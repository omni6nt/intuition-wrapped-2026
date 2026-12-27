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

  personal=personal.replace("q('#jprev').hidden=idx===0;","q('#jprev').hidden=idx===0;");
  personal=personal.replace("q('#jnext').hidden=idx===6;","q('#jnext').hidden=false;q('#jnext').textContent=idx===6?'Create share card →':'Next →';");
  personal=personal.replace("q('#jnext').onclick=()=>{let old=idx;idx=Math.min(6,idx+1);const source=window.wrappedCapture?.(old);render();if(old!==6&&idx!==6)window.wrappedMorph?.(old,idx,null,0,source);q(idx===6?'#legacy-create':'#jnext').focus()};","q('#jnext').onclick=()=>{if(idx===6){q('#legacy-create').click();return}let old=idx;idx=Math.min(6,idx+1);const source=window.wrappedCapture?.(old);render();if(old!==6&&idx!==6)window.wrappedMorph?.(old,idx,null,0,source);q('#jnext').focus()};");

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

  personal=personal.replace("q('#jprev').hidden=idx===0;","q('#jprev').hidden=idx===0;");
  personal=personal.replace("q('#legacy-create').hidden=idx!==6;","q('#legacy-create').hidden=true;");
  personal=personal.replace("q('#jnext').hidden=idx===6;","q('#jnext').hidden=false;q('#jnext').textContent=idx===6?'Create share card →':'Next →';");
  personal=personal.replace("q('#jnext').onclick=()=>{let old=idx;idx=Math.min(6,idx+1);const source=window.wrappedCapture?.(old);render();window.wrappedMorph?.(old,idx,null,0,source);q(idx===6?'#legacy-create':'#jnext').focus()};","q('#jnext').onclick=()=>{if(idx===6){q('#legacy-create').click();return}let old=idx;idx=Math.min(6,idx+1);const source=window.wrappedCapture?.(old);render();window.wrappedMorph?.(old,idx,null,0,source);q('#jnext').focus()};");

  personal=replace(personal,"q('#jfacts').replaceChildren(...facts.map","q('#jfacts').replaceChildren(...(facts.length?facts:[['Unavailable','Source coverage']]).map");

  personal=replace(personal,"q('#jdesc');detail.hidden=idx!==0&&idx!==5&&idx!==6","q('#jdesc');detail.hidden=idx!==0&&idx!==3&&idx!==5&&idx!==6");

  personal=replace(personal,"body.classList.remove('enter');","body.scrollTop=0;body.classList.remove('enter');");


  scripts[5]=personal;

  let card=scripts[8];

  card=replace(card,"const productionURL='';",'const productionURL='+JSON.stringify(publicUrl)+';');

  card=replace(card,"text('The '+names[current]+'.',64,248,86,'#ffffff',700);","text(current<0?'Identity unavailable':'The '+names[current]+'.',64,248,current<0?62:86,'#ffffff',700);");

  card=replace(card,"if(!snapshot){try{capture()}","if(!snapshot&&profile()?.identity){try{capture()}");

  // Capture the complete visible sculpture instead of cropping
  // according to desktop or mobile viewport dimensions.
  card=replace(card,"function capture(){let source","function captureLegacy(){let source");

  card=replace(card,"function captureLegacy(){",[
    "function capture(){",
    " if(!profile()?.identity)return false;",
    " const source=document.querySelector('#architect-lab canvas');",
    " if(!source||!source.width||!source.height)return false;",
    " const full=document.createElement('canvas');",
    " full.width=source.width;full.height=source.height;",
    " const ctx=full.getContext('2d');",
    " if(!ctx)return false;",
    " ctx.drawImage(source,0,0);",
    " const w=full.width,h=full.height;",
    " const pixels=ctx.getImageData(0,0,w,h).data;",
    // Some sculptures sit in a field of stars that reaches every edge. Find the dense
    // part first, so the card is framed around the sculpture and not the stars.
    " const cell=Math.max(6,Math.round(Math.min(w,h)/60)),cols=Math.ceil(w/cell),rows=Math.ceil(h/cell),counts=new Uint32Array(cols*rows);",
    " let lit=0;",
    " for(let y=0;y<h;y++){",
    "  for(let x=0;x<w;x++){",
    "   const i=(y*w+x)*4;",
    "   if(pixels[i+3]<=8||pixels[i]+pixels[i+1]+pixels[i+2]<=24)continue;",
    "   counts[Math.floor(y/cell)*cols+Math.floor(x/cell)]++;",
    "   lit++;",
    "  }",
    " }",
    " if(lit<48)return false;",
    " const frame=least=>{",
    "  const seen=new Uint8Array(cols*rows),groups=[];",
    "  for(let start=0;start<counts.length;start++){",
    "   if(seen[start]||counts[start]<least)continue;",
    "   const group={size:0,l:cols,r:-1,t:rows,b:-1},queue=[start];seen[start]=1;",
    "   while(queue.length){",
    "    const at=queue.pop(),cx=at%cols,cy=(at-cx)/cols;",
    "    group.size+=counts[at];group.l=Math.min(group.l,cx);group.r=Math.max(group.r,cx);group.t=Math.min(group.t,cy);group.b=Math.max(group.b,cy);",
    "    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){",
    "     const nx=cx+dx,ny=cy+dy,next=ny*cols+nx;",
    "     if(nx<0||ny<0||nx>=cols||ny>=rows||seen[next]||counts[next]<least)continue;",
    "     seen[next]=1;queue.push(next);",
    "    }",
    "   }",
    "   groups.push(group);",
    "  }",
    "  const largest=Math.max(0,...groups.map(g=>g.size));",
    "  return groups.filter(g=>g.size>=largest*.04).reduce((a,g)=>({l:Math.min(a.l,g.l),r:Math.max(a.r,g.r),t:Math.min(a.t,g.t),b:Math.max(a.b,g.b)}),{l:cols,r:-1,t:rows,b:-1});",
    " };",
    " let area=frame(Math.max(2,cell*cell*.1));",
    " if(area.r<0)area=frame(1);",
    " const left=Math.max(0,(area.l-1)*cell),top=Math.max(0,(area.t-1)*cell),right=Math.min(w,(area.r+2)*cell)-1,bottom=Math.min(h,(area.b+2)*cell)-1;",
    " if(right<=left||bottom<=top)return false;",
    " const sw=right-left+1,sh=bottom-top+1;",
    " const pad=Math.ceil(Math.max(sw,sh)*0.08);",
    " const framed=document.createElement('canvas');",
    " framed.width=sw+pad*2;",
    " framed.height=sh+pad*2;",
    " const out=framed.getContext('2d');",
    " if(!out)return false;",
    " out.drawImage(full,left,top,sw,sh,pad,pad,sw,sh);",
    " snapshot=framed;",
    " return true;",
    "}",
    "function captureLegacy(){"
  ].join('\n'));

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
    .replace(/X username \(optional\)/gi,'')
    .replace(/<form id="identity-form"(?: novalidate)?>/,'<form id="identity-form">')
    .replace(/<input\b(?=[^>]*\bid=["']wallet-input["'])[^>]*>/i,'<div class="wallet-input-wrap">$&<button id="wallet-clear" type="button" aria-label="Clear wallet address" hidden>×</button></div>')
    .replace(/<div class="hint">[^<]*<\/div>/i,'')
    .replace('<label for="caption">','<label class="production-card-palette">Palette <select id="personal-palette"><option value="0">Cosmic Violet</option><option value="1">Azure</option><option value="2">Magenta</option><option value="3">Silver &amp; Amber</option></select></label><label for="caption">')
    .replace('width="1080" height="1350"></div><div class="fields"','width="2160" height="2700"></div><div class="fields"')
    .replace('Attach the downloaded PNG in X. This preview uses illustrative data.','Attach the downloaded PNG manually in X.');
}
export function patchPersonalSharing(scripts,markup){
  let card=scripts[8];

  card=between(card,'function caption(){','async function openStudio()',[
    "function caption(){",
    " const identity=profile()?.identity?.toLowerCase();",
    " const hooks={",
    " architect:'Apparently, building is my personality now.',",
    " weaver:'I connected a few dots. Things escalated.',",
    " believer:'They said trust the process. I took it personally.',",
    " oracle:'The signals were there. I was just paying attention.',",
    " connector:'Somehow, I turned the graph into a group chat.',",
    " signal:'The timeline was never going to be quiet.',",
    " explorer:'Curiosity took me down the rabbit hole.',",
    " eternal:'Seasons changed. I never left.'",
    " };",
    " const name=identity?identity[0].toUpperCase()+identity.slice(1):null;",
    " const hook=hooks[identity]??'Every signal has a story. Here is mine.';",
    " const line=hooks[identity]?'My @0xIntuition Wrapped identity is The '+name+'.':'My year with the @0xIntuition community.';",
    " return [hook,line,\"What's yours? (3,3)\",productionURL].filter(Boolean).join('\\n\\n');",
    "}",
    ""
  ].join('\n'));

  card=replace(card,
    "$('personal-palette').addEventListener('change',e=>{palette=Number(e.target.value);if($('studio').open)drawCard();});",
    "$('personal-palette').onclick=()=>{if(!ready)return;palette=(palette+1)%4;drawCard();};"
  );

  card=replace(card,
    "$('personal-palette').value='0';",
    ""
  );

  card=replace(card,
    "$('download').disabled=$('post').disabled=true;",
    "$('download').disabled=$('post').disabled=$('personal-palette').disabled=true;"
  );

  card=replace(card,
    "$('download').disabled=$('post').disabled=false;",
    "$('download').disabled=$('post').disabled=$('personal-palette').disabled=false;"
  );

  scripts[8]=card;

  markup=between(markup,
    '<dialog id="studio"',
    '</dialog>',
    [
      '<dialog id="studio" aria-labelledby="studio-title">',
      '<button type="button" id="studio-close" aria-label="Close share card">&#215;</button>',
      '<h2 id="studio-title">Your year. Your fragment.</h2>',
      '<div id="status" role="status" aria-live="polite"></div>',
      '<img id="wrapped-card-preview" alt="Your personalized share card" width="2160" height="2700">',
      '<div class="actions">',
      '<button type="button" id="download">Download</button>',
      '<button type="button" id="personal-palette">Change accent</button>',
      '<button type="button" id="post">Share on X</button>',
      '</div>',
      '<div hidden><textarea id="caption"></textarea><button type="button" id="copy">Copy</button></div>'
    ].join('')
  );

  const style=[
    '#studio{position:fixed;inset:0;margin:auto;',
    'width:min(94vw,560px);max-height:94dvh;',
    'box-sizing:border-box;overflow:auto;height:fit-content;max-width:calc(100vw - 24px);',
    'padding:22px 16px 16px;',
    'background:radial-gradient(ellipse at 50% 35%,#202034 0%,#0a0b12 65%);',
    'color:#fff;border:1px solid #ffffff22;',
    'border-radius:18px;text-align:center}',
    '#studio::backdrop{background:#020309dd;backdrop-filter:blur(12px)}',
    '#studio #studio-title{padding:0 32px;margin:0 0 14px;',
    'font-size:clamp(18px,4vw,24px)}',
    '#studio #studio-close{position:absolute;right:12px;top:10px;',
    'width:34px;height:34px;min-width:0;min-height:0;padding:0;border:0;',
    'background:transparent;color:white;font-size:27px;line-height:1}',
    '#studio #status{font-size:12px;color:#a9a9b5;margin:0 0 12px}',
    '#studio #status:empty{display:none}',
    '#studio #wrapped-card-preview{display:block;width:auto;',
    'max-width:100%;height:auto;max-height:min(66dvh,calc(100dvh - 190px));',
    'object-fit:contain;margin:0 auto 14px;',
    'box-shadow:0 12px 50px #0008}',
    '#studio .actions{display:flex;flex-wrap:wrap;',
    'justify-content:center;gap:7px;margin:0}',
    '#studio .actions button{font-size:13px;padding:10px 12px;flex:0 0 auto;min-height:0}',
    '#studio #post{background:#f3f3f5;color:#08090e}',
    '@media(max-width:480px){',
    '#studio{width:94vw;padding:18px 10px 12px}',
    '#studio #wrapped-card-preview{max-height:min(62dvh,calc(100dvh - 190px))}',
    '#studio .actions button{padding:10px 8px;font-size:12px}}'
  ].join('');

  return markup.replace(/<style\b[^>]*id="wrapped-share-layout-v3"[^>]*>[\s\S]*?<\/style>/gi,'')+'<style id="personal-share-final">'+style+'</style>';
}
