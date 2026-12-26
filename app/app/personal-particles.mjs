
import {createParticleTransition,paintParticles} from './particle-transition.mjs';

export function installPersonalTransport(){
  const panel=document.querySelector('#journey');
  const canvas=document.createElement('canvas');
  canvas.id='wrapped-morph';
  canvas.setAttribute('aria-hidden','true');
  panel.append(canvas);
  const ctx=canvas.getContext('2d');
  let token=0, frame=0, transport=null;
  const palette=[[99,109,237],[177,166,255],[123,196,247]];
  function capture(index){
    const render=window.wrappedTargets?.[index===6?5:index];
    try{return render?.()??[];}catch{return [];}
  }
  function fromPairs(pairs) {
    const rows=new Float32Array(pairs.length*8);
    for(const [i,pair] of pairs.entries()){
      const [x,y]=pair;
      const c=palette[i%3];
      rows.set([x,y,0,0.70+i%9*.093,...c,0.45+i%7*.065],i*8);
    }
    return rows;
  }
  function reset(){
    token++;cancelAnimationFrame(frame);
    panel.classList.remove('morphing');
    canvas.style.display='none';
    transport=null;
  }
  function paint(clock){
    const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,w<701?1.15:1.45);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    paintParticles(ctx,transport.sample(clock),w,h);
  }
  window.wrappedCapture=capture;
  window.wrappedCancel=reset;
  window.wrappedMorph=(from,to,points,angle,source)=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches||!ctx)return;
    cancelAnimationFrame(frame);
    const id=++token, born=performance.now();
    const capacity=innerWidth<701?4900:8700;
    if(!transport || transport.capacity!==capacity) {
      transport=createParticleTransition({capacity,duration:820});
      let initial=source?.length?source:capture(from);
      if(from===-1&&points?.length){
        const w=innerWidth,h=innerHeight,r=Math.min(w*.29,h*.24);
        initial=points.slice(0,capacity).map(p=>[(w/2+Math.cos(p.a+(p.outer?1:-1)*angle*.32)*p.r*r)/w,(h/2-18+Math.sin(p.a+(p.outer?1:-1)*angle*.32)*p.r*r)/h]);
      }
      if(initial.length)transport.place(fromPairs(initial));
    }
    panel.classList.add('morphing');
    canvas.style.display='block';
    let hasTarget=false;
    function tick(now){
      if(id!==token||panel.hidden)return;
      if(!hasTarget){
        const target=capture(to);
        if(target.length){transport.retarget(fromPairs(target),now);hasTarget=true;}
        else if(now-born>3500){reset();return;}
      }
      paint(now);
      if(hasTarget&&!transport.active()) {reset();return;}
      frame=requestAnimationFrame(tick);
    }
    tick(born);
  };
}
