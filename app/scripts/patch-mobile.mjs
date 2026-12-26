// Mobile fixes applied to the assembled page:
// 1. landing buttons stay on "Loading…" until their real handlers are attached;
// 2. hidden or covered landing animations stop drawing while the year view is open;
// 3. canvas scaling is restored every frame and lost WebGL canvases are hidden;
// 4. close buttons share one icon size with no hover border, and the share card shows spinning rings while it renders.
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

const polish=`<style>
#gateway .dismiss,#gathering .dismiss,#cy-exit,#cy-close-share,#studio #studio-close,#jexit{font-size:32px!important;line-height:1!important;padding:0!important}
#gateway .dismiss:hover,#gateway .dismiss:focus-visible,#gathering .dismiss:hover,#gathering .dismiss:focus-visible,#cy-exit:hover,#cy-exit:focus-visible,#cy-close-share:hover,#cy-close-share:focus-visible,#studio #studio-close:hover,#studio #studio-close:focus-visible,#jexit:hover,#jexit:focus-visible{background:#302a48!important;border-color:transparent!important;box-shadow:none!important;outline:none!important}
#cy-preview:not([src]){display:none}
.cy-rings{display:none;width:100%;height:min(52dvh,360px);place-items:center}
#cy-preview:not([src]):not([data-failed])+.cy-rings{display:grid}
.cy-rings svg{width:96px;height:96px;fill:none;stroke-linecap:round}
.cy-rings circle{transform-origin:50% 50%;animation:cy-turn 1.6s linear infinite}
.cy-rings circle+circle{animation-direction:reverse;animation-duration:1.2s}
@keyframes cy-turn{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){.cy-rings circle{animation:none}}
</style>`;
const rings='<div class="cy-rings" role="img" aria-label="Preparing your artwork"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" stroke="#f4f1ff" stroke-width="4" stroke-dasharray="190 40 30 17"/><circle cx="50" cy="50" r="32" stroke="#b6aaff" stroke-width="3" stroke-dasharray="120 30 30 21"/></svg></div>';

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
  const preview='<img id="cy-preview" alt="Intuition Wrapped collective share card">';
  html=swap(html,preview,polish+preview+rings);
  const failed="$('cy-card-status').textContent='Artwork could not be generated";
  for(const end of [".';",": '+e.message;"])html=swap(html,failed+end,failed+end+"$('cy-preview').dataset.failed='1';");
  html=swap(html,"preview.removeAttribute('src');card=null;","preview.removeAttribute('src');delete preview.dataset.failed;card=null;");
  return html;
}
