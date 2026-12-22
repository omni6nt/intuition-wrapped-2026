const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = n => Math.min(1, Math.max(0, n));
const smooth = n => { const t = clamp(n); return t * t * (3 - 2 * t); };
const night = '#050712';
const ice = '#b9dcfa';
const violet = '#ae92fa';
const gold = '#ffba74';

function random(seed) {
  return () => { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed / 4294967296; };
}
const next = random(2026);
const stars = Array.from({ length: 330 }, () => [next(), next(), next(), next()]);
const art = new Image();
art.src = new URL('../creative/references/01-canonical-emblem.png', import.meta.url).href;
const panelBoards={
  personal:new URL('../creative/references/04-my-wrapped-journey.png',import.meta.url),
  collective:new URL('../creative/references/05-a-year-of-intuition.png',import.meta.url),
};
// Art-only regions that exclude the reference panels' sample numbers and UI labels.
const panels={
  atom:['personal',945,93,190,239],
  wave:['personal',555,389,192,236],
  bond:['personal',1016,388,121,236],
  path:['personal',1362,389,151,237],
  build:['collective',1098,108,218,302],
  worlds:['collective',1534,107,216,302],
  memories:['collective',1089,465,217,293],
};
const panelImages=new Map();
const panelTextures=new Map();
function chapterTexture(mode){
  if(panelTextures.has(mode))return panelTextures.get(mode);
  const detail=panels[mode];
  if(!detail)return null;
  const [group,x,y,w,h]=detail;
  if(!panelImages.has(group)){
    const picture=new Image();
    picture.src=panelBoards[group].href;
    panelImages.set(group,picture);
  }
  const image=panelImages.get(group);
  if(!image.naturalWidth)return null;
  const surface=document.createElement('canvas');
  surface.width=w;surface.height=h;
  const ctx=surface.getContext('2d');
  if(!ctx)return null;
  ctx.drawImage(image,x,y,w,h,0,0,w,h);
  ctx.globalCompositeOperation='destination-in';
  for(const [edgeX,edgeY] of [[w,0],[0,h]]){
    const mask=ctx.createLinearGradient(0,0,edgeX,edgeY);
    mask.addColorStop(0,'transparent');mask.addColorStop(.14,'white');
    mask.addColorStop(.86,'white');mask.addColorStop(1,'transparent');
    ctx.fillStyle=mask;ctx.fillRect(0,0,w,h);
  }
  panelTextures.set(mode,surface);
  return surface;
}
let featheredEye;
function eyeTexture(){
  if(featheredEye||!art.naturalWidth)return featheredEye;
  const surface=document.createElement('canvas');
  surface.width=1070;surface.height=850;
  const ctx=surface.getContext('2d');
  if(!ctx)return null;
  ctx.drawImage(art,0,110,1070,850,0,0,1070,850);
  ctx.globalCompositeOperation='destination-in';
  for(const [x,y] of [[1070,0],[0,850]]){
    const mask=ctx.createLinearGradient(0,0,x,y);
    mask.addColorStop(0,'transparent');mask.addColorStop(.045,'white');
    mask.addColorStop(.94,'white');mask.addColorStop(1,'transparent');
    ctx.fillStyle=mask;ctx.fillRect(0,0,1070,850);
  }
  featheredEye=surface;
  return surface;
}
const identityArt = new Image();
identityArt.src = new URL('../creative/references/06-twelve-archetypes.png', import.meta.url).href;
const identityNames = ['Architect','Oracle','Believer','Sentinel','Pioneer','Explorer','Connector','Signal','Chronicler','Catalyst','Visionary','Ascendant'];
const xCrops = [[88,316],[442,316],[787,315],[1131,319]];
const yCrops = [[12,268],[336,246],[635,272]];
export function drawIdentity(ctx, name, x, y, width, height) {
  const index = identityNames.indexOf(name);
  if (index < 0 || !identityArt.naturalWidth) return false;
  const [sx, sw] = xCrops[index % 4];
  const [sy, sh] = yCrops[Math.floor(index / 4)];
  const scale = Math.min(width / sw, height / sh);
  ctx.drawImage(identityArt, sx, sy, sw, sh, x + (width - sw * scale) / 2, y + (height - sh * scale) / 2, sw * scale, sh * scale);
  return true;
}
export async function artworkReady(mode) {
  const images=[art,identityArt];
  if(panels[mode]){
    chapterTexture(mode);
    images.push(panelImages.get(panels[mode][0]));
  }
  await Promise.allSettled(images.map(image=>image.decode()));
}

