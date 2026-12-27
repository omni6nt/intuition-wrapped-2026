export const palettes=[
 ['Cosmic Violet','#6948ff','#a69bff','#4187ff'],
 ['Azure','#19beff','#8be1ff','#4bffc2'],
 ['Magenta','#cd41ff','#ff55b4','#734bff'],
 ['Silver & Amber','#727783','#f2f2ef','#ffae23'],
];
export const cardSize={width:2160,height:2700};
const base='#07080d',ink='#f5f5f7';

function seeded(seed){
 let n=2166136261;
 for(const c of seed)n=Math.imul(n^c.codePointAt(0),16777619);
 return ()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296;
}
export function shortIdentifier(value=''){
 if(/^0x[0-9a-f]{40}$/i.test(value))return value.slice(0,8)+'…'+value.slice(-4);
 return /^@?[a-z0-9_]{1,15}$/i.test(value)?'@'+value.replace(/^@/,''):'';
}
// Drawn when the browser cannot supply the sculpture, so the card is never left empty.
function paintFallback(c,rng,core,highlight,blue){
 const cx=540,cy=478,inks=[core,highlight,blue];
 for(let i=0;i<15000;i++){
  const ring=i%5, angle=rng()*Math.PI*2, tilt=ring*Math.PI/5;
  let x,y;
  if(i%3===0){const r=112*Math.sqrt(rng());x=Math.cos(angle)*r;y=Math.sin(angle)*r;}
  else{
   const r=292+(rng()+rng()-1)*13, a=Math.cos(angle)*r, b=Math.sin(angle)*r*.36;
   x=a*Math.cos(tilt)-b*Math.sin(tilt);y=a*Math.sin(tilt)+b*Math.cos(tilt);
  }
  c.globalAlpha=.3+rng()*.6;c.fillStyle=inks[i%7===0?1:i%2?0:2];
  const size=.8+rng()*1.7;c.fillRect(cx+x,cy+y,size,size);
 }
 c.globalAlpha=1;
}
export function paintPersonalCard(canvas,profile,snapshot,choice,mark){
 const [name,core,highlight,blue]=palettes[choice]??palettes[0];
 canvas.width=cardSize.width;canvas.height=cardSize.height;
 const c=canvas.getContext('2d'),W=1080,H=1350,rng=seeded(`${profile.id}/${profile.identity}`);
 c.scale(2,2);
 c.fillStyle=base;c.fillRect(0,0,W,H);
 const halo=(x,y,r,color,alpha)=>{
  c.globalAlpha=alpha;
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(0,0,W,H);c.globalAlpha=1;
 };
 halo(570,485,600,core,.29);halo(265,660,540,blue,.22);halo(820,430,395,highlight,.12);
 for(let i=0;i<3250;i++){
  c.globalAlpha=.08+rng()*.36;c.fillStyle=i%3===0?highlight:i%3===1?core:blue;
  const x=rng()*W,y=rng()*H,sz=.24+rng()*1.4;c.fillRect(x,y,sz,sz);
 }
 c.globalAlpha=1;
 const dark=c.createLinearGradient(0,770,0,H);dark.addColorStop(0,base+'00');dark.addColorStop(1,base+'ee');c.fillStyle=dark;c.fillRect(0,770,W,H-770);
 mark(c,0,1030,480,3,.26);
 const text=(val,x,y,size,max,colour=ink,weight=500,align='left')=>{
  const str=String(val);c.textAlign=align;c.fillStyle=colour;
  c.font=`${weight} ${size}px "Space Grotesk", Arial, sans-serif`;
  const width=c.measureText(str).width;
  if(width>max)c.font=`${weight} ${Math.floor(size*max/width)}px "Space Grotesk", Arial, sans-serif`;
  c.fillText(str,x,y);
 };
 text('MY WRAPPED 2026',72,102,31,600,highlight,700);
 text(shortIdentifier(profile.id),1008,102,29,370,ink,500,'right');
 if(snapshot){
  const scale=Math.min(1020/snapshot.width,705/snapshot.height),w=snapshot.width*scale,h=snapshot.height*scale;
  const x=(W-w)/2,y=126+(705-h)/2;
  c.drawImage(snapshot,x,y,w,h);
  const tint=document.createElement('canvas');tint.width=snapshot.width;tint.height=snapshot.height;
  const layer=tint.getContext('2d');layer.drawImage(snapshot,0,0);
  layer.globalCompositeOperation='source-atop';layer.fillStyle=highlight+'70';layer.fillRect(0,0,tint.width,tint.height);
  c.globalAlpha=.38;c.globalCompositeOperation='screen';c.drawImage(tint,x,y,w,h);c.globalCompositeOperation='source-over';c.globalAlpha=1;
 }else paintFallback(c,rng,core,highlight,blue);
 const identity=profile.identity?'The '+profile.identity[0].toUpperCase()+profile.identity.slice(1):'My year on Intuition';
 text(identity,72,940,100,944,ink,700);
 text(profile.line??'',74,986,29,936,'#d0cfda');
 if(profile.secondary)text("Secondary Affinity: The "+profile.secondary,74,1032,30,936,highlight,600); const metrics=profile.metrics.slice(0,3);
 metrics.forEach(([value,label],i)=>{
  const x=74+i*322;text(value,x,1100,60,286,ink,700);text(label,x,1144,26,286,'#d1ccdf');
 });
 if(profile.badges[0])text(profile.badges[0],74,1214,29,920,highlight,700);
 text('INTUITION',74,1280,25,300,highlight,700);
 text(profile.scope??name,1008,1280,22,610,'#d1ccdf',500,'right');
 return canvas;
}

if(typeof window!=='undefined')window.paintWrappedPersonalCard=paintPersonalCard;
