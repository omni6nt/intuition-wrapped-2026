
import { createFilmTransport } from './collective-transition.mjs';
import './personal-card.mjs';
import './soundtrack.mjs';
import { agentParticle,gatewayParticle,vaultParticle,birthdayParticle } from './release-artwork.mjs';
if(typeof window!=='undefined')window.makeV47FilmTransport=createFilmTransport;

const tau=2*Math.PI;
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
// Positions digitized from the observed wide Atlas screenshot, no user identity
// or edge relationship is inferred from the pictured network.
const atlasNodes=[
 [-.86,-.17,-.23, .033],[-.50,-.57,.12,.052],[-.12,-.60,.10,.051],[.28,-.62,-.04,.053],
 [-.33,-.23,-.2,.046],[-.54,.04,.07,.063],[.45,-.21,.30,.087],[.35,.17,.17,.065],
 [-.35,.37,-.14,.050],[.01,.41,.13,.045],[1.08,.16,-.22,.035],[.51,.76,-.13,.044]
];
const atlasEdges=[[0,6],[1,2],[1,3],[1,4],[1,5],[1,6],[1,7],[1,9],[2,3],[2,5],[2,6],[2,7],[2,8],[2,9],[3,6],[3,7],[3,8],[3,9],[4,7],[4,8],[5,6],[5,7],[5,8],[5,9],[6,7],[6,8],[6,10],[7,8],[7,9],[7,11],[8,9]];
function perspective(v,angle){
  const [x,y,z]=v, c=Math.cos(angle),s=Math.sin(angle), xx=x*c+z*s, depth=z*c-x*s;
  const scale=3.8/(3.8-depth);
  return [xx*scale,y*scale,depth];
}
function palette(key){
  return {
    agent:['#69a4cf','#9cbbe1','#e2f6ff','#a9e8ff'],
    gateway:['#6948ff','#a69bff','#4187ff','#e2f6ff'],
    vault:['#4b96c6','#72c3e5','#b5dcf1','#eef4fc'],
    anniversary:['#9a6c31','#e1a852','#ffdca4','#fff1cf'],
    audit:['#504393','#806cce','#b6a2ef','#e4ddfa'],
    atlas:['#4f6bba','#8399ce','#afcafe','#deecff']
  }[key];
}
function plot(ctx,box,P,get,colours,angle,scale=1) {
  const U=Math.min(box.width/2.48,box.height/2.20)*scale,cx=box.left+box.width/2,cy=box.top+box.height/2;
  const count=box.width<440?7300:13750;
  const size=Math.max(.60,U*.0072);
  const batches=colours.map(()=>[]);
  for(let i=0;i<count;i++){
    const p=P[i],v=get(p,i);
    if(!v)continue;
    const [x,y,z]=perspective(v,angle);
    const index=Math.floor(clamp((v[3]??p[6])*.71+z*.20+.13,0,.999)*colours.length);
    const d=size*(.53+.62*p[7]+z*.20);
    batches[index].push(cx+x*U,cy+y*U,d);
  }
  for(let i=0;i<batches.length;i++){
    const a=batches[i];
    ctx.fillStyle=colours[i];ctx.globalAlpha=.72+.21*i/(batches.length-1);ctx.beginPath();
    for(let k=0;k<a.length;k+=3)ctx.rect(a[k],a[k+1],a[k+2],a[k+2]);
    ctx.fill();
  }
  return {U,cx,cy};
}

function atlasParticle(p,t){
  const [u,v,w,q,r]=p;
  const a=u*tau, i=Math.floor(r*atlasNodes.length);
  if(q>.43){
    const [x,y,z,size]=atlasNodes[i];
    const radius=size*(v>.76?.99:Math.sqrt(v));
    return [x+Math.cos(a)*radius,y+Math.sin(a)*radius,z+(w-.5)*.085,v>.76?.96:.42];
  }
  const [j,k]=atlasEdges[Math.floor(r*atlasEdges.length)],a0=atlasNodes[j],b0=atlasNodes[k];
  const pulse=(v+t*(q<.08?.48:.095))%1, f=q<.08?pulse:v;
  return [a0[0]+(b0[0]-a0[0])*f,a0[1]+(b0[1]-a0[1])*f+.029*Math.sin(Math.PI*f),a0[2]+(b0[2]-a0[2])*f,q<.08?.95:.22];
}

function auditParticle(p,t,mark){
  const [u,v,w,q,r,s]=p;
  if(q>.64&&mark.length){
    const row=mark[Math.floor(u*mark.length)];
    const scan=Math.max(0,1-Math.abs(row[0]-Math.sin(t*1.6))/.24);
    return [row[0]*.87,row[1]*.87-.32,(w-.5)*.12,.56+.35*scan];
  }
  const row=Math.floor(r*5),y=.03+row*.14;
  const rail=(u-.5)*(1.48-row*.10),z=(w-.5)*.68;
  if(q>.46)return [rail,y+(v-.5)*.04,z,.64];
  const sample=(u+t*.35+s)%1,edge=(r>.5?1:-1)*(v*.85+.04);
  return [sample*1.46-.73,y+.024*Math.sin(sample*5),edge*.52,.18];
}

