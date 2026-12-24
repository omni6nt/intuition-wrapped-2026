
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderV47ReleaseArtwork} from '../app/release-runtime.mjs';
import {readFile} from 'node:fs/promises';
import {createParticleTransition,captureCanvasParticles,stride} from '../app/particle-transition.mjs';
import {deriveNigeria,agentParticle,gatewayParticle,vaultParticle} from '../app/release-artwork.mjs';
import {choosePersona,adaptWalletJourney} from '../app/wallet-journey.mjs';

const dot=(x,y,alpha=.6)=>[x,y,0,1,130,180,220,alpha];
const points=(...rows)=>Float32Array.from(rows.flat());
test('fixed capacity, exact first frame, deterministic interrupted transport and reversal',()=>{
  const a=createParticleTransition({capacity:5,duration:800});
  const b=createParticleTransition({capacity:5,duration:800});
  for(const t of [a,b]){
    t.place(points(dot(.3,.2),dot(.7,.8)));
    const before=t.sample(0).slice();
    t.retarget(points(dot(.8,.3),dot(.1,.9),dot(.6,.6)),0);
    assert.deepEqual(t.sample(0),before);
    const moving=t.sample(360).slice();
    assert.notDeepEqual(moving,before);
    t.retarget(points(dot(.3,.2),dot(.7,.8)),360);
    assert.deepEqual(t.sample(360),moving);
  }
  assert.deepEqual(a.sample(720),b.sample(720));
  assert.equal(a.sample(1400).length,5*stride);
  assert.equal(a.active(),false);
  assert.ok(a.sample(1500).every(Number.isFinite));
  assert.equal([...a.sample(1500)].filter((_,i)=>i%stride===7).filter(n=>n>.5).length,2);
});
test('reduced motion places the endpoint without arming a clock',()=>{
 const t=createParticleTransition({capacity:4});
 t.retarget(points(dot(.25,.5)),12,{instant:true});
 assert.equal(t.active(),false);
 assert.equal(t.sample(22)[0],.25);
});
test('Canvas particle capture preserves position, hue and opacity and skips background rectangles',()=>{
 const rows=captureCanvasParticles({fillStyle:'#fff'},300,150,ctx=>{
   ctx.fillStyle='#8060ff';ctx.globalAlpha=.5;ctx.beginPath();ctx.rect(60,30,2,2);ctx.fill();
   ctx.fillRect(0,0,300,150);
 });
 assert.equal(rows.length,stride);
 assert.ok(Math.abs(rows[0]-.2)<.00001);
 assert.deepEqual([...rows.slice(4)],[128,96,255,.5]);
});
test('Nigeria samples the authentic MultiPolygon with determinate green-white-green boundaries',async()=>{
 const f=JSON.parse(await readFile(new URL('../../assets/original/nigeria-natural-earth.geojson',import.meta.url),'utf8'));
 const a=deriveNigeria(f,700),b=deriveNigeria(f,700);
 assert.deepEqual(a,b);
 assert.equal(a.length,700);
 const extent=Math.max(...a.filter(p=>p[4]).map(p=>Math.abs(p[0])));
 for(const [x,,,band] of a){
   if(Math.abs(x)>extent*.36)assert.equal(band,0);
   if(Math.abs(x)<extent*.30)assert.equal(band,1);
 }
 assert.ok(a.filter(r=>r[4]).length>70);
});
test('new artwork returns finite 3D targets across representative samples',()=>{
 for(let i=0;i<120;i++){
  const n=(i+.5)/120, a=[n,(n*1.73)%1,(n*2.43)%1,(n*6.89)%1,(n*4.62)%1,(n*7.13)%1];
  for(const render of [agentParticle,gatewayParticle,vaultParticle])assert.ok(render(a,1.4).every(Number.isFinite));
 }
});
test('identity uses observed evidence, and sparse inputs avoid invented archetypes',()=>{
 assert.equal(choosePersona({transactions:0}),null);
 assert.equal(choosePersona({transactions:1}),null);
 assert.equal(choosePersona({originalPosts:4}),'Signal');
 assert.equal(choosePersona({atoms:22,transactions:33}), 'Architect');
 assert.equal(choosePersona({triples:32}), 'Weaver');
 assert.equal(choosePersona({activeDays:70,transactions:80}), 'Eternal');
});
test('wallet narrative omits unobserved zeroes and incomplete bonding rewards',()=>{
 const example={status:'observed',coverage:'partial',cutoff:'2026-12-17T00:00:00Z',wallet:{
   wallet:'0x'+'1'.repeat(40),indexedStreamsExhausted:false,streams:{atoms:{status:'failed'},triples:{status:'exhausted'},deposits:{status:'failed'},redemptions:{status:'exhausted'}},
   metrics:{atomsCreated:0,triplesCreated:2,uniqueTerms:2,uniqueIndexedTransactions:2,netDepositBaseUnits:'0',redemptionAssetsBaseUnits:'0',activity:{activeDays:1,streak:1,months:{'2026-01':2}},firstObserved:{timestamp:'2026-01-02T01:00:00Z'}}},
   bondClaims:{events:1,baseUnits:'1500000000000000000'}};
 const out=adaptWalletJourney(example);
 assert.ok(!out.slides[1][3].some(([,label])=>label==='Atoms created'));
 assert.ok(!out.slides.flatMap(slide=>slide[3]).some(([v,label])=>v==='1.5 TRUST'||/paid|reward/i.test(label)));
 assert.ok(!out.slides[3][3].some(([,label])=>/deposit/i.test(label)));
 assert.equal(out.profile.id,example.wallet.wallet);
 assert.equal(adaptWalletJourney({...example,status:'empty_in_scope'}),null);
});

test('custom film painters generate finite projected particles in both motion modes',()=>{
 const P=Array.from({length:13750},(_,i)=>Array.from({length:8},(_,j)=>((i+.5)*(0.271828+j*.137197))%1));
 const box={width:420,height:470,left:2,top:0};
 for(const scene of ['invitation','multivault-v110','diligence','agent-reputation','mainnet-anniversary','atlas-mapping','beta-iteration']){
  for(const reduce of [false,true]){
   let count=0;
   const ctx={save(){},restore(){},beginPath(){},clip(){},fill(){},rect(...row){assert.ok(row.every(Number.isFinite),scene);count++;}};
   renderV47ReleaseArtwork({scene,ctx,box,phase:1.2,t:1.5,P,filmGlyph:()=>[[.1,.1]],assets:{auditMark:[[0,0],[.2,.2]]},images:[],reduce});
   assert.ok(count>2000,scene);
  }
 }
});
