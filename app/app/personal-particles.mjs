
import {createParticleTransition,paintParticles} from './particle-transition.mjs';

export function installPersonalTransport(){
  const panel=document.querySelector('#journey');
  const canvas=document.createElement('canvas');
  canvas.id='wrapped-morph';
  canvas.setAttribute('aria-hidden','true');
  panel.append(canvas);
  const ctx=canvas.getContext('2d');
  let token=0, frame=0, transport=null;
  const palette=[[105,72,255],[166,155,255],[65,135,255]];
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
  // Same position, colour, size and opacity as the loading ring drew them.
  function fromRing(points,seconds){
    const w=innerWidth,h=innerHeight,r=Math.min(w*.29,h*.24);
    let k=Math.min(1,seconds/2.8);k=k*k*(3-2*k);
    const rows=new Float32Array(points.length*8);
    for(const [i,p] of points.entries()){
      const a=p.a+(p.outer?1:-1)*seconds*.32;
      const sx=(p.x-.5)*w*.98+w/2,sy=(p.y-.5)*h*.95+h/2-18;
      const x=sx+(w/2+Math.cos(a)*p.r*r-sx)*k,y=sy+(h/2-18+Math.sin(a)*p.r*r-sy)*k;
      const c=palette[p.light>.76?1:p.light>.34?2:0];
      rows.set([x/w,y/h,0,p.size,...c,(.22+p.light*.54)*(.45+.55*k)],i*8);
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
    const intro=from===-1&&points?.length;
    const capacity=intro?(innerWidth<701?7000:11000):(innerWidth<701?4900:8700);
    if(!transport || transport.capacity!==capacity) {
      transport=createParticleTransition({capacity,duration:intro?1900:820});
      let initial=source?.length?source:capture(from);
      if(from===-1&&points?.length){
        transport.place(fromRing(points.slice(0,capacity),angle));
        initial=[];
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