function drawBadges(ctx,box,images,phase,reduced) {
  const U=Math.min(box.width/2.82,box.height/2.32),cx=box.left+box.width/2,cy=box.top+box.height/2;
  const z=reduced?0:Math.sin(phase*.73)*.13;
  ctx.fillStyle='#a996ef';ctx.globalAlpha=.42;ctx.beginPath();
  for(let j=0;j<images.length;j++){
    const i=j%4,row=j<4?-1:1,x=(i-1.5)*.63,y=row*.37;
    const p=perspective([x,y,j%2?.17:-.08],z),diameter=.44*U;
    const left=cx+p[0]*U-box.left,top=cy+p[1]*U-box.top;
    Object.assign(images[j].style,{position:'absolute',left:left+'px',top:top+'px',width:diameter+'px',height:diameter+'px',borderRadius:'50%',objectFit:'cover',opacity:'1',transform:'translate(-50%,-50%)',maxWidth:'none',maxHeight:'none'});
    for(let k=0;k<26;k++){
      const a=k*tau/26+(reduced?0:phase*.25);
      ctx.rect(box.left+left+diameter*.60*Math.cos(a),box.top+top+diameter*.60*Math.sin(a),.88,.88);
    }
  }
  ctx.fill();
}

export function renderV47ReleaseArtwork({scene,ctx,box,phase,t,P,filmGlyph,assets,images,reduce}) {
  const angle=reduce?0:Math.sin(phase*.9)*.13;
  const now=reduce?0:phase;
  let render=null;
  if(scene==='agent-reputation') render=()=>plot(ctx,box,P,p=>agentParticle(p,now),palette('agent'),angle,1.05);
  if(scene==='invitation') render=()=>plot(ctx,box,P,p=>gatewayParticle(p,now),palette('gateway'),angle);
  if(scene==='multivault-v110') render=()=>plot(ctx,box,P,p=>vaultParticle(p,now),palette('vault'),angle);
  if(scene==='mainnet-anniversary') render=()=>plot(ctx,box,P,p=>birthdayParticle(p,now,filmGlyph('1')),palette('anniversary'),angle,1.1);
  if(scene==='atlas-mapping') render=()=>plot(ctx,box,P,p=>atlasParticle(p,now),palette('atlas'),reduce?0:Math.sin(phase*.92)*.24,1.03+(reduce?0:.09*Math.sin(phase*.92)));
  if(scene==='diligence'&&assets.auditMark?.length) render=()=>plot(ctx,box,P,p=>auditParticle(p,now,assets.auditMark),palette('audit'),angle);
  if(scene==='creator-recognition') render=()=>drawBadges(ctx,box,images,now,reduce);
  if(scene==='beta-iteration'){
    render=()=>{
      plot(ctx,box,P,p=>gatewayParticle(p,now),palette('gateway'),angle,.95);
      const im=images[0];
      if(im)Object.assign(im.style,{position:'absolute',left:'50%',top:'47%',width:Math.min(box.width*.65,box.height*.92)+'px',height:'auto',maxWidth:'none',maxHeight:'none',borderRadius:'8px',objectFit:'contain',opacity:'1',transform:'translate(-50%,-50%)'});
    };
  }
  if(scene==='naija-vibes'&&assets.nigeria?.length) render=()=>{
    const U=Math.min(box.width/2.11,box.height/2.1),cx=box.left+box.width/2,cy=box.top+box.height/2;
    for(let band=0;band<2;band++){
      ctx.fillStyle=band?'#f5faf6':'#008753';ctx.globalAlpha=.94;ctx.beginPath();
      for(let j=0;j<assets.nigeria.length;j+=(box.width<440?2:1)){
        const [x,y,z,b,edge]=assets.nigeria[j];if(b!==band)continue;
        const d=Math.max(.68,U*(edge?.0081:.0061));
        ctx.rect(cx+x*U,cy+y*U+z*U*.14*Math.sin(now),d,d);
      }
      ctx.fill();
    }
  };
  if(scene==='8004scan'&&assets.brandLeft?.length&&assets.brandRight?.length)render=()=>{
    const U=Math.min(box.width/3.35,box.height/2.25),cx=box.left+box.width/2,cy=box.top+box.height/2;
    for(const [side,mark,ink,name] of [[-1,assets.brandLeft,'#f2f2ef','Intuition'],[1,assets.brandRight,'#9b7cec','8004scan']]){
      ctx.fillStyle=ink;ctx.globalAlpha=.94;ctx.beginPath();
      const count=box.width<440?4100:7900;
      for(let i=0;i<count;i++){
        const p=P[i],v=mark[Math.floor(p[0]*mark.length)];
        const [x,y,z]=perspective([v[0]*.70,v[1]*.70,(p[1]-.5)*.21],side*angle);
        const d=Math.max(.59,U*.009)*(1+z*.15);
        ctx.rect(cx+U*(x+side*.86),cy+U*y,d,d);
      }
      ctx.fill();
      ctx.font='500 '+Math.max(10,U*.11)+'px Space Grotesk';ctx.textAlign='center';ctx.fillText(name,cx+side*U*.86,cy+U*.78);
    }
    ctx.fillStyle='#c1b9f7';ctx.globalAlpha=.72;ctx.beginPath();
    for(let k=0;k<90;k++){
      const u=(k/90+now*.65)%1;
      ctx.rect(cx+(u-.5)*.39*U,cy+Math.sin(u*Math.PI)*U*.05,Math.max(.7,U*.009),Math.max(.7,U*.009));
    }
    ctx.fill();
  };
  if(!render)return false;
  ctx.save();ctx.beginPath();ctx.rect(box.left,box.top,box.width,box.height);ctx.clip();
  render();ctx.restore();return true;
}
if(typeof window!=='undefined')window.renderV47ReleaseArtwork=renderV47ReleaseArtwork;

