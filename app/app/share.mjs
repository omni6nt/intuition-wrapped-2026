import { artworkReady, drawIdentity, paintScene } from './motion.mjs';
import { nativeImageShare, shareIntent } from '../prototypes/sharing/share.mjs';
import { edition } from './edition.mjs';
import { safeLink } from './editorial.mjs';

export const formats={square:[1080,1080],portrait:[1080,1920],landscape:[1600,900]};
const dialog=document.querySelector('#shareDialog');
let objectUrl=null, revision=0;

function lines(ctx,text,width,limit=3){
  const result=[];let line='';
  for(const word of text.split(/\s+/)){
    if(line&&ctx.measureText(line+' '+word).width>width){result.push(line);line=word;}
    else line+=(line?' ':'')+word;
  }
  if(line)result.push(line);
  const visible=result.slice(0,limit);
  if(result.length>limit)visible[limit-1]+='…';
  return visible;
}
function render(context,format,includeAddress){
  const [w,h]=formats[format], portrait=format==='portrait', landscape=format==='landscape';
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');
  if(!ctx)throw Error('Canvas is unavailable');
  const warm=!!context.warm;
  const centerX=landscape?w*.74:w*.56;
  const centerY=landscape?h*.49:portrait?h*.58:h*.58;
  const r=portrait?w*.48:landscape?w*.33:w*.44;
  paintScene(ctx,w,h,{mode:context.mode||'eye',warm,centerX,centerY,r,name:context.identity});
  if(context.identity)drawIdentity(ctx,context.identity,centerX-r,centerY-r,r*2,r*2);
  const veil=ctx.createLinearGradient(0,0,landscape?w*.68:0,landscape?0:h*.55);
  veil.addColorStop(0,'#050712f3');veil.addColorStop(.56,'#050712b8');veil.addColorStop(1,'#05071200');ctx.fillStyle=veil;ctx.fillRect(0,0,w,h);
  const bottom=ctx.createLinearGradient(0,h*.62,0,h);bottom.addColorStop(0,'#05071200');bottom.addColorStop(1,'#050712f7');ctx.fillStyle=bottom;ctx.fillRect(0,h*.62,w,h*.38);
  const m=w*.065, max=landscape?w*.53:w*.85;
  ctx.strokeStyle='#aaa7df';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(24,24,w-48,h-48,30);ctx.stroke();
  ctx.fillStyle='#f5f3ef';ctx.textBaseline='top';ctx.textAlign='left';ctx.font='600 '+(w*.023)+'px system-ui';
  ctx.fillText('INTUITION WRAPPED 2026',m,h*.068);
  ctx.font=(landscape?123:portrait?135:112)+'px Bebas, sans-serif';
  const words=lines(ctx,context.title.toUpperCase(),max,3);
  const headingY=h*.142, spacing=landscape?111:portrait?117:103;
  words.forEach((line,i)=>{ctx.fillStyle=i?warm?'#ffd19b':'#b9dcfa':'#f5f3ef';ctx.fillText(line,m,headingY+spacing*i,max);});
  let y=landscape?Math.max(h*.52,headingY+spacing*words.length+15):portrait?h*.74:h*.72;
  ctx.font='600 '+(landscape?32:portrait?38:28)+'px system-ui';
  for(const line of lines(ctx,context.detail,max,landscape?2:3)){ctx.fillStyle='#e4e7f9';ctx.fillText(line,m,y,max);y+=landscape?44:38;}
  ctx.font='500 '+(portrait?29:23)+'px system-ui';ctx.fillStyle='#b9dcfa';
  ctx.fillText(context.note||edition.label,m,h*.89,w*.85);
  ctx.font='500 '+(portrait?25:20)+'px system-ui';ctx.fillStyle='#d7bdf9';
  ctx.fillText(includeAddress&&context.address?context.address:'Independent community retrospective',m,h*.925,w*.85);
  return canvas;
}
const png=canvas=>new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(Error('PNG rendering failed')),'image/png'));
const el=(tag,text)=>Object.assign(document.createElement(tag),text?{textContent:text}:{});
const button=(title,className='button')=>Object.assign(el('button',title),{className,type:'button'});
function choice(title,entries){
  const label=el('label');label.className='field';label.append(el('span',title));const select=el('select');
  for(const [value,caption] of entries)select.append(Object.assign(el('option',caption),{value}));
  label.append(select);return [label,select];
}
function publicLink(){
  if(edition.publicUrl)return safeLink(edition.publicUrl);
  if(location.protocol!=='https:')return null;
  return safeLink(new URL('./',location.href).href);
}
export function openShare(templates){
  const title=Object.assign(el('h2','Download or share'),{id:'shareTitle'});
  const close=button('Close','quiet');close.onclick=()=>dialog.close();
  const [a,template]=choice('Card',templates.map((item,i)=>[i,item.label]));
  const [b,format]=choice('Format',[['square','Square · 1080 × 1080'],['portrait','Portrait · 1080 × 1920'],['landscape','Landscape · 1600 × 900']]);
  const fields=el('div');fields.className='actions';fields.append(a,b);
  const optLabel=el('label',' Include my public wallet address in the image');const opt=el('input');opt.type='checkbox';optLabel.prepend(opt);
  const image=el('img');image.className='preview';image.alt='Share card preview';
  const feedback=el('p');feedback.className='note';feedback.setAttribute('role','status');
  const buttons=el('div');buttons.className='actions share-footer';
  const download=button('Download PNG','button primary'), native=button('Share image'), compose=button('Share to X'), copy=button('Copy link');
  buttons.append(download,native,compose,copy,close);
  dialog.replaceChildren(title,fields,optLabel,image,buttons,feedback);
  if(!dialog.open)dialog.showModal();
  let blob=null;
  function item(){return templates[Number(template.value)];}
  async function preview(){
    const id=++revision;
    download.disabled=native.disabled=true;optLabel.hidden=!item().address;
    feedback.textContent='Preparing PNG';blob=null;
    try{
      await artworkReady(item().mode);await Promise.allSettled([document.fonts.load('100px Bebas'),document.fonts.ready]);
      const result=await png(render(item(),format.value,opt.checked));
      if(id!==revision||!dialog.open)return;
      if(objectUrl)URL.revokeObjectURL(objectUrl);
      blob=result;objectUrl=URL.createObjectURL(blob);image.src=objectUrl;
      image.alt=item().title+' — '+item().detail;
      download.disabled=native.disabled=false;
      feedback.textContent=publicLink()?'Download the image to attach it manually on X.':'Download the image to attach it manually on X. A public site link will be available after publication.';
    }catch(error){if(id===revision)feedback.textContent=error.message||'Image could not be generated.';}
  }
  template.onchange=()=>{opt.checked=false;preview();};format.onchange=opt.onchange=preview;
  download.onclick=()=>{if(!blob)return;const anchor=el('a');anchor.href=objectUrl;anchor.download='intuition-wrapped-2026-'+format.value+'.png';anchor.click();};
  native.onclick=async()=>{if(!blob)return;const result=await nativeImageShare(new File([blob],'intuition-wrapped-2026.png',{type:'image/png'}));
    feedback.textContent={unsupported:'File sharing is unavailable here. Download the PNG and attach it manually.',
      cancelled:'Share cancelled.',failed:'Share failed. The downloaded PNG can be attached manually.',handed_to_share_sheet:'Image passed to the share sheet.'}[result];};
  compose.onclick=()=>{
    const text=item().shareText||item().title+' · Intuition Wrapped 2026';
    const url=publicLink();
    const target=url?shareIntent({text,url}):'https://twitter.com/intent/tweet?'+new URLSearchParams({text});
    window.open(target,'_blank','noopener,noreferrer');
  };
  copy.disabled=!publicLink();
  copy.onclick=async()=>{try{await navigator.clipboard.writeText(publicLink());feedback.textContent='Public link copied.';}
    catch{feedback.textContent='Copy the public site address from the address bar.';}};
  dialog.addEventListener('close',()=>{revision++;if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}},{once:true});
  preview();
}
