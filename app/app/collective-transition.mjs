
import {createParticleTransition,captureCanvasParticles,paintParticles} from './particle-transition.mjs';

export function createFilmTransport(context,render,width,height){
  let current=-1, lastPhase=0, lastTime=0, engine=null;
  const capture=(scene,phase,time,settled=false)=>captureCanvasParticles(context,width,height,
    proxy=>render(proxy,scene,phase,time,settled));
  function draw(scene,phase,time,now,reduced,seed){
    if(reduced){render(context,scene,phase,time,true);return;}
    if(scene!==current){
      const previous=current;
      if(!engine)engine=createParticleTransition({capacity:width<701?7800:14800,duration:550});
      if(!engine.active()){
        const source=previous<0?seed: capture(previous,Math.max(lastPhase,.64),lastTime,true);
        if(source?.length)engine.place(source);
      }
      current=scene;
      const target=capture(scene,Math.max(phase,.68),time,true);
      if(target.length)engine.retarget(target,now);
      else {render(context,scene,phase,time,false);lastPhase=phase;lastTime=time;return;}
    }
    if(engine.active()){
      const samples=engine.sample(now);
      if(engine.active()){
        // Text and logo layers may update independently. Only actual particle
        // positions are transported through this fixed buffer during the handoff.
        paintParticles(context,samples,width,height);
        lastPhase=phase;lastTime=time;return;
      }
    }
    render(context,scene,phase,time,false,true);
    lastPhase=phase;lastTime=time;
  }
  function snapshot(now){
    if(current<0)return null;
    if(engine?.active())return engine.sample(now).slice();
    return capture(current,Math.max(lastPhase,.64),lastTime,true);
  }
  return {draw,snapshot,reset:()=>{current=-1;engine=null;},active:()=>engine?.active()??false};
}
