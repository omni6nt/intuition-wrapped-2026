if(typeof document!=='undefined'){
const toggle=document.querySelector('#sound-toggle');
if(toggle){
  const audio=new Audio(new URL('../audio/intuition_cosmic_funk_loop.wav',import.meta.url));
  audio.loop=true;
  audio.preload='none';
  audio.volume=.12;
  let playing=false,pending=false,pausedByUser=false;
  try{pausedByUser=localStorage.getItem('wrapped-sound')==='off';}catch{}
  const paint=()=>{
    toggle.dataset.playing=String(playing);
    toggle.dataset.pending=String(pending);
    toggle.setAttribute('aria-pressed',String(playing));
    toggle.title=pending?'Starting background soundtrack':playing?'Turn background sound off':'Turn background sound on';
    toggle.setAttribute('aria-label',pending?'Starting background soundtrack':playing?'Turn background sound off':'Turn background sound on');
  };
  async function start(){
    if(playing||pending)return;
    pending=true;paint();
    try{await audio.play();playing=true;pausedByUser=false;try{localStorage.setItem('wrapped-sound','on');}catch{}}
    catch{playing=false;}
    finally{pending=false;paint();}
  }
  function stop(){
    pausedByUser=true;audio.pause();playing=false;pending=false;try{localStorage.setItem('wrapped-sound','off');}catch{}paint();
  }
  toggle.addEventListener('click',()=>playing?stop():start());
  document.addEventListener('click',event=>{
    if(event.target instanceof Element&&event.target.closest('#sound-toggle'))return;
    if(!pausedByUser&&!playing)void start();
  },{capture:true});
  paint();
}
}
