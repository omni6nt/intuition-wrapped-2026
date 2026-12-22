
import assert from 'node:assert/strict';
const ids=['opening-2026','portal-commons','cohort-one','season-two','security-review','trustbonding-v102','builder-spotlight','semantic-delegation','immunefi','football-onchain','agent-reputation','8004scan','iid','diligence','creator-recognition','invitation','multivault-v110','mainnet-anniversary','stable-v2','naija-vibes','beta-iteration','atlas-mapping','finale'];
export const freezeIds=new Set([ids[0],ids[2],ids[3],ids[4],ids[5],ids[6],ids[7],ids[8],ids[18]]);
const chapterIds=['genesis','knowledge','conviction','year-in-motion','expansion','humanity','legacy'];
const strip=(content,from,to,replacement)=>{
 const a=content.indexOf(from),b=content.indexOf(to,a+from.length);
 assert.ok(a>=0&&b>a,'Missing collective source range '+from);
 return content.slice(0,a)+replacement+content.slice(b);
};
const patch=(s,a,b)=>{
 assert.ok(s.includes(a),'Missing collective source anchor '+a.slice(0,100));
 return s.replace(a,b);
};

export function montageFrom(source){
 const literal=source.match(/const montage=(\[\[.*?\]\]);/s)?.[1];
 assert.ok(literal,'V47 montage not found');
 const rows=JSON.parse(literal);
 assert.equal(rows.length,ids.length,'V47 montage length changed');
 return rows.map((row,i)=>({id:ids[i],date:row[0],headline:i===6?'Meet the builders.':row[1],copy:i===6?'Intuition Box spotlighted five projects bringing the knowledge graph into real-world applications.':row[2],assets:row[3],renderer:row[4],duration:row[5],source:row[6],frozen:freezeIds.has(ids[i])}));
}

