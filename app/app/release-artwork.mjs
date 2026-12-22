
const tau=2*Math.PI;
const lerp=(a,b,t)=>a+(b-a)*t;
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const mixProfile=(y, rows)=>{
  let i=0;while(i<rows.length-2&&rows[i+1][0]<y)i++;
  const a=rows[i],b=rows[i+1],t=clamp((y-a[0])/(b[0]-a[0]),0,1);
  return [lerp(a[1],b[1],t),lerp(a[2],b[2],t),lerp(a[3],b[3],t)];
};

// Distinct lofted shell, panel lines, inset optics, jaw segments and connections.
const headSections=[[-.82,.07,.08,.00],[-.72,.37,.24,-.04],[-.5,.51,.4,-.035],[-.20,.56,.46,0],[.11,.55,.43,0],[.31,.46,.38,-.02],[.54,.33,.26,-.035],[.69,.14,.16,.0]];
export function agentParticle(p,t) {
  const [u,v,w,q,r,s]=p,a=u*tau;
  // Two spherical mechanical shells, with recessed panel seams and optical hardware.
  const headY=-.57, bodyY=.32, B=.65,H=.36;
  const turn=.13*Math.sin(t*1.15), c=Math.cos(turn),sn=Math.sin(turn);
  const head=(x,y,z,l)=>[x*c+z*sn,headY+y,z*c-x*sn,l];
  if(q<.56){
    const y=2*v-1, rr=Math.sqrt(Math.max(0,1-y*y));
    const x=rr*Math.cos(a),z=rr*Math.sin(a);
    const seam=Math.min(Math.abs(y-.38),Math.abs(y+.38),Math.abs(Math.sin(a*3))*.6);
    const panel=Math.abs(Math.sin(a*3))>.12&&Math.abs(y)<.37;
    const rad=B-(seam<.025?.028:0)+(s-.5)*.009;
    return [x*rad,bodyY+y*rad,z*rad,seam<.025?.04:panel?.65:.39];
  }
  if(q<.70){
    const y=2*v-1,rr=Math.sqrt(Math.max(0,1-y*y)),x=rr*Math.cos(a),z=rr*Math.sin(a);
    const visor=z>0&&Math.abs(y)<.34&&Math.abs(x)<.84;
    const rad=H-(visor?.027:0)+(s-.5)*.006;
    return head(x*rad,y*rad,z*rad,visor?.015:.66);
  }
  if(q<.81){
    const side=r<.72?-.075:.13, radius=r<.72?.092:.048;
    const ring=radius*(.28+.72*Math.sqrt(v));
    return head(side+Math.cos(a)*ring,-.015+Math.sin(a)*ring,.337+.024*(1-v),v>.73?.98:.84);
  }
  if(q<.91){
    const ring=Math.floor(r*3),rad=.19+ring*.038;
    const x=Math.cos(a)*rad,y=Math.sin(a)*rad;
    return [x,bodyY+y,Math.sqrt(B*B-x*x-y*y)+.006+(w-.5)*.012,ring===1?.92:.22];
  }
  if(q<.96){
    const rad=.19+.035*v;
    return [Math.cos(a)*rad,-.245+(w-.5)*.04,Math.sin(a)*rad,.32];
  }
  const rad=.75+.16*v;
  return [Math.cos(a)*rad, .32+Math.sin(a)*rad*.60,(w-.5)*.15,.22];
}

export function gatewayParticle(p,t){
  const [u,v,w,q,r,s]=p;
  if(q>.74){
    const layer=Math.floor(r*9), z=.9-layer*.19;
    const x=(u-.5)*(.88+layer*.09), y=.69-layer*.070;
    return [x,y+(v-.5)*.024,z+(w-.5)*.022];
  }
  if(q>.64){
    const a=u*tau,radius=.082+.058*v, Pulse=(w+t*.27)%1;
    return [Math.cos(a)*radius*(1+Pulse),-.035+Math.sin(a)*radius,-.86+.17*Pulse];
  }
  const layer=Math.floor(w*7),radius=.59+layer*.035;
  const leg=u<.29||u>.71;
  if(leg){const f=u<.29?u/.29:(1-u)/.29;return [(u<.29?-1:1)*radius+(r-.5)*.030,.69-f*.65,.57-layer*.21+(s-.5)*.026];}
  const a=(u-.29)/.42*Math.PI;
  return [Math.cos(a)*(radius+(v-.5)*.075),-.61*Math.sin(a)+.04+(r-.5)*.030,.57-layer*.21+(s-.5)*.045];
}

