
/**
 * Fixed-capacity particle transport. Endpoint coordinates are normalized to the
 * viewport. Each row holds x, y, depth, size, red, green, blue, opacity.
 */
export const stride = 8;
const clamp = n => Math.max(0, Math.min(1, n));
const ease = t => t * t * (3 - 2 * t);

function spatialKey(x, y) {
  const px = Math.round(clamp(x) * 1023), py = Math.round(clamp(y) * 1023);
  let key = 0;
  for (let bit = 0; bit < 10; bit++) {
    key |= ((px >> bit) & 1) << (bit * 2);
    key |= ((py >> bit) & 1) << (bit * 2 + 1);
  }
  return key;
}

function ordered(data) {
  const keys = new Uint32Array(data.length / stride);
  const ids = Array.from(keys, (_, i) => {
    keys[i] = spatialKey(data[i * stride], data[i * stride + 1]);
    return i;
  });
  return ids.sort((a,b) => keys[a] - keys[b] || a - b);
}

export function makeAmbient(capacity) {
  const points = new Float32Array(capacity * stride);
  for (let i=0; i<capacity; i++) {
    const t = i * stride, r = i * 0.61803398875 % 1;
    points.set([r, i * 0.7548776662 % 1, 0.12, 0.6, 115, 135, 205, 0.14], t);
  }
  return points;
}

function normalize(rows, capacity, ambient) {
  if (rows.length % stride !== 0) throw new TypeError('Malformed particle data');
  const count = rows.length / stride;
  const output = new Float32Array(capacity * stride);
  const ids = ordered(rows);
  const picked = Math.min(capacity,count);
  for (let i=0; i<picked; i++) {
    const source = ids[Math.floor(i * count / picked)] * stride;
    const base = i * stride;
    for (let field=0; field<stride; field++) output[base+field] = rows[source+field];
  }
  if(picked<capacity) output.set(ambient.subarray(picked * stride), picked * stride);
  return output;
}

export function createParticleTransition({capacity, duration=640}) {
  if (!Number.isInteger(capacity) || capacity < 1 || !Number.isFinite(duration) || duration < 1) {
    throw new RangeError('Invalid particle transition parameters');
  }
  const ambient = makeAmbient(capacity);
  let from = ambient.slice(), target = ambient.slice();
  const current = ambient.slice();
  let started = null;
  function sample(now) {
    if (started === null) return current;
    const u = clamp((now-started)/duration), mix=ease(u), arc=Math.sin(u*Math.PI);
    for (let p=0;p<current.length;p+=stride) {
      const dx=target[p]-from[p],dy=target[p+1]-from[p+1];
      const bend = arc * (0.18 + (p/stride%11)*0.014);
      current[p] = from[p]+dx*mix-dy*bend;
      current[p+1] = from[p+1]+dy*mix+dx*bend;
      for(let field=2;field<stride;field++) current[p+field]=from[p+field]+(target[p+field]-from[p+field])*mix;
    }
    if (u === 1) { current.set(target); started=null; }
    return current;
  }
  function place(rows) {
    current.set(normalize(rows,capacity,ambient));
    started=null;
  }
  function retarget(rows,now,{instant=false}={}) {
    if (instant) { place(rows); return; }
    sample(now);
    from=current.slice();
    const next=normalize(rows,capacity,ambient), a=ordered(from), b=ordered(next);
    for(let i=0;i<a.length;i++) {
      const j=b[i]*stride;
      target.set(next.subarray(j,j+stride),a[i]*stride);
    }
    started=now;
  }
  return {capacity, place, sample, retarget, active:()=>started!==null};
}

const cssColorCache = new Map();
function rgb(value) {
  if (cssColorCache.has(value)) return cssColorCache.get(value);
  let r = null;
  if (typeof value==='string' && /^#[0-9a-f]{3}$|^#[0-9a-f]{6}$/i.test(value)) {
    const hex=value.length===4?[...value.slice(1)].map(x=>x+x).join(''):value.slice(1);
    r=[0,2,4].map(i=>Number.parseInt(hex.slice(i,i+2),16));
  } else if (typeof value==='string' && /^rgba?\(/.test(value)) {
    r=(value.match(/[0-9.]+/g)||[]).map(Number);
  } else if (typeof value==='string') {
    r=({white:[255,255,255],black:[0,0,0],transparent:[0,0,0,0]})[value]??null;
  }
  if (cssColorCache.size>1200) cssColorCache.clear();
  cssColorCache.set(value,r);
  return r;
}

/** Collect the actual projected dot batches of a Canvas renderer without drawing. */
export function captureCanvasParticles(context,width,height,render,{limit=56000}={}) {
  if (!width || !height) return new Float32Array();
  const buffer=[];
  let path=[];
  const style={fillStyle:context.fillStyle,globalAlpha:1,globalCompositeOperation:'source-over'};
  const stack=[];
  const capture = (coords, color) => {
    if (!color) return;
    for(const [x,y,w,h] of coords) {
      if (buffer.length>=limit*stride) break;
      if (!Number.isFinite(x+y+w+h)||w<0.12||h<0.12||w>12||h>12) continue;
      if(x < -30||x>width+30||y < -30||y>height+30) continue;
      const a=(color[3]??1)*style.globalAlpha;
      if(a<=0.03) continue;
      buffer.push(x/width,y/height,0,(w+h)/2,color[0],color[1],color[2],a);
    }
  };
  const proxy = new Proxy(context,{
    get(target,key) {
      if(key in style) return style[key];
      if(key==='beginPath') return ()=>{path=[];};
      if(key==='rect') return (...args)=>{path.push(args);};
      if(key==='fill') return ()=>capture(path,rgb(style.fillStyle));
      if(key==='fillRect') return (...args)=>capture([args],rgb(style.fillStyle));
      if(key==='save') return ()=>stack.push({...style});
      if(key==='restore') return ()=>{if(stack.length)Object.assign(style,stack.pop());};
      const value=target[key];
      if(typeof value!=='function')return value;
      return ['createRadialGradient','createLinearGradient','measureText'].includes(key)
        ? value.bind(target) : ()=>{};
    },
    set(target,key,value) {style[key]=value;return true;}
  });
  render(proxy);
  return Float32Array.from(buffer);
}

export function paintParticles(ctx, dots, width, height) {
  const buckets=new Map();
  for(let p=0;p<dots.length;p+=stride) {
    const alpha=Math.round(clamp(dots[p+7])*10);
    if(!alpha) continue;
    const r=Math.min(15,Math.round(dots[p+4]/17)),g=Math.min(15,Math.round(dots[p+5]/17)),b=Math.min(15,Math.round(dots[p+6]/17));
    const key=(r<<12)|(g<<8)|(b<<4)|alpha;
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(p);
  }
  ctx.save();
  for(const [key,points] of buckets) {
    ctx.fillStyle='rgb('+(((key>>12)&15)*17)+','+(((key>>8)&15)*17)+','+(((key>>4)&15)*17)+')';
    ctx.globalAlpha=(key&15)/10;
    ctx.beginPath();
    for(const p of points) {
      const scale=1+0.12*dots[p+2], size=Math.max(0.55,dots[p+3]*scale);
      ctx.rect(dots[p]*width,dots[p+1]*height,size,size);
    }
    ctx.fill();
  }
  ctx.restore();
}
