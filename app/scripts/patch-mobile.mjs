// Mobile fixes applied to the assembled page:
// 1. landing buttons stay on "Loading…" until their real handlers are attached;
// 2. hidden or covered landing animations stop drawing while the year view is open;
// 3. canvas scaling is restored every frame and lost WebGL canvases are hidden.
import assert from 'node:assert/strict';

function swap(html,find,replacement){
  assert.equal(html.split(find).length,2,'Mobile patch anchor must appear exactly once: '+find);
  return html.replace(find,()=>replacement);
}

const readiness=`(()=>{
const labels={};
for(const id of ['my','our']){
  const button=document.getElementById(id);
  labels[id]=button.textContent;
  button.textContent='Loading…';button.disabled=true;button.setAttribute('aria-busy','true');
}
window.wrappedReady=id=>{
  const button=document.getElementById(id);
  button.textContent=labels[id];button.disabled=false;button.removeAttribute('aria-busy');
};
addEventListener('load',()=>setTimeout(()=>{
  for(const id of ['my','our']){
    const button=document.getElementById(id);
    if(!button.hasAttribute('aria-busy'))continue;
    button.textContent='Tap to reload';button.disabled=false;button.removeAttribute('aria-busy');
    button.onclick=()=>location.reload();
  }
},8000));
document.addEventListener('webglcontextlost',event=>{event.preventDefault();event.target.style.visibility='hidden';},true);
document.addEventListener('webglcontextrestored',event=>{event.target.style.visibility='';},true);
})();`;

export function patchMobile(html){
  const start=html.indexOf("<script>const panel=document.querySelector('#panel');");
  assert.ok(start>=0,'Placeholder dialog script not found');
  const end=html.indexOf('</script>',start);
  assert.ok(html.slice(start,end).includes('after landing approval'),'Unexpected placeholder script');
  html=html.slice(0,start)+'<script>'+readiness+html.slice(end);

  html=swap(html,'.then(m=>m.installWalletGateway())',".then(m=>m.installWalletGateway()).then(()=>window.wrappedReady('my'))");
  html=swap(html,"err.textContent='Wallet lookup is unavailable. Open the local site over HTTP and retry.';};","err.textContent='Wallet lookup is unavailable. Open the local site over HTTP and retry.';};window.wrappedReady('my');");
  html=swap(html,'open()},true);',"open()},true);window.wrappedReady('our');");

  html=swap(html,"#gathering:not([hidden]),#journey:not([hidden])')){requestAnimationFrame(frame)","#gathering:not([hidden]),#journey:not([hidden]),#collective:not([hidden])')){requestAnimationFrame(frame)");
  html=swap(html,'function draw(ms){let t=reduced?0:ms*.001;x.clearRect',"function draw(ms){if(document.querySelector('#collective:not([hidden])')){requestAnimationFrame(draw);return}let t=reduced?0:ms*.001;x.setTransform(d,0,0,d,0,0);x.clearRect");
  html=swap(html,'ctx.clearRect(0,0,W,H);if(idx===6||prev===6)','ctx.setTransform(D,0,0,D,0,0);ctx.clearRect(0,0,W,H);if(idx===6||prev===6)');
  return html;
}
