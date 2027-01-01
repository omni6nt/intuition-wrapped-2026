// Collects the community figures for the full-year edition.
//   node scripts/final-figures.mjs --check   repeats the December 19 figures, to prove the method still agrees
//   node scripts/final-figures.mjs           after the year ends, writes data/final-2026.json
import {readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {edition} from '../app/edition.mjs';

const GRAPH='https://mainnet.intuition.sh/v1/graphql',RPC='https://rpc.intuition.systems/http';
const bonding='0x635bbd1367b66e7b16a21d6e5a63c812ffc00617';
const claimed='0x9310ccfcb8de723f578a9e4282ea9f521f05ae40dc08f3068dfad528a65ee3c7';
export const december={atoms:104621,triples:226349,wallets:3480,predicates:710,lockedTrust:27.16,claimedTrust:48.07};
const millions=value=>Math.round(Number(value/10n**12n)/1e10)/100;
const hex=n=>'0x'+n.toString(16);
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));

// Both sources refuse a visitor who asks too often. Ask slowly, and wait minutes, not seconds.
const pace=1200;let lastCall=0;
export async function post(url,body,{fetcher=fetch,delays=[5000,20000,60000,120000,300000,600000],gap=pace,onWait=()=>{}}={}){
  for(let attempt=0;;attempt++){
    const early=lastCall+gap-Date.now();
    if(early>0)await wait(early);
    lastCall=Date.now();
    try{
      const response=await fetcher(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(60000)});
      if(!response.ok)throw Error('HTTP '+response.status);
      return await response.json();
    }catch(error){
      if(attempt>=delays.length)throw Object.assign(error,{refused:true});
      onWait(new URL(url).host,error.message,delays[attempt]);
      await wait(delays[attempt]);
    }
  }
}

export async function collect(cutoff,{send=post,progress=()=>{},saved=null,save=async()=>{}}={}){
  const end=Date.parse(cutoff)/1000,start=Date.parse(edition.start)/1000;
  const graph=async query=>{const result=await send(GRAPH,{query});if(result.errors?.length||!result.data)throw Error('Index: '+JSON.stringify(result.errors??result).slice(0,200));return result.data;};
  let id=0;
  const rpc=async(method,params)=>{const result=await send(RPC,{jsonrpc:'2.0',id:++id,method,params});if(result.error||result.result==null)throw Error(method+': '+JSON.stringify(result.error??'no result').slice(0,200));return result.result;};

  progress('Checking that both sources have passed the cutoff.');
  // Records dated after the cutoff show that the index is not still catching up.
  const later=await graph(`{deposits(where:{created_at:{_gte:"${cutoff}"}},limit:1){id}}`);
  if(!later.deposits.length)throw Error('The index has no records after '+cutoff+' yet. Try again later.');
  const head=Number(await rpc('eth_blockNumber',[]));
  const timeOf=async block=>Number((await rpc('eth_getBlockByNumber',[hex(block),false])).timestamp);
  if(await timeOf(head)<end)throw Error('The chain has not reached '+cutoff+' yet.');
  const firstBlockAt=async time=>{let low=1,high=head;while(low<high){const middle=Math.floor((low+high)/2);if(await timeOf(middle)<time)low=middle+1;else high=middle;}return low;};

  progress('Counting index records.');
  const range=`created_at:{_gte:"${edition.start}",_lt:"${cutoff}"}`;
  const counts=await graph(`{atoms:atoms_aggregate(where:{${range}}){aggregate{count}} triples:triples_aggregate(where:{${range}}){aggregate{count}} wallets:deposits_aggregate(where:{${range}},distinct_on:sender_id){aggregate{count}} predicates:triples_aggregate(where:{${range}},distinct_on:predicate_id){aggregate{count}}}`);

  progress('Reading the chain. This takes a few minutes.');
  // Blocks already read in an earlier run are not read again.
  const earlier=saved?.cutoff===cutoff?saved:null;
  const from=earlier?.from??await firstBlockAt(start),to=earlier?.to??await firstBlockAt(end)-1;
  const token='0x'+(await rpc('eth_call',[{to:bonding,data:'0xfc0c546a'},hex(to)])).slice(-40);
  const locked=BigInt(await rpc('eth_call',[{to:token,data:'0x70a08231'+bonding.slice(2).padStart(64,'0')},hex(to)]));
  let total=BigInt(earlier?.total??0),step=200000;const seen=new Set();
  if(earlier)progress('Carrying on from block '+earlier.next+'.');
  for(let low=earlier?.next??from;low<=to;){
    const high=Math.min(to,low+step-1);
    let logs;
    try{logs=await rpc('eth_getLogs',[{address:bonding,topics:[claimed],fromBlock:hex(low),toBlock:hex(high)}]);}
    catch(error){if(error.refused||step<=1000)throw error;step=Math.floor(step/2);continue;}
    for(const log of logs){const key=log.transactionHash+':'+log.logIndex;if(seen.has(key))continue;seen.add(key);total+=BigInt(log.data);}
    low=high+1;
    await save({cutoff,from,to,next:low,total:String(total)});
    progress('Read claims up to block '+high+' of '+to+'.');
  }
  const figures={atoms:counts.atoms.aggregate.count,triples:counts.triples.aggregate.count,wallets:counts.wallets.aggregate.count,
    predicates:counts.predicates.aggregate.count,lockedTrust:millions(locked),claimedTrust:millions(total)};
  if(Object.values(figures).some(value=>!(Number.isFinite(value)&&value>0)))throw Error('A figure is missing: '+JSON.stringify(figures));
  return figures;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const check=process.argv.includes('--check');
  const progress=text=>console.log(text);
  const cutoff=check?'2026-12-20T00:00:00Z':edition.cutoff;
  const file=join(tmpdir(),'intuition-wrapped-claims-'+cutoff.slice(0,10)+'.json');
  const options={progress,saved:await readFile(file,'utf8').then(JSON.parse).catch(()=>null),
    save:state=>writeFile(file,JSON.stringify(state)),
    send:(url,body)=>post(url,body,{onWait:(host,reason,ms)=>console.log(host+' is busy ('+reason+'). Trying again in '+Math.round(ms/1000)+' seconds. Leave this window open.')})};
  try{
    if(check){
      const figures=await collect(cutoff,options);
      console.log('\nFigure          Published   Now');
      let same=true;
      for(const [name,value] of Object.entries(december)){const match=figures[name]===value;same&&=match;console.log(name.padEnd(16)+String(value).padEnd(12)+figures[name]+(match?'':'   different'));}
      console.log(same?'\nAll figures match.':'\nSome figures differ. Do not use the final figures until this is understood.');
      process.exitCode=same?0:1;
    }else{
      if(Date.now()<Date.parse(edition.cutoff))throw Error('2026 has not ended yet (UTC). Run this on or after January 1, or use --check today.');
      const figures=await collect(cutoff,options);
      for(const name of ['atoms','triples','wallets','predicates','claimedTrust'])if(figures[name]<december[name])throw Error(name+' is lower than on December 19: '+figures[name]);
      await writeFile(new URL('../data/final-2026.json',import.meta.url),JSON.stringify({cutoff:edition.cutoff,collectedAt:new Date().toISOString(),...figures},null,2)+'\n');
      await rm(file,{force:true});
      console.log('\nSaved data/final-2026.json');console.log(figures);
    }
  }catch(error){console.error('\n'+error.message+(error.refused?'\nStill refused. Progress is saved. Wait an hour, then run the same command again.':''));process.exitCode=1;}
}
