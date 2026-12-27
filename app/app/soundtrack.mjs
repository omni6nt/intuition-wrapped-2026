if(typeof document!=='undefined'){
const toggle=document.querySelector('#sound-toggle');
if(toggle){
  // An <audio> element leaves a gap each time it restarts. Web Audio repeats a
  // section to the exact sample. The file is blended so these two points match.
  const loopStart=3.436553,loopEnd=52.720091;
  const url=new URL('../audio/intuition_soundtrack.mp3',import.meta.url);
  let context=null,ready=null;
  let playing=false,pending=false,pausedByUser=false;
  try{pausedByUser=localStorage.getItem('wrapped-sound')==='off';}catch{}
  const paint=()=>{
    toggle.dataset.playing=String(playing);
    toggle.dataset.pending=String(pending);
    toggle.setAttribute('aria-pressed',String(playing));
    toggle.title=pending?'Starting background soundtrack':playing?'Turn background sound off':'Turn background sound on';
    toggle.setAttribute('aria-label',pending?'Starting background soundtrack':playing?'Turn background sound off':'Turn background sound on');
  };
  async function load(){
    const response=await fetch(url);
    if(!response.ok)throw new Error('Soundtrack unavailable');
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=await context.decodeAudioData(await response.arrayBuffer());
    source.loop=true;source.loopStart=loopStart;source.loopEnd=loopEnd;
    gain.gain.value=.18;
    source.connect(gain).connect(context.destination);
    source.start();
  }
  async function start(){
    if(playing||pending)return;
    pending=true;paint();
    try{
      context||=new (window.AudioContext||window.webkitAudioContext)();
      // Resume inside the tap itself, before any waiting.
      const resumed=context.resume();
      ready||=load().catch(error=>{ready=null;throw error;});
      await Promise.all([resumed,ready]);
      playing=true;pausedByUser=false;try{localStorage.setItem('wrapped-sound','on');}catch{}
    }
    catch{playing=false;}
    finally{pending=false;paint();}
  }
  function stop(){
    pausedByUser=true;void context?.suspend();playing=false;pending=false;try{localStorage.setItem('wrapped-sound','off');}catch{}paint();
  }
  toggle.addEventListener('click',()=>playing?stop():start());
  document.addEventListener('click',event=>{
    if(event.target instanceof Element&&event.target.closest('#sound-toggle'))return;
    if(!pausedByUser&&!playing)void start();
  },{capture:true});
  paint();
}
}