export function vaultParticle(p,t){
  const [u,v,w,q,r,s]=p,a=u*tau;
  if(q>.74){
    const branch=Math.floor(r*6),ay=branch*tau/6,y=-.52+v*1.05;
    const radius=.60+.09*Math.cos(y*3.7);
    return [Math.cos(ay)*radius+(s-.5)*.025,y,Math.sin(ay)*radius+(w-.5)*.025];
  }
  if(q>.57){
    const a0=Math.floor(r*12)*tau/12, f=(v+t*.38+s)%1, radius=.71-.62*f;
    return [Math.cos(a0)*radius,-.48+Math.floor(w*5)*.24,Math.sin(a0)*radius];
  }
  const tier=Math.floor(r*5),y=-.48+tier*.24, radius=.31+.08*tier;
  const rail=w>.42?radius:Math.sqrt(v)*radius;
  return [Math.cos(a)*rail+(s-.5)*.014,y+(v-.5)*.03,Math.sin(a)*rail];
}

export function birthdayParticle(p,t,glyph){
  const [u,v,w,q,r,s]=p;
  if(q<.68&&glyph.length){
    const [x,y]=glyph[Math.floor(v*glyph.length)];
    return [x*1.68,y*1.68,(w-.5)*.24];
  }
  const wave=(v+t*.44)%1,a=u*tau+wave*.12;
  const radius=.35+Math.pow(wave,.72)*.84;
  return [Math.cos(a)*radius,Math.sin(a)*radius*.75,(w-.5)*.30+(1-wave)*.27];
}

export function deriveNigeria(feature,count=12000){
  if(feature?.properties?.ADM0_A3!=='NGA'||feature?.geometry?.type!=='MultiPolygon')throw new Error('Expected Natural Earth Nigeria geometry');
  const entire=feature.geometry.coordinates;
  const exterior=entire.flatMap(p=>p[0]);
  const longitudes=exterior.map(p=>p[0]), latitudes=exterior.map(p=>p[1]);
  const x0=Math.min(...longitudes),x1=Math.max(...longitudes),y0=Math.min(...latitudes),y1=Math.max(...latitudes);
  const cos=Math.cos((y0+y1)/2*Math.PI/180),lon=(x0+x1)/2,lat=(y0+y1)/2;
  const scale=1.72/Math.max((x1-x0)*cos,y1-y0);
  const polygons=entire.map(poly=>poly.map(ring=>ring.map(([x,y])=>[(x-lon)*cos*scale,(lat-y)*scale])));
  let state=4491241;
  const next=()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296;
  const inside=(ring,x,y)=>{
    let found=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [a,b]=ring[i],[c,d]=ring[j];
      if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)found=!found;
    }
    return found;
  };
  const coast=[];
  let length=0;
  for(const [ring] of polygons)for(let i=1;i<ring.length;i++){
    const a=ring[i-1],b=ring[i],delta=Math.hypot(a[0]-b[0],a[1]-b[1]);
    if(delta<=0)continue;
    coast.push({a,b,start:length,end:length+delta});length+=delta;
  }
  const band=(x)=>x<-((x1-x0)*cos*scale)/6||x>((x1-x0)*cos*scale)/6?0:1;
  const out=[];
  const edgeCount=Math.floor(count*.13);let s=0;
  for(let i=0;i<edgeCount;i++){
    const pos=(i+.5)*length/edgeCount;
    while(coast[s].end<pos)s++;
    const {a,b,start,end}=coast[s],f=(pos-start)/(end-start);
    const x=lerp(a[0],b[0],f),y=lerp(a[1],b[1],f);
    out.push([x,y,(next()-.5)*.017,band(x),1]);
  }
  for(let attempt=0;out.length<count&&attempt<count*35;attempt++){
    const x=(next()-.5)*(x1-x0)*cos*scale,y=(next()-.5)*(y1-y0)*scale;
    if(polygons.some(([ring,...holes])=>inside(ring,x,y)&&!holes.some(h=>inside(h,x,y))))out.push([x,y,(next()-.5)*.050,band(x),0]);
  }
  if(out.length!==count)throw new Error('Insufficient points from Nigeria geometry');
  return out;
}

