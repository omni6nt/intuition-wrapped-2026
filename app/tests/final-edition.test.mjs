import test from 'node:test';
import assert from 'node:assert/strict';
import {edition} from '../app/edition.mjs';
import {collect,december,post} from '../scripts/final-figures.mjs';
import {finalFigures,markDraft,patchFinalFigures} from '../scripts/final-edition.mjs';

const cutoff=edition.cutoff,after=Date.parse(cutoff)+1;
const saved={cutoff,...december,atoms:105000};
const source="[104621,'New indexed atoms'],[226349,'New indexed triples'],[3480,'Contributing wallets'],[710,'Unique predicates']]] [[27.16,'WTRUST locked at cutoff','M'],[48.07,'TRUST claimed','M'],]] 'Through 19 Dec 2026 · UTC'";
test('the final edition cannot be built early or without its figures',()=>{
 assert.throws(()=>finalFigures({saved,cutoff,now:after-2}),/not ended yet/);
 assert.throws(()=>finalFigures({saved:null,cutoff,now:after}),/figures are missing/);
 assert.throws(()=>finalFigures({saved:{...saved,wallets:undefined},cutoff,now:after}),/wallets/);
 assert.throws(()=>finalFigures({saved:{...saved,cutoff:'2026-12-20T00:00:00Z'},cutoff,now:after}),/different cutoff/);
 assert.equal(finalFigures({saved,cutoff,now:after}).atoms,105000);
});
test('final figures replace the December figures',()=>{
 const out=patchFinalFigures(source,finalFigures({saved,cutoff,now:after}));
 assert.match(out,/\[105000,'New indexed atoms'\]/);assert.match(out,/locked at year end/);assert.match(out,/All of 2026 · UTC/);
 assert.doesNotMatch(out,/19 Dec|104621/);
});
test('a draft says that it is one',()=>{
 const figures=finalFigures({saved:null,draft:true,cutoff,now:0});
 assert.match(patchFinalFigures(source,figures),/Draft · figures through 19 Dec 2026/);
 assert.match(markDraft('<title>Intuition Wrapped 2026</title><main></main>'),/DRAFT · do not publish/);
});
// One block a day. Block 100 is January 1, 2026.
const day=86400,start=Date.parse(edition.start)/1000,hex=n=>'0x'+n.toString(16);
const send=(changes={})=>async(url,{query,method,params})=>{
 if(query)return query.includes('limit:1')?{data:{deposits:changes.behind?[]:[{id:'x'}]}}:{data:Object.fromEntries(['atoms','triples','wallets','predicates'].map((name,i)=>[name,{aggregate:{count:i+1}}]))};
 if(method==='eth_blockNumber')return {result:hex(600)};
 if(method==='eth_getBlockByNumber')return {result:{timestamp:hex(start+(Number(params[0])-100)*day)}};
 if(method==='eth_call')return {result:'0x'+(params[0].data==='0xfc0c546a'?0xabcn:27164097n*10n**18n).toString(16).padStart(64,'0')};
 const log=(block,index)=>({transactionHash:'0x'+block,logIndex:hex(index),data:hex(10n**24n)});
 const all=[99,100,300,300,464,465].map((block,i)=>[block,log(block,block===300?0:i)]);
 return {result:all.filter(([block])=>block>=Number(params[0].fromBlock)&&block<=Number(params[0].toBlock)).map(([,row])=>row)};
};
test('figures cover exactly 2026 and count each claim once',async()=>{
 const figures=await collect(cutoff,{send:send()});
 assert.deepEqual(figures,{atoms:1,triples:2,wallets:3,predicates:4,lockedTrust:27.16,claimedTrust:3});
});
test('collection stops while the index is behind the cutoff',async()=>{
 await assert.rejects(collect(cutoff,{send:send({behind:true})}),/no records after/);
});

test('an interrupted collection carries on and reaches the same totals',async()=>{
 const whole=await collect(cutoff,{send:send()});
 let state=null,asked=[];
 const narrow=stop=>async(url,body)=>{
  if(body.method==='eth_getLogs'&&stop)throw Object.assign(Error('HTTP 429'),{refused:true});
  if(body.method==='eth_getLogs')asked.push(Number(body.params[0].fromBlock));
  return send()(url,body);
 };
 await assert.rejects(collect(cutoff,{send:narrow(true),save:async value=>{state=value;}}),/429/);
 assert.equal(state,null);
 const resumed=await collect(cutoff,{send:narrow(false),saved:{cutoff,from:100,to:464,next:300,total:String(10n**24n)}});
 assert.deepEqual(resumed,whole);assert.deepEqual(asked,[300]);
 asked=[];
 await collect(cutoff,{send:narrow(false),saved:{cutoff:'2026-12-20T00:00:00Z',from:1,to:2,next:2,total:'5'}});
 assert.deepEqual(asked,[100],'progress for another cutoff is ignored');
});
test('a refused request waits and then succeeds',async()=>{
 let calls=0;const waits=[];
 const out=await post('https://example.com/',{},{gap:0,delays:[1,1],onWait:(...row)=>waits.push(row[1]),fetcher:async()=>++calls<3?new Response('',{status:429}):Response.json({ok:true})});
 assert.deepEqual(out,{ok:true});assert.deepEqual(waits,['HTTP 429','HTTP 429']);
 await assert.rejects(post('https://example.com/',{},{gap:0,delays:[],fetcher:async()=>new Response('',{status:429})}),error=>error.refused===true);
});