export function patchCollective(input,assetData,publicUrl,approved) {
 let s=input;
 const baseline=montageFrom(s);
 s=patch(s,"c=$('cy-art'),ctx=c.getContext('2d'),TAU", "c=$('cy-art'),realCtx=c.getContext('2d');let ctx=realCtx;const TAU");
 const film=baseline.map(m=>[m.date,m.headline,m.copy,m.assets,m.renderer,m.duration,m.source,m.id]);
 const patchFilm=(id,attrs)=>Object.assign(film[ids.indexOf(id)],attrs);
 patchFilm('8004scan',{2:'Intuition announced plans to add 8004scan agent and reputation data to the graph.',3:[]});
 patchFilm('creator-recognition',{4:'creators'});
 patchFilm('beta-iteration',{2:'Taste Journey and public profiles reached beta users. Earlier updates added Up Next and Discover filters.',3:['flagship-beta-feature'],4:'beta'});
 patchFilm('atlas-mapping',{2:'Atlas contributors mapped skills and relationships ahead of the planned DAO platform.',3:[]});
 // The baseline contains actual V47 copy, assets and renderer names. Use IDs
 // for dispatch and leave the approved text and settled renderer bodies intact.
 s=s.replace(/const montage=\[\[.*?\]\];/s,()=> 'const montage='+JSON.stringify(film)+';');
 s=patch(s,"if(m[1]==='The graph leaves the lab'){","if(m[7]==='builder-spotlight'){");
 s=patch(s,"if(m[1]==='Nine teams. One graph.'){","if(m[7]==='cohort-one'){");
 s=patch(s,"$('cy-title').textContent=m[1]==='The graph leaves the lab'?'Meet the builders.':m[1];$('cy-note').textContent=m[1]==='The graph leaves the lab'?'Intuition Box spotlighted five projects bringing the knowledge graph into real-world applications.':m[2];","$('cy-title').textContent=m[1];$('cy-note').textContent=m[2];root.dataset.scene=m[7];");
 s=patch(s,"function chronicle(age,t){let i=0,phase=age;while(i<montage.length-1&&phase>=montage[i][5]){phase-=montage[i][5];i++;}if(reduce){i=montage.length-1;phase=2;}","function drawFilmScene(i,phase,t,forceSettled=false,snapFormation=false){");
 s=patch(s,"let enter=reduce?1:ease(phase/.32),exit=reduce||last?0:ease((phase-end+.28)/.28),vis=enter*(1-exit)","let enter=reduce||forceSettled?1:ease(phase/.32),exit=reduce||last||forceSettled?0:ease((phase-end+.28)/.28),vis=enter*(1-exit)");
 s=patch(s,"if(i!==memoryIndex){memoryIndex=i;", "visual.style.visibility='visible';if(i!==memoryIndex){memoryIndex=i;");
 s=patch(s,"morph=reduce?1:ease(phase/.48)","morph=1");
 s=patch(s,"if(m[4]==='trophy'){","if(window.renderV47ReleaseArtwork?.({scene:m[7],ctx,box,phase,t,P,filmGlyph,assets:releaseData,images:imgs,reduce:reduce||forceSettled}))return;\nif(m[4]==='trophy'){");
 // Refine the existing swept-casting fallback with measured base proportions and sculpted relief.
 s=patch(s,'relief=globe?land(Math.atan2(nz,nx)*180/Math.PI,-Math.asin(v)*180/Math.PI)*.016:0;',
   'relief=globe?land(Math.atan2(nz,nx)*180/Math.PI,-Math.asin(v)*180/Math.PI)*.016+.0028*Math.sin(a*2.6+v*24)*Math.cos(v*40):0;');
 s=patch(s,'sphere(side*.225,-.40,turn*.38,.061,.077,.064,1800); sphere(side*.225,-.41,turn*.38+.057,.019,.022,.025,250);',
   'sphere(side*.225,-.40,turn*.38,.057,.078,.061,1800); sphere(side*.220,-.413,turn*.38+.053,.026,.043,.022,580); sphere(side*.217,-.407,turn*.38+.073,.013,.019,.012,220);');
 s=patch(s,'for(let arm of [-1,1])sphere(side*.27,-.76,turn*.38+arm*.04,.031,.047,.029,350);',
   'for(let arm of [-1,1]){const z=turn*.38+arm*.04;sweep(v=>[side*(.276-.034*v),-.72-.07*v,z+.02*v,.027-.014*v,.017],400);for(let digit=0;digit<3;digit++)sweep(v=>[side*(.252-.026*v+digit*.014),-.771-.024*v,z+digit*.009+.013*v,.007-.002*v,.008],100);}');
 s=patch(s,'r=.225+.105*Math.pow(v,.8)+.009*Math.cos(a*6)*(1-v)','r=.229+.114*Math.pow(v,.8)+.009*Math.cos(a*6)*(1-v)');
 s=patch(s,'r=.33*Math.sqrt((j+.5)/1400)','r=.343*Math.sqrt((j+.5)/1400)');
 s=patch(s,"function set(k){",[
   "let filmTransport=null, filmSize='',lastChapterDots=null,chapterOrigin=null,chapterSerial=0;",
   "const stableChapters="+JSON.stringify(chapterIds)+";",
   "function chronicle(age,t){",
   " let i=0,phase=Math.max(0,age);",
   " while(i<montage.length-1&&phase>=montage[i][5]){phase-=montage[i][5];i++;}",
   " const override=reviewFilm;",
   " if(override){i=override[0];phase=override[1];}",
   " if(!window.makeV47FilmTransport){drawFilmScene(i,phase,t);return;}",
   " if(filmSize!==W+'x'+H||!filmTransport){",
   "  filmSize=W+'x'+H;",
   "  filmTransport=window.makeV47FilmTransport(realCtx,(target,index,p,time,force,snap)=>{",
   "   ctx=target;try{drawFilmScene(index,p,time,force,snap);}finally{ctx=realCtx;}",
   "  },W,H);",
   " }",
   " filmTransport.draw(i,phase,t,performance.now(),reduce||!!override,chapterOrigin);",
   " if(filmTransport.active()){$('chron-visual').style.visibility='hidden';}",
   " root.dataset.morph=filmTransport.active()?'active':'settled';",
   "}",
   "let reviewFilm=null;",
   "function set(k){last=0; if(!root.hidden&&lastChapterDots){chapterOrigin=lastChapterDots.slice();if(idx===3&&k!==3){const outgoing=filmTransport?.snapshot(performance.now());if(outgoing?.length)chapterOrigin.set(outgoing.subarray(0,chapterOrigin.length));}}chapterSerial++;reviewFilm=null;if(k!==3)filmTransport?.reset();root.dataset.chapterId=stableChapters[k];delete root.dataset.scene; if(reduce&&!root.hidden){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);}"
 ].join('\n'));
 s=patch(s,"let t=reduce?0:ms*.001,age=reduce?8:(ms-start)/1000,mix=ease((ms-transition)/1600);",
   "let t=reduce?0:ms*.001,age=reduce&&idx!==3?12:(ms-start)/1000,mix=reduce?1:ease((ms-transition)/1000);");
 s=patch(s,'if(root.hidden)return;let t=','if(root.hidden)return;const interval=reduce?65:W<701?38:28;if(last&&ms-last<interval){frame=requestAnimationFrame(draw);return;}let t=');
 s=patch(s,'last=ms;frame=requestAnimationFrame(draw)}','last=ms;if(!reduce||idx===3&&!reviewFilm)frame=requestAnimationFrame(draw)}');
 s=patch(s,"ctx.setTransform(D,0,0,D,0,0)}resize();","ctx.setTransform(D,0,0,D,0,0);if(last&&reduce&&!root.hidden){cancelAnimationFrame(frame);last=0;frame=requestAnimationFrame(draw);}}resize();");
 s=patch(s,'let imgs=visual.querySelectorAll','if(!forceSettled)vis=1;let imgs=visual.querySelectorAll');
 const begin="let count=idx===6?(W<701?16000:26000):(W<701?8500:18000);";
 const pos=s.indexOf(begin),tail=s.indexOf("ctx.globalAlpha=1;if(idx===0",pos);
 assert.ok(pos>=0&&tail>pos,'Missing collective chapter draw range');
 s=s.slice(0,pos)+[
   "const capacity=W<701?16000:26000, count=idx===6?capacity:(W<701?8500:18000);",
   "if(!lastChapterDots||lastChapterDots.length!==capacity*8){lastChapterDots=new Float32Array(capacity*8);chapterOrigin=null;}",
   "for(let j=0;j<3;j++){",
   " let pigment=color(t,j),channels=pigment.match(/[0-9]+/g).map(Number);",
   " ctx.fillStyle=pigment;ctx.globalAlpha=.18;ctx.beginPath();",
   " for(let i=j;i<stars.length;i+=3){let [a,b,d,e]=stars[i],x=(a+.012*Math.sin(t*.3+e*TAU))*W,y=(b+.016*Math.cos(t*.2+d*TAU))*H;ctx.rect(x,y,.6+d*1.2,.6+d*1.2)}ctx.fill();",
   " ctx.globalAlpha=idx===3?.20:.75;ctx.beginPath();",
   " for(let i=j;i<capacity;i+=3){",
   "  if(i>=count&&mix>=1){lastChapterDots[i*8+7]=0;continue;}",
   "  const p=P[i],v=idx===6?legacyPoint(p,t,age):shape(idx,p,t,age),q=i*8, shown=i<count;",
   "  const a=shown?project(v,idx):[p[0]*W,p[1]*H], opacity=shown?(idx===3?.20:.75):.032;",
   "  let size=.45+p[7]*.95,x=a[0]+Math.sin(t*1.2+p[6]*TAU)*.8,y=a[1],alpha=opacity;",
   "  if(mix<1&&chapterOrigin){",
   "   const visible=chapterOrigin[q+7]>.012;",
   "   const sx=visible?chapterOrigin[q]*W:p[0]*W,sy=visible?chapterOrigin[q+1]*H:p[1]*H;",
   "   x=sx+(x-sx)*mix;y=sy+(y-sy)*mix;size=(visible?chapterOrigin[q+3]:.75)*(1-mix)+size*mix;",
   "   alpha=(visible?chapterOrigin[q+7]:.032)*(1-mix)+alpha*mix;",
   "  }",
   "  lastChapterDots[q]=x/W; lastChapterDots[q+1]=y/H; lastChapterDots[q+2]=v[2]; lastChapterDots[q+3]=size; lastChapterDots[q+4]=channels[0]; lastChapterDots[q+5]=channels[1]; lastChapterDots[q+6]=channels[2]; lastChapterDots[q+7]=alpha;",
   "  if(mix<1&&chapterOrigin){if(shown)ctx.rect(x,y,size,size);else if(alpha>.08)ctx.rect(x,y,size*alpha,size*alpha);}",
   "  else if(shown)ctx.rect(x,y,size,size);",
   " }ctx.fill();",
   "}",
   ""
 ].join('\n')+s.slice(tail);
 s=patch(s,"function open(){root.hidden=false;idx=prev=0;","function open(){root.hidden=false;document.querySelector('main').inert=true;$('skip').inert=true;idx=prev=0;lastChapterDots=null;chapterOrigin=null;");
 s=patch(s,"function close(){root.hidden=true;cancelAnimationFrame(frame);$('our').focus()}","function close(){root.hidden=true;document.querySelector('main').inert=false;$('skip').inert=false;cancelAnimationFrame(frame);$('our').focus()}");
 const parent="const CY_DATA=";
 s=patch(s,parent,"const releaseData="+JSON.stringify(assetData)+";\n"+parent);
 s=patch(s,'memoryAssets["8004scan-icon"]=', "memoryAssets['flagship-beta-feature']=releaseData.betaPreview;\n"+'memoryAssets["8004scan-icon"]=');
 s=patch(s,"function share(){if(!dialog.open)dialog.showModal();try{","function share(next=false){if(!dialog.open)dialog.showModal();if(card&&!next)return;try{");
 if(approved){
   s=strip(s,'const humanPeople=','let humanFit=',approved.humanity);
   const oldColor=s.match(/function color\(t,j\)\{.*?\}function layout\(/s)?.[0];
   assert.ok(oldColor);
   const collectible=oldColor.replace('function color','function collectibleColor').replace('function layout(','');
   s=s.replace(oldColor,()=>collectible+'function color(t,j){return `rgb(${palettes[0][j].join(\',\')})`}function layout(');
   const a=s.indexOf('function share(next='), b=s.indexOf('let another=',a);
   assert.ok(a>=0&&b>a);
   let share=s.slice(a,b).replace(/\bcolor\(/g,'collectibleColor(');
   share=patch(share,'x.fillRect(0,850,1080,500);','x.fillRect(0,850,1080,500);\nfragmentEdgeMark(x,0,1030,480,3,.26);');
   s=s.slice(0,a)+approved.watermark+share+s.slice(b);
 }
 s=patch(s,"const FRAGMENTS_PUBLIC_URL='';",'const FRAGMENTS_PUBLIC_URL='+JSON.stringify(publicUrl)+';');
 s=patch(s,"FRAGMENTS_PUBLIC_URL||(/^https?:$/.test(location.protocol)?location.origin+location.pathname:'')","FRAGMENTS_PUBLIC_URL");
 s=s.replace(/\.onclick=share(?=[;}])/g,'.onclick=()=>share(true)');
 s=s.replace(/\.onclick=\(\)=>share\(\)(?=[;}])/g,'.onclick=()=>share(true)');
 s=patch(s,"$('cy-close-share').onclick=()=>dialog.close();",[
  "$('cy-close-share').onclick=()=>{dialog.close();$('cy-next').focus();};",
  "if(location.pathname.endsWith('/collective-preview.html')||new URLSearchParams(location.search).has('collective'))queueMicrotask(open);",
  "if(/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname)&&new URLSearchParams(location.search).has('review')){",
  " window.wrappedReview={chapters:stableChapters,scenes:montage.map((row,index)=>({id:row[7],index,title:row[1],duration:row[5]})),chapter(index){if(root.hidden)open();set(index);},",
  "  film(index,phase=.9){if(idx!==3||root.hidden){if(root.hidden)open();set(3);}reviewFilm=[index,phase];last=0;cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);},",
  "  thawFilm(index=0){if(idx!==3||root.hidden){if(root.hidden)open();set(3);}reviewFilm=null;start=performance.now()-montage.slice(0,index).reduce((n,m)=>n+m[5]*1000,0);filmTransport?.reset();},",
  "  share:()=>share(), active:()=>filmTransport?.active()??false};",
  "}",
 ].join('\n'));
 return {script:s,baseline,film};
}