function trace(ctx, points, color, width = 1, alpha = 1) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.globalAlpha = alpha;
  ctx.beginPath();
  points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.stroke(); ctx.globalAlpha = 1;
}
function pearl(ctx, x, y, r, color, alpha = 1) {
  ctx.globalAlpha = alpha;
  const bloom = ctx.createRadialGradient(x,y,0,x,y,r*4);
  bloom.addColorStop(0,'#ffffff'); bloom.addColorStop(.24,color); bloom.addColorStop(1,color+'00');
  ctx.fillStyle = bloom; ctx.fillRect(x-r*4,y-r*4,r*8,r*8);
  ctx.globalAlpha = 1;
}
function ellipse(ctx, x, y, rx, ry, angle, color, alpha=.5) {
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,TAU);ctx.strokeStyle=color;ctx.lineWidth=.8;ctx.globalAlpha=alpha;ctx.stroke();ctx.globalAlpha=1;
}
function pupil(ctx, r, amount, flow) {
  const aperture = r*.39;
  ctx.globalAlpha = amount;
  ctx.fillStyle = '#03050f';
  ctx.beginPath();ctx.arc(0,0,aperture*.79,0,TAU);ctx.fill();
  const iris = ctx.createLinearGradient(-r,-r,r,r);
  iris.addColorStop(0,violet);iris.addColorStop(.43,ice);iris.addColorStop(1,violet);
  ctx.strokeStyle=iris;ctx.shadowBlur=14;ctx.shadowColor='#9cbbff';ctx.lineWidth=r*.065;
  ctx.beginPath();ctx.arc(0,0,aperture*.91,0,TAU);ctx.stroke();
  ctx.lineWidth=r*.018;
  for(const [start,end] of [[-2.74,-1.03],[-.91,.97],[1.05,1.31],[1.40,3.0],[3.12,3.38]]){
    ctx.beginPath();ctx.arc(0,0,aperture*1.13,start,end);ctx.stroke();
  }
  ctx.shadowBlur=0;ctx.globalAlpha=1;
  for(let i=0;i<22;i++){
    const a=i*TAU/22;
    pearl(ctx,Math.cos(a)*aperture*.92,Math.sin(a)*aperture*.92,r*.006,ice,amount*(.45+.45*Math.sin(flow*2+i)**2));
  }
}
function constellation(ctx, r, t, color, mode, amount) {
  const points=stars.slice(0,20).map(([a,b,c,d],i)=>{
    const spin=i*2.4+t*.25;
    if(mode==='orbit') return [Math.cos(spin)*r*(.18+a*.71),Math.sin(spin)*r*(.13+b*.45),c];
    return [(a-.5)*r*1.75+(Math.sin(t+d*10)*r*.035),(b-.5)*r*(mode==='horizon'?.60:1.04),c];
  });
  for(let i=0;i<points.length;i++){
    const [x,y,z]=points[i];
    for(let j=i+1;j<points.length;j++){
      const [xx,yy]=points[j];const gap=Math.hypot(x-xx,y-yy);
      if(gap<r*.43)trace(ctx,[[x,y],[xx,yy]],i%3?color:violet,1,amount*(.48-gap/r));
    }
    pearl(ctx,x,y,r*(.007+.010*z),i%7===0?gold:color,amount);
  }
}
function drawEye(ctx, r, t, warm, phase) {
  const assembly=smooth((phase-.7)/1.2), ring=smooth((phase-1.65)/.58), lids=smooth((phase-2.7)/1.15);
  if(phase<2.7){
    pearl(ctx,0,0,4,'#dfff65',1-ring);
    if(assembly>0)constellation(ctx,r,t,ice,'orbit',assembly*(1-lids));
  }
  const texture=eyeTexture();
  if(lids>0 && texture){
    ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=lids*.93;
    ctx.drawImage(texture,-r*1.035,-r*.69,r*2,r*1.59);
    ctx.restore();
  }
  if(ring>0&&lids<.98)pupil(ctx,r,ring*(1-lids),t);
  if(lids<=0)return;
  for(let k=0;k<15;k++){
    const flow = t*.72+k*.67;
    const upper=k%2 ? -1 : 1;
    const points = Array.from({length:45},(_,i)=>{
      const u=i/44, bow=Math.sin(Math.PI*u)**.88;
      return [(u-.5)*r*1.89,upper*r*bow*(.43+.009*k)+r*bow*(Math.sin(u*TAU*2+flow)*.027+Math.cos(u*TAU*4-flow)*.012)];
    });
    trace(ctx,points,k%5===0&&warm?gold:k%3?ice:violet,k%6===0?2:1,lids*(k%6===0?.68:.22));
    if(k%2===0){const p=points[Math.floor(((t*.11+k*.173)%1)*(points.length-1))];pearl(ctx,...p,r*.010,k%6?ice:gold,lids);}
  }
  for(let i=0;i<4;i++){
    const a=t*.22+i*1.75, rx=r*(.87+i*.035), ry=r*(.25+i*.041), tilt=i%2?.29:-.34;
    ctx.save();ctx.beginPath();ctx.rect(-r*2,-r*2,r*4,r*4);ctx.arc(0,0,r*.315,0,TAU);ctx.clip('evenodd');
    ellipse(ctx,0,0,rx,ry,tilt,warm&&i%2?gold:ice,lids*.42);
    const x=Math.cos(a)*rx,y=Math.sin(a)*ry;
    pearl(ctx,x*Math.cos(tilt)-y*Math.sin(tilt),x*Math.sin(tilt)+y*Math.cos(tilt),r*.012,i%2?gold:violet,lids);ctx.restore();
  }
}
function drawMotif(ctx,r,t,mode,warm,name) {
  const color=warm?gold:ice;
  if(mode==='identity'&&drawIdentity(ctx,name,-r,-r,r*2,r*2))return;
  if(mode==='wave'||mode==='path'){
    for(let k=0;k<18;k++){
      const points=Array.from({length:65},(_,i)=>{
        const u=i/64, v=(u-.5)*2;
        return mode==='wave'? [v*r,Math.sin(v*4+t*.6+k*.08)*r*.26+v*r*-.15+(k-9)*r*.017] :
          [Math.sin(v*4+t*.35+k*.055)*r*.37+v*r*.37,v*r*.58+(k-9)*r*.009];
      });
      trace(ctx,points,k%3?color:violet,k%5?1:2,k%5?.22:.8);
      if(k%4===0)pearl(ctx,...points[8+k*3],r*.019,color,.85);
    }
    return;
  }
  if(mode==='build'||mode==='memories'){
    for(let k=0;k<5;k++){
      const x=(k-2)*r*.27,y=r*(.45-k*.15);const height=r*(mode==='build'?.44+k*.07:.30);
      const shape=[[x-r*.09,y],[x-r*.09,y-height],[x+r*.1,y-height-r*.10],[x+r*.1,y-r*.10],[x-r*.09,y]];
      const gradient=ctx.createLinearGradient(x,y-height,x,y);gradient.addColorStop(0,color+'77');gradient.addColorStop(1,violet+'15');
      ctx.beginPath();shape.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.fillStyle=gradient;ctx.fill();
      trace(ctx,shape,color,1.6,.83);pearl(ctx,x+r*.1,y-height-r*.10,r*.014,color,.72);
    }
    ellipse(ctx,0,r*.36,r*.83,r*.22,-.29,gold,.85);
    return;
  }
  if(mode==='language'||mode==='worlds'){
    const nodes=[[-.46,.2],[.08,-.36],[.48,.26]];
    trace(ctx,[...nodes,nodes[0]].map(([x,y])=>[x*r,y*r]),color,1.5,.7);
    nodes.forEach(([x,y],i)=>{
      const nr=r*(.19+i*.023);
      for(let k=0;k<4;k++)ellipse(ctx,x*r,y*r,nr,nr*(1-k*.18),t*.15+k*.5,color,.5);
      if(mode==='language'){ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff4e8';ctx.font='600 '+(r*.115)+'px system-ui';ctx.fillText(['gTRUST','3,3','👁'][i],x*r,y*r);}
      else pearl(ctx,x*r,y*r,nr*.39,i%2?violet:color,.8);
    });
    return;
  }
  if(mode==='network')return constellation(ctx,r,t,color,'net',.92);
  if(mode==='horizon'){
    const sky=ctx.createRadialGradient(0,r*.49,0,0,r*.49,r*.66);
    sky.addColorStop(0,'#fff2bd');sky.addColorStop(.12,gold);sky.addColorStop(1,'#ff942800');
    ctx.fillStyle=sky;ctx.fillRect(-r,r*.02,r*2,r*.7);
    ctx.beginPath();ctx.ellipse(0,r*1.3,r*1.45,r*.8,0,0,TAU);ctx.fillStyle='#090d20';ctx.fill();ctx.strokeStyle=color;ctx.stroke();
    constellation(ctx,r,t,color,'horizon',.7);
    return;
  }
  const rings= mode==='bond'?4:3;
  for(let i=0;i<rings;i++)ellipse(ctx,0,0,r*(.36+i*.12),r*(mode==='bond'?.35+i*.12:.15+i*.04),t*.18+i*.8,i%2?violet:color,.84);
  pearl(ctx,0,0,r*.083,color,.9);
  for(let j=0;j<10;j++){
    const a=t*.2+j*TAU/10; pearl(ctx,Math.cos(a)*r*.56,Math.sin(a)*r*.37,r*.014,color,.74);
  }
}
export function paintScene(ctx,width,height,{mode='eye',warm=false,name='',time=0,phase=6,centerX=width*.71,centerY=height*.49,r=Math.min(width*.44,height*.61)}={}){
  ctx.fillStyle=night;ctx.fillRect(0,0,width,height);
  const glow=ctx.createRadialGradient(centerX,centerY,0,centerX,centerY,r*1.3);
  glow.addColorStop(0,warm?'#362036':'#1c1942');glow.addColorStop(1,night);
  ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);
  for(let i=0;i<(width<700?175:330);i++){
    const [a,b,c,d]=stars[i];ctx.globalAlpha=(.21+c*.52)*(.72+.28*Math.sin(time+d*8)**2);
    ctx.fillStyle=i%13===0?gold:ice;ctx.fillRect(a*width,b*height,.45+c*1.6,.45+c*1.6);
  }
  ctx.globalAlpha=1;ctx.save();ctx.translate(centerX,centerY);
  if(mode==='eye'){
    drawEye(ctx,r,time,warm,phase);
    if(warm){
      for(let i=0;i<5;i++){
        const a=time*.23+i*1.31, rx=r*(.54+i*.11), ry=r*(.17+i*.04), tilt=.65-i*.28;
        ellipse(ctx,0,r*.11,rx,ry,tilt,gold,.48);
        const x=Math.cos(a)*rx,y=Math.sin(a)*ry;
        pearl(ctx,x*Math.cos(tilt)-y*Math.sin(tilt),r*.11+x*Math.sin(tilt)+y*Math.cos(tilt),r*.024,gold,.83);
      }
    }
  }
  else {
    const layer=chapterTexture(mode);
    if(layer){
      ctx.save();
      const h=r*1.65, w=h*layer.width/layer.height;
      ctx.globalCompositeOperation='screen';ctx.globalAlpha=.68;
      ctx.drawImage(layer,-w*.45,-h*.46,w,h);
      ctx.restore();
    }
    drawMotif(ctx,r,time,mode,warm,name);
  }
  ctx.restore();
}
export function createMotion(canvas, stage) {
  const ctx=canvas.getContext('2d');
  if(!ctx)return {scene(){},enable(){},opening(){},stop(){}};
  let enabled=true,frame=0,last=0,intro=null,scene={mode:'eye'},x=0,y=0,r=0,px=0,py=0,needsSnap=true;
  function redraw(now){
    const bounds=stage.getBoundingClientRect(), width=bounds.width, viewport=Math.min(bounds.height,innerHeight);
    const height=Math.min(bounds.height,Math.max(viewport,innerHeight)+40);
    const small=width<=760, dpr=Math.min(devicePixelRatio||1,small?1.25:1.6);
    const phase=intro===null?6:(now-intro)/1000;
    const settle=intro===null?1:smooth((phase-4.65)/1.35);
    const targetX=mix(width*.5,width*(small?.5:.70),settle);
    const targetY=mix(viewport*.43,small?Math.min(viewport*.34,width*.36+64):viewport*.46,settle);
    const targetR=Math.min(width*(small?.51:.30),viewport*(small?.37:.54))*(scene.mode==='eye'?1:.85)*mix(.86,1,settle);
    if(needsSnap||!enabled||intro!==null){x=targetX;y=targetY;r=targetR;needsSnap=false;}
    else {x=mix(x,targetX,.055);y=mix(y,targetY,.055);r=mix(r,targetR,.06);}
    const dw=Math.round(width*dpr),dh=Math.round(height*dpr);
    if(canvas.width!==dw||canvas.height!==dh){canvas.width=dw;canvas.height=dh;canvas.style.height=height+'px';}
    ctx.setTransform(dpr,0,0,dpr,0,0);
    paintScene(ctx,width,height,{...scene,time:enabled?now*.00045:0,phase,centerX:x+px,centerY:y+py,r});
  }
  function loop(now){frame=0;if(!enabled||document.hidden)return;if(now-last>=29){redraw(now);last=now;}frame=requestAnimationFrame(loop);}
  function refresh(){if(!document.hidden)redraw(performance.now());if(enabled&&!document.hidden&&!frame)frame=requestAnimationFrame(loop);}
  function visibility(){if(document.hidden&&frame){cancelAnimationFrame(frame);frame=0;}refresh();}
  const pointer=event=>{if(event.pointerType==='mouse'&&enabled){px=(event.clientX/innerWidth-.5)*13;py=(event.clientY/innerHeight-.5)*8;}};
  document.addEventListener('visibilitychange',visibility);
  addEventListener('resize',refresh);stage.addEventListener('pointermove',pointer,{passive:true});
  artworkReady().then(refresh);refresh();
  return{
    scene(next){
      scene=next;
      if(panels[next.mode]){
        chapterTexture(next.mode);
        const image=panelImages.get(panels[next.mode][0]);
        if(!image.complete)image.addEventListener('load',refresh,{once:true});
      }
      refresh();
    },
    enable(value){enabled=value;if(!value){px=0;py=0;if(frame){ cancelAnimationFrame(frame);frame=0;}}refresh();},
    opening(start){intro=start;needsSnap=true;refresh();},
    stop(){if(frame)cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',visibility);removeEventListener('resize',refresh);stage.removeEventListener('pointermove',pointer);}
  };
}
